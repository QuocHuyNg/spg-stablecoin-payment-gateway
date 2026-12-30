import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { ethers } from "ethers";
import { InvoiceStatus, TransferStatus } from "@spg/shared";
import { AppModule } from "./app.module";
import { PrismaService } from "./prisma/prisma.service";
import { PaymentInvoiceService } from "./modules/payment-invoice.service";

const ERC20_TRANSFER_TOPIC = ethers.id("Transfer(address,address,uint256)");
const ERC20_IFACE = new ethers.Interface([
  "event Transfer(address indexed from, address indexed to, uint256 value)",
]);

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const prisma = app.get(PrismaService);
  const paymentService = app.get(PaymentInvoiceService);

  const chainId = process.env.CHAIN_ID || "11155111";
  const rpcUrl = process.env.SEPOLIA_RPC_URL || "";
  const tokenContract = process.env.TOKEN_CONTRACT_ADDRESS || "";
  const tokenDecimals = Number(process.env.TOKEN_DECIMALS || 6);

  if (!rpcUrl || !tokenContract || tokenContract === "0x0000000000000000000000000000000000000000") {
    console.warn("[Watcher] SEPOLIA_RPC_URL or TOKEN_CONTRACT_ADDRESS not set; waiting in standby...");
  }

  const provider = rpcUrl ? new ethers.JsonRpcProvider(rpcUrl) : null;
  let isScanning = false;
  let lastProcessedHeadNum: bigint | null = null;

  async function scanCycle() {
    if (isScanning) return;
    if (!provider || !tokenContract || tokenContract === "0x0000000000000000000000000000000000000000") {
      return;
    }

    isScanning = true;
    try {
      const headNum = BigInt(await provider.getBlockNumber());
      let checkpoint = await prisma.blockchainCheckpoint.findUnique({ where: { chainId } });

      if (!checkpoint) {
        const startBlock = headNum > 5n ? headNum - 5n : 0n;
        const blk = await provider.getBlock(Number(startBlock));
        checkpoint = await prisma.blockchainCheckpoint.create({
          data: {
            chainId,
            lastScannedBlock: startBlock,
            lastBlockHash: blk?.hash || ethers.ZeroHash,
          },
        });
      }

      // 0. Smart Fast-Forward when watcher was offline for a long time (lag > 500 blocks)
      const FAST_FORWARD_THRESHOLD = 500n;
      const lag = headNum > checkpoint.lastScannedBlock ? headNum - checkpoint.lastScannedBlock : 0n;
      if (lag > FAST_FORWARD_THRESHOLD) {
        const activeInvoices = await prisma.invoice.findMany({
          where: {
            status: {
              in: [InvoiceStatus.PENDING_PAYMENT, InvoiceStatus.UNDERPAID, InvoiceStatus.CONFIRMING],
            },
          },
          select: { createdAt: true },
          orderBy: { createdAt: "asc" },
          take: 1,
        });

        let lookbackBlocks = 120n; // ~24 minutes on Sepolia
        if (activeInvoices.length > 0) {
          const ageSec = Math.max(0, Math.floor((Date.now() - activeInvoices[0].createdAt.getTime()) / 1000));
          const estimatedBlocks = BigInt(Math.ceil(ageSec / 11)) + 120n;
          // Cap lookback at 2000 blocks (~6.5 hours) so stale demo invoices from weeks ago never stall sync
          lookbackBlocks = estimatedBlocks > 2000n ? 2000n : estimatedBlocks < 120n ? 120n : estimatedBlocks;
        }
        const safeStartBlock = headNum > lookbackBlocks ? headNum - lookbackBlocks : 0n;
        if (safeStartBlock > checkpoint.lastScannedBlock) {
          const ffBlk = await provider.getBlock(Number(safeStartBlock));
          console.warn(
            `[Watcher] Stale checkpoint detected (lag=${lag} blocks). Fast-forwarding from #${checkpoint.lastScannedBlock} to #${safeStartBlock} (head #${headNum})...`
          );
          checkpoint = await prisma.blockchainCheckpoint.update({
            where: { chainId },
            data: {
              lastScannedBlock: safeStartBlock,
              lastBlockHash: ffBlk?.hash || ethers.ZeroHash,
            },
          });
        }
      }

      // 1. Reorg detection on checkpoint block (FR-12)
      const affectedInvoiceIds = new Set<string>();
      const chkBlock = await provider.getBlock(Number(checkpoint.lastScannedBlock));
      if (chkBlock && chkBlock.hash && chkBlock.hash !== checkpoint.lastBlockHash) {
        console.warn(`[Watcher] Reorg detected at block ${checkpoint.lastScannedBlock}! Rolling back 10 blocks...`);
        const rollbackBlock = checkpoint.lastScannedBlock > 10n ? checkpoint.lastScannedBlock - 10n : 0n;
        const dropped = await prisma.onchainTransfer.findMany({
          where: { blockNumber: { gte: rollbackBlock }, status: TransferStatus.CONFIRMING },
          select: { id: true, invoiceId: true },
        });
        if (dropped.length > 0) {
          await prisma.onchainTransfer.updateMany({
            where: { id: { in: dropped.map((d) => d.id) } },
            data: { status: TransferStatus.REORG_DROPPED },
          });
          for (const d of dropped) affectedInvoiceIds.add(d.invoiceId);
        }
        const rbBlk = await provider.getBlock(Number(rollbackBlock));
        checkpoint = await prisma.blockchainCheckpoint.update({
          where: { chainId },
          data: { lastScannedBlock: rollbackBlock, lastBlockHash: rbBlk?.hash || ethers.ZeroHash },
        });
      }

      // 2. Scan new blocks from checkpoint + 1 up to head in Alchemy-Free-Tier-safe 10-block chunks (from..from+9)
      const MAX_BLOCK_SPAN = 9n; // inclusive 10 blocks per eth_getLogs call
      const MAX_CHUNKS_PER_CYCLE = 25;
      let cursor = checkpoint.lastScannedBlock;
      let chunksProcessed = 0;

      while (cursor < headNum && chunksProcessed < MAX_CHUNKS_PER_CYCLE) {
        const fromBlock = cursor + 1n;
        const toBlock = headNum - fromBlock > MAX_BLOCK_SPAN ? fromBlock + MAX_BLOCK_SPAN : headNum;

        const logs = await provider.getLogs({
          address: tokenContract,
          topics: [ERC20_TRANSFER_TOPIC],
          fromBlock: Number(fromBlock),
          toBlock: Number(toBlock),
        });

        const blockCache = new Map<number, { hash: string; timestamp: Date }>();
        for (const log of logs) {
          const parsed = ERC20_IFACE.parseLog(log);
          if (!parsed) continue;
          const fromAddr = parsed.args[0] as string;
          const toAddr = parsed.args[1] as string;
          const rawVal = parsed.args[2] as bigint;

          let blkInfo = blockCache.get(log.blockNumber);
          if (!blkInfo) {
            const blk = await provider.getBlock(log.blockNumber);
            blkInfo = {
              hash: blk?.hash || log.blockHash,
              timestamp: new Date((blk?.timestamp || Math.floor(Date.now() / 1000)) * 1000),
            };
            blockCache.set(log.blockNumber, blkInfo);
          }

          const amountDecimal = ethers.formatUnits(rawVal, tokenDecimals);
          const ingested = await paymentService.ingestAndEvaluateTransfer({
            chainId,
            tokenContract,
            txHash: log.transactionHash,
            logIndex: log.index,
            fromAddress: fromAddr,
            toAddress: toAddr,
            amountDecimal,
            blockNumber: BigInt(log.blockNumber),
            blockHash: blkInfo.hash,
            blockTimestamp: blkInfo.timestamp,
            currentHeadBlock: headNum,
          });
          if (ingested) {
            console.log(
              `[Watcher] Ingested ${amountDecimal} tokens -> ${toAddr} (tx ${log.transactionHash.slice(0, 12)}..., block #${log.blockNumber}, confs=${ingested.confirmations}, late=${ingested.isLate})`
            );
          }
        }

        const toBlkObj = await provider.getBlock(Number(toBlock));
        await prisma.blockchainCheckpoint.update({
          where: { chainId },
          data: {
            lastScannedBlock: toBlock,
            lastBlockHash: toBlkObj?.hash || ethers.ZeroHash,
          },
        });

        cursor = toBlock;
        chunksProcessed += 1;
      }

      // 3. Verify block hash & update confirmations for all active CONFIRMING transfers only when head block advances
      if (lastProcessedHeadNum === null || headNum > lastProcessedHeadNum) {
        const confirming = await prisma.onchainTransfer.findMany({
          where: { status: TransferStatus.CONFIRMING },
        });
        const verifiedBlocks = new Map<string, string | null>();
        for (const tr of confirming) {
          const blkKey = tr.blockNumber.toString();
          let canonicalHash = verifiedBlocks.get(blkKey);
          if (canonicalHash === undefined) {
            const blk = await provider.getBlock(Number(tr.blockNumber));
            canonicalHash = blk?.hash || null;
            verifiedBlocks.set(blkKey, canonicalHash);
          }
          if (canonicalHash && canonicalHash !== tr.blockHash) {
            console.warn(`[Watcher] Transfer ${tr.txHash} dropped by reorg at block ${blkKey}`);
            await prisma.onchainTransfer.update({
              where: { id: tr.id },
              data: { status: TransferStatus.REORG_DROPPED },
            });
            affectedInvoiceIds.add(tr.invoiceId);
            continue;
          }

          await paymentService.ingestAndEvaluateTransfer({
            chainId: tr.chainId,
            tokenContract: tr.tokenContract,
            txHash: tr.txHash,
            logIndex: tr.logIndex,
            fromAddress: tr.fromAddress,
            toAddress: tr.toAddress,
            amountDecimal: tr.amount.toString(),
            blockNumber: tr.blockNumber,
            blockHash: tr.blockHash,
            blockTimestamp: tr.blockTimestamp,
            currentHeadBlock: headNum,
          });
        }
        lastProcessedHeadNum = headNum;
      }

      // Recompute any invoices impacted by a reorg drop
      for (const invId of affectedInvoiceIds) {
        await paymentService.recomputeInvoiceAfterReorg(invId);
      }

      // 4. Expire overdue invoices ONLY once watcher has caught up to headNum (prevents premature expiry during catch-up)
      if (cursor >= headNum) {
        const now = new Date();
        await prisma.invoice.updateMany({
          where: { status: InvoiceStatus.PENDING_PAYMENT, expiresAt: { lt: now } },
          data: { status: InvoiceStatus.EXPIRED },
        });
        await prisma.invoice.updateMany({
          where: { status: InvoiceStatus.UNDERPAID, expiresAt: { lt: now } },
          data: { status: InvoiceStatus.NEEDS_RECONCILIATION },
        });
      }
    } finally {
      isScanning = false;
    }
  }

  console.log("[SPG Watcher] Started blockchain polling loop (every 2.5s, re-entrancy protected)...");
  scanCycle().catch((err) => console.error("[Watcher] initial scanCycle error:", err.message));
  setInterval(() => {
    scanCycle().catch((err) => console.error("[Watcher] scanCycle error:", err.message));
  }, 2500);
}

bootstrap();
