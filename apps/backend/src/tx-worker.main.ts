import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { Worker } from "bullmq";
import { ethers } from "ethers";
import { Prisma } from "@prisma/client";
import Decimal from "decimal.js";
import {
  OrderStatus,
  RefundSourceWallet,
  RefundStatus,
  SweepStatus,
  TransferStatus,
  WebhookStatus,
} from "@spg/shared";
import { AppModule } from "./app.module";
import { PrismaService } from "./prisma/prisma.service";
import { QUEUE_NAMES, createRedisConnection } from "./queues/queue.constants";
import { QueueService } from "./queues/queue.service";

const ERC20_ABI = ["function balanceOf(address owner) view returns (uint256)"];
const TX_FINALITY_CONFS = 2; // OQ-09: 2 confirmations for sweep & refund finality on Sepolia
const GAS_TOPUP_TX_GAS_BUFFER = 260000n;

async function callSigner(path: string, body: unknown) {
  const signerUrl = process.env.SIGNER_URL || "http://signer:4100";
  const signerToken = process.env.SIGNER_INTERNAL_TOKEN || "dev-signer-internal-secret-change-me";
  const resp = await fetch(`${signerUrl}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-signer-token": signerToken,
    },
    body: JSON.stringify(body),
  });
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Signer error ${resp.status}: ${errText}`);
  }
  return resp.json() as Promise<{ fromAddress: string; nonce: string; signedRawTx: string; txHash: string }>;
}

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const prisma = app.get(PrismaService);
  const queueService = app.get(QueueService);
  const connection = createRedisConnection();

  const rpcUrl = process.env.SEPOLIA_RPC_URL || "";
  const tokenContract = process.env.TOKEN_CONTRACT_ADDRESS || "";
  const tokenDecimals = Number(process.env.TOKEN_DECIMALS || 6);
  const provider = rpcUrl ? new ethers.JsonRpcProvider(rpcUrl) : null;

  async function finalizeCompletedRefund(refundId: string, gasFeeEthStr: string) {
    let webhookId: string | null = null;
    await prisma.$transaction(async (tx) => {
      const rf = await tx.refundRequest.findUnique({
        where: { id: refundId },
        include: { merchant: true, order: true, invoice: true },
      });
      if (!rf || rf.status === RefundStatus.COMPLETED) return;

      const totalGasFee = new Decimal(rf.gasFeeEth.toString()).plus(gasFeeEthStr);
      await tx.refundRequest.update({
        where: { id: rf.id },
        data: {
          gasFeeEth: new Prisma.Decimal(totalGasFee.toFixed(18)),
          status: RefundStatus.COMPLETED,
        },
      });

      const isOrderCancel = rf.reasonType === "ORDER_CANCELLED";
      if (isOrderCancel) {
        await tx.order.update({
          where: { id: rf.orderId },
          data: { status: OrderStatus.CANCELLED },
        });
      }

      // Emit Transactional Outbox Webhook (UC-11, UC-12)
      const eventType = isOrderCancel ? "order.cancelled" : "refund.completed";
      const eventId = `evt_${rf.refundCode}_${isOrderCancel ? "cancelled" : "refunded"}`;
      const existingWh = await tx.webhookDelivery.findUnique({ where: { eventId } });
      if (!existingWh) {
        const wh = await tx.webhookDelivery.create({
          data: {
            merchantId: rf.merchantId,
            invoiceId: rf.invoiceId,
            eventId,
            eventType,
            payloadJson: {
              eventId,
              eventType,
              merchantCode: rf.merchant.merchantCode,
              merchantOrderCode: rf.order.merchantOrderCode,
              invoiceCode: rf.invoice.invoiceCode,
              refundCode: rf.refundCode,
              amountRefund: rf.amountRefund.toString(),
              refundTxHash: rf.refundTxHash,
              completedAt: new Date().toISOString(),
            },
            status: WebhookStatus.PENDING,
          },
        });
        webhookId = wh.id;
      }
    });

    if (webhookId) {
      await queueService.enqueueWebhook(webhookId);
    }
  }

  async function processSweep(sweepTaskId: string, forceSweep = false) {
    if (!provider || !tokenContract) return;

    const task = await prisma.sweepTask.findUnique({
      where: { id: sweepTaskId },
      include: { invoice: true, merchant: { include: { config: true } } },
    });
    if (!task || task.status === SweepStatus.COMPLETED || task.status === SweepStatus.TX_SENT) return;
    if (task.invoice.sweepHoldFlag) {
      console.log(`[TxWorker] Sweep ${task.id} held due to pending order cancellation (CR-01).`);
      return;
    }

    // Idea 4: Threshold Sweep check
    const threshold = Number(task.merchant.config?.sweepThreshold?.toString() || "0");
    if (!forceSweep && threshold > 0 && Number(task.amountToSweep.toString()) < threshold) {
      console.log(
        `[TxWorker] Sweep ${task.id} (${task.amountToSweep}) below threshold (${threshold}); waiting for threshold or manual flush.`
      );
      return;
    }

    // Check ETH balance at invoice deposit wallet
    const feeData = await provider.getFeeData();
    const minGasPrice = ethers.parseUnits("2", "gwei");
    const rawGasPrice = feeData.maxFeePerGas ?? ethers.parseUnits("20", "gwei");
    const gasPrice = rawGasPrice > minGasPrice ? rawGasPrice : minGasPrice;
    const requiredEth = gasPrice * 300000n;
    const invoiceEthBalance = await provider.getBalance(task.sourceAddress);

    if (invoiceEthBalance < requiredEth) {
      const topupNeeded = requiredEth - invoiceEthBalance + ethers.parseUnits("0.0005", "ether");
      const gasStation = await prisma.hdWalletAddress.findFirst({ where: { walletRole: "GAS_STATION" } });
      const gasBal = gasStation ? await provider.getBalance(gasStation.address) : 0n;
      const totalGasStationRequired = topupNeeded + gasPrice * GAS_TOPUP_TX_GAS_BUFFER;

      if (gasBal < totalGasStationRequired) {
        await prisma.sweepTask.update({
          where: { id: task.id },
          data: { status: SweepStatus.AWAITING_GAS, retryCount: { increment: 1 } },
        });
        console.warn(`[TxWorker] Gas Station out of ETH! Sweep ${task.id} -> AWAITING_GAS (retry in 60s).`);
        return;
      }

      const signedGas = await callSigner("/sign/eth-transfer", {
        toAddress: task.sourceAddress,
        amountWei: topupNeeded.toString(),
      });
      await prisma.sweepTask.update({
        where: { id: task.id },
        data: {
          gasTopupTxHash: signedGas.txHash,
          gasTopupEth: new Prisma.Decimal(ethers.formatEther(topupNeeded)),
        },
      });
      const txResp = await provider.broadcastTransaction(signedGas.signedRawTx);
      const topupRcpt = await txResp.wait(1);
      if (!topupRcpt || topupRcpt.status !== 1) {
        await prisma.sweepTask.update({
          where: { id: task.id },
          data: { status: SweepStatus.AWAITING_GAS, retryCount: { increment: 1 } },
        });
        throw new Error(`Gas top-up tx reverted: ${signedGas.txHash}`);
      }
    }

    // Sign & save raw sweep TX BEFORE broadcast (CR-03)
    const amountBaseUnits = ethers.parseUnits(task.amountToSweep.toString(), tokenDecimals).toString();
    const signedSweep = await callSigner("/sign/erc20-transfer", {
      derivationIndex: task.invoice.derivationIndex,
      tokenContract,
      toAddress: task.destinationAddress,
      amountBaseUnits,
    });

    await prisma.sweepTask.update({
      where: { id: task.id },
      data: {
        signedRawTx: signedSweep.signedRawTx,
        sweepTxHash: signedSweep.txHash,
        nonce: BigInt(signedSweep.nonce),
        sentAt: new Date(),
        status: SweepStatus.TX_SENT,
      },
    });

    const sweepResp = await provider.broadcastTransaction(signedSweep.signedRawTx);
    const receipt = await sweepResp.wait(TX_FINALITY_CONFS);
    if (!receipt || receipt.status !== 1) {
      await prisma.sweepTask.update({
        where: { id: task.id },
        data: { status: SweepStatus.FAILED_MANUAL, retryCount: { increment: 1 } },
      });
      throw new Error(`Sweep tx reverted on-chain: ${signedSweep.txHash}`);
    }

    const gasUsedEth = ethers.formatEther(receipt.gasUsed * (receipt.gasPrice || gasPrice));
    await prisma.sweepTask.update({
      where: { id: task.id },
      data: {
        sweepGasFeeEth: new Prisma.Decimal(gasUsedEth),
        status: SweepStatus.COMPLETED,
      },
    });
    console.log(`[TxWorker] Sweep ${task.id} COMPLETED (${TX_FINALITY_CONFS} confs): ${signedSweep.txHash}`);
  }

  async function processRefund(refundId: string) {
    if (!provider || !tokenContract) return;

    const refund = await prisma.refundRequest.findUnique({
      where: { id: refundId },
      include: { invoice: { include: { transfers: true } }, merchant: { include: { config: true } } },
    });
    if (
      !refund ||
      !refund.recipientAddress ||
      refund.status === RefundStatus.COMPLETED ||
      refund.status === RefundStatus.REJECTED ||
      refund.status === RefundStatus.TX_SENT
    ) {
      return;
    }

    const isFromInvoice = refund.sourceWalletType === RefundSourceWallet.INVOICE_WALLET;

    // BR-20 / UC-06 Alt 2B: Wait until 40 confirmations before refunding from INVOICE_WALLET
    if (isFromInvoice && refund.invoice.transfers.some((t) => t.status === TransferStatus.CONFIRMING)) {
      await prisma.refundRequest.update({
        where: { id: refund.id },
        data: { status: RefundStatus.AWAITING_FUNDS },
      });
      console.log(`[TxWorker] Refund ${refund.refundCode} waiting for 40 confirmations before executing.`);
      return;
    }

    const sourceAddress = isFromInvoice
      ? refund.invoice.depositAddress
      : refund.merchant.config?.refundWalletAddress || "";
    const derivationIndex = isFromInvoice
      ? refund.invoice.derivationIndex
      : refund.merchant.config?.refundDerivationIndex ?? 10;

    // 1. Check Token balance at source wallet
    const token = new ethers.Contract(tokenContract, ERC20_ABI, provider);
    const sourceTokenBal: bigint = await token.balanceOf(sourceAddress);
    const requiredBaseUnits = ethers.parseUnits(refund.amountRefund.toString(), tokenDecimals);

    if (sourceTokenBal < requiredBaseUnits) {
      await prisma.refundRequest.update({
        where: { id: refund.id },
        data: { status: RefundStatus.AWAITING_FUNDS },
      });
      console.warn(`[TxWorker] Refund ${refund.refundCode} source insufficient tokens -> AWAITING_FUNDS (60s retry).`);
      return;
    }

    // 2. Check ETH balance at source wallet
    const feeData = await provider.getFeeData();
    const minGasPrice = ethers.parseUnits("2", "gwei");
    const rawGasPrice = feeData.maxFeePerGas ?? ethers.parseUnits("20", "gwei");
    const gasPrice = rawGasPrice > minGasPrice ? rawGasPrice : minGasPrice;
    const requiredEth = gasPrice * 300000n;
    const sourceEthBal = await provider.getBalance(sourceAddress);

    let topupCostEth = "0";
    if (sourceEthBal < requiredEth) {
      const topupNeeded = requiredEth - sourceEthBal + ethers.parseUnits("0.0005", "ether");
      const gasStation = await prisma.hdWalletAddress.findFirst({ where: { walletRole: "GAS_STATION" } });
      const gasBal = gasStation ? await provider.getBalance(gasStation.address) : 0n;
      const totalGasStationRequired = topupNeeded + gasPrice * GAS_TOPUP_TX_GAS_BUFFER;

      if (gasBal < totalGasStationRequired) {
        await prisma.refundRequest.update({
          where: { id: refund.id },
          data: { status: RefundStatus.AWAITING_GAS },
        });
        console.warn(`[TxWorker] Gas Station out of ETH! Refund ${refund.refundCode} -> AWAITING_GAS (60s retry).`);
        return;
      }

      const signedGas = await callSigner("/sign/eth-transfer", {
        toAddress: sourceAddress,
        amountWei: topupNeeded.toString(),
      });
      const gasTx = await provider.broadcastTransaction(signedGas.signedRawTx);
      const topupRcpt = await gasTx.wait(1);
      if (!topupRcpt || topupRcpt.status !== 1) {
        await prisma.refundRequest.update({
          where: { id: refund.id },
          data: { status: RefundStatus.AWAITING_GAS },
        });
        throw new Error(`Refund gas top-up tx reverted: ${signedGas.txHash}`);
      }
      // Record Gas Station ETH spent for this shop's refund (BR-17)
      const topupTxFeeWei = topupRcpt.gasUsed * (topupRcpt.gasPrice || gasPrice);
      topupCostEth = ethers.formatEther(topupNeeded + topupTxFeeWei);
    }

    // 3. Sign & save raw refund TX BEFORE broadcast (CR-03)
    const signedRefund = await callSigner("/sign/erc20-transfer", {
      derivationIndex,
      tokenContract,
      toAddress: refund.recipientAddress,
      amountBaseUnits: requiredBaseUnits.toString(),
    });

    await prisma.refundRequest.update({
      where: { id: refund.id },
      data: {
        signedRawTx: signedRefund.signedRawTx,
        refundTxHash: signedRefund.txHash,
        nonce: BigInt(signedRefund.nonce),
        sentAt: new Date(),
        gasFeeEth: new Prisma.Decimal(new Decimal(refund.gasFeeEth.toString()).plus(topupCostEth).toFixed(18)),
        status: RefundStatus.TX_SENT,
      },
    });

    const txResp = await provider.broadcastTransaction(signedRefund.signedRawTx);
    const receipt = await txResp.wait(TX_FINALITY_CONFS);
    if (!receipt || receipt.status !== 1) {
      await prisma.refundRequest.update({
        where: { id: refund.id },
        data: { status: RefundStatus.AWAITING_GAS },
      });
      throw new Error(`Refund tx reverted on-chain: ${signedRefund.txHash}`);
    }

    const gasUsedEth = ethers.formatEther(receipt.gasUsed * (receipt.gasPrice || gasPrice));
    await finalizeCompletedRefund(refund.id, gasUsedEth);
    console.log(`[TxWorker] Refund ${refund.refundCode} COMPLETED (${TX_FINALITY_CONFS} confs): ${signedRefund.txHash}`);
  }

  // Startup recovery for in-flight TX_SENT transactions (BR-26)
  async function recoverInFlight() {
    if (!provider) return;
    const sentSweeps = await prisma.sweepTask.findMany({ where: { status: SweepStatus.TX_SENT } });
    for (const s of sentSweeps) {
      if (!s.sweepTxHash) continue;
      const rcpt = await provider.getTransactionReceipt(s.sweepTxHash);
      if (!rcpt) continue;
      if (rcpt.status === 1) {
        const fee = ethers.formatEther(rcpt.gasUsed * (rcpt.gasPrice || 0n));
        await prisma.sweepTask.update({
          where: { id: s.id },
          data: { sweepGasFeeEth: new Prisma.Decimal(fee), status: SweepStatus.COMPLETED },
        });
      } else {
        await prisma.sweepTask.update({
          where: { id: s.id },
          data: { status: SweepStatus.FAILED_MANUAL },
        });
      }
    }

    const sentRefunds = await prisma.refundRequest.findMany({ where: { status: RefundStatus.TX_SENT } });
    for (const r of sentRefunds) {
      if (!r.refundTxHash) continue;
      const rcpt = await provider.getTransactionReceipt(r.refundTxHash);
      if (!rcpt) continue;
      if (rcpt.status === 1) {
        const fee = ethers.formatEther(rcpt.gasUsed * (rcpt.gasPrice || 0n));
        await finalizeCompletedRefund(r.id, fee);
      } else {
        await prisma.refundRequest.update({
          where: { id: r.id },
          data: { status: RefundStatus.AWAITING_GAS },
        });
      }
    }
  }

  await recoverInFlight();

  new Worker(
    QUEUE_NAMES.SWEEP,
    async (job) => processSweep(job.data.sweepTaskId, Boolean(job.data.forceSweep)),
    { connection, lockDuration: 180_000, stalledInterval: 180_000, concurrency: 1 }
  );

  new Worker(
    QUEUE_NAMES.REFUND,
    async (job) => processRefund(job.data.refundId),
    { connection, lockDuration: 180_000, stalledInterval: 180_000, concurrency: 1 }
  );

  // 60-second auto-retry loop for AWAITING_GAS, AWAITING_FUNDS & RBF Speed-Up > 180s (BR-24, CR-05)
  setInterval(async () => {
    try {
      const pendingSweeps = await prisma.sweepTask.findMany({
        where: { status: { in: [SweepStatus.PENDING, SweepStatus.AWAITING_GAS] } },
      });
      for (const sw of pendingSweeps) {
        await queueService.enqueueSweep(sw.id);
      }

      const pendingRefunds = await prisma.refundRequest.findMany({
        where: { status: { in: [RefundStatus.AWAITING_GAS, RefundStatus.AWAITING_FUNDS] } },
      });
      for (const rf of pendingRefunds) {
        await queueService.enqueueRefund(rf.id);
      }

      // RBF Speed-Up for TX_SENT stuck > 180 seconds (BOTH Sweeps AND Refunds!)
      if (provider && tokenContract) {
        const stuckBefore = new Date(Date.now() - 180_000);

        const stuckSweeps = await prisma.sweepTask.findMany({
          where: { status: SweepStatus.TX_SENT, sentAt: { lt: stuckBefore }, nonce: { not: null } },
          include: { invoice: true },
        });
        for (const sw of stuckSweeps) {
          const rcpt = sw.sweepTxHash ? await provider.getTransactionReceipt(sw.sweepTxHash) : null;
          if (rcpt) {
            if (rcpt.status === 1) {
              const fee = ethers.formatEther(rcpt.gasUsed * (rcpt.gasPrice || 0n));
              await prisma.sweepTask.update({
                where: { id: sw.id },
                data: { sweepGasFeeEth: new Prisma.Decimal(fee), status: SweepStatus.COMPLETED },
              });
            } else {
              await prisma.sweepTask.update({
                where: { id: sw.id },
                data: { status: SweepStatus.FAILED_MANUAL },
              });
            }
            continue;
          }
          const amountBaseUnits = ethers.parseUnits(sw.amountToSweep.toString(), tokenDecimals).toString();
          const progressiveMultiplier = 1.2 + Math.min(sw.retryCount, 5) * 0.2;
          const replaced = await callSigner("/sign/erc20-transfer", {
            derivationIndex: sw.invoice.derivationIndex,
            tokenContract,
            toAddress: sw.destinationAddress,
            amountBaseUnits,
            overrideNonce: sw.nonce!.toString(),
            feeMultiplier: progressiveMultiplier,
          });
          await prisma.sweepTask.update({
            where: { id: sw.id },
            data: {
              signedRawTx: replaced.signedRawTx,
              sweepTxHash: replaced.txHash,
              sentAt: new Date(),
              retryCount: { increment: 1 },
            },
          });
          await provider.broadcastTransaction(replaced.signedRawTx);
          console.log(`[TxWorker] RBF Speed-Up (${progressiveMultiplier}x) broadcasted for Sweep ${sw.id}: ${replaced.txHash}`);
        }

        const stuckRefunds = await prisma.refundRequest.findMany({
          where: { status: RefundStatus.TX_SENT, sentAt: { lt: stuckBefore }, nonce: { not: null } },
          include: { invoice: true, merchant: { include: { config: true } } },
        });
        for (const rf of stuckRefunds) {
          const rcpt = rf.refundTxHash ? await provider.getTransactionReceipt(rf.refundTxHash) : null;
          if (rcpt) {
            if (rcpt.status === 1) {
              const fee = ethers.formatEther(rcpt.gasUsed * (rcpt.gasPrice || 0n));
              await finalizeCompletedRefund(rf.id, fee);
            } else {
              await prisma.refundRequest.update({
                where: { id: rf.id },
                data: { status: RefundStatus.AWAITING_GAS },
              });
            }
            continue;
          }
          if (!rf.recipientAddress) continue;
          const isFromInvoice = rf.sourceWalletType === RefundSourceWallet.INVOICE_WALLET;
          const derivationIndex = isFromInvoice
            ? rf.invoice.derivationIndex
            : rf.merchant.config?.refundDerivationIndex ?? 10;
          const amountBaseUnits = ethers.parseUnits(rf.amountRefund.toString(), tokenDecimals).toString();
          const replaced = await callSigner("/sign/erc20-transfer", {
            derivationIndex,
            tokenContract,
            toAddress: rf.recipientAddress,
            amountBaseUnits,
            overrideNonce: rf.nonce!.toString(),
            feeMultiplier: 1.3,
          });
          await prisma.refundRequest.update({
            where: { id: rf.id },
            data: {
              signedRawTx: replaced.signedRawTx,
              refundTxHash: replaced.txHash,
              sentAt: new Date(),
            },
          });
          await provider.broadcastTransaction(replaced.signedRawTx);
          console.log(`[TxWorker] RBF Speed-Up (+30%) broadcasted for Refund ${rf.refundCode}: ${replaced.txHash}`);
        }
      }
    } catch (err: any) {
      console.error("[TxWorker] 60s retry/RBF loop error:", err.message);
    }
  }, 60_000);

  console.log("[SPG TxWorker] Started Sweep & Refund workers + 60s auto-retry & RBF scheduler.");
}

bootstrap();
