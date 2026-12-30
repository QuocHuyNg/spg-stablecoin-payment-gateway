import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import Decimal from "decimal.js";
import * as crypto from "crypto";
import {
  InvoiceStatus,
  OrderStatus,
  RefundReasonType,
  RefundSourceWallet,
  RefundStatus,
  SweepStatus,
  TransferStatus,
  WebhookStatus,
} from "@spg/shared";
import { PrismaService } from "../prisma/prisma.service";
import { HdWalletService } from "./hd-wallet.service";
import { QueueService } from "../queues/queue.service";

@Injectable()
export class PaymentInvoiceService {
  private readonly expiryMinutes = Number(process.env.INVOICE_EXPIRY_MINUTES || 15);
  private readonly requiredConfirmations = Number(process.env.CONFIRMATIONS_REQUIRED || 40);

  constructor(
    private readonly prisma: PrismaService,
    private readonly hdWalletService: HdWalletService,
    private readonly queueService: QueueService
  ) {}

  private generateCode(prefix: string): string {
    return `${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
  }

  /**
   * API-03: Create or reuse active invoice for an order (BR-03, BR-04)
   * Protected by PostgreSQL transaction advisory lock on (merchantId, merchantOrderCode)
   * so simultaneous double-clicks never create duplicate invoices (NFR-03).
   */
  async createOrReuseInvoice(params: {
    merchantId: string;
    customerEmail: string;
    merchantOrderCode: string;
    amountExpected: string;
  }) {
    if (!params.merchantOrderCode || !params.customerEmail || params.amountExpected === undefined) {
      throw new BadRequestException("merchantOrderCode, customerEmail, and amountExpected are required");
    }

    let amountDec: Decimal;
    try {
      amountDec = new Decimal(params.amountExpected);
    } catch {
      throw new BadRequestException("Invalid numeric amountExpected");
    }
    if (!amountDec.isFinite() || amountDec.lte(0)) {
      throw new BadRequestException("amountExpected must be > 0");
    }

    const customer = await this.prisma.user.findUnique({ where: { email: params.customerEmail } });
    if (!customer) {
      throw new NotFoundException(`Customer ${params.customerEmail} not found`);
    }

    const expiresAt = new Date(Date.now() + this.expiryMinutes * 60 * 1000);
    const lockKey = `${params.merchantId}:${params.merchantOrderCode}`;

    return this.prisma.$transaction(async (tx) => {
      // Serialize concurrent invoice creation requests for the same (merchant, orderCode)
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

      let order = await tx.order.findUnique({
        where: {
          merchantId_merchantOrderCode: {
            merchantId: params.merchantId,
            merchantOrderCode: params.merchantOrderCode,
          },
        },
        include: { invoices: { orderBy: { attemptNo: "desc" } } },
      });

      if (
        order &&
        [
          OrderStatus.AWAITING_FULFILLMENT,
          OrderStatus.PREPARING,
          OrderStatus.DELIVERED,
          OrderStatus.CANCELLED,
        ].includes(order.status as OrderStatus)
      ) {
        throw new ConflictException("Order is already paid or cancelled");
      }

      // Check if an active invoice already exists (anti-double-click BR-04)
      if (order) {
        const activeInv = order.invoices.find((inv) =>
          [InvoiceStatus.PENDING_PAYMENT, InvoiceStatus.UNDERPAID, InvoiceStatus.CONFIRMING].includes(
            inv.status as InvoiceStatus
          )
        );
        if (activeInv) {
          return { reused: true, order, invoice: activeInv };
        }
      }

      const hdAddr = await this.hdWalletService.allocateNextInvoiceAddressInTx(tx, params.merchantId);

      if (!order) {
        order = await tx.order.create({
          data: {
            merchantId: params.merchantId,
            customerUserId: customer.id,
            merchantOrderCode: params.merchantOrderCode,
            amountExpected: new Prisma.Decimal(amountDec.toFixed(18)),
            tokenSymbol: process.env.TOKEN_SYMBOL || "tUSDP",
            status: OrderStatus.PENDING_PAYMENT,
          },
          include: { invoices: true },
        });
      }

      const nextAttempt = (order.invoices?.length || 0) + 1;
      const invoice = await tx.invoice.create({
        data: {
          merchantId: params.merchantId,
          orderId: order.id,
          invoiceCode: this.generateCode("INV"),
          attemptNo: nextAttempt,
          depositAddress: hdAddr.address,
          derivationIndex: hdAddr.derivationIndex,
          amountExpected: new Prisma.Decimal(amountDec.toFixed(18)),
          status: InvoiceStatus.PENDING_PAYMENT,
          expiresAt,
        },
      });

      await tx.order.update({
        where: { id: order.id },
        data: { activeInvoiceId: invoice.id },
      });

      return { reused: false, order, invoice };
    });
  }

  /**
   * API-04: Create new invoice attempt when old invoice expired with 0 received (BR-12)
   */
  async retryExpiredInvoice(orderId: string, customerUserId: string) {
    const expiresAt = new Date(Date.now() + this.expiryMinutes * 60 * 1000);

    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${orderId}))`;

      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { invoices: { orderBy: { attemptNo: "desc" } } },
      });
      if (!order || order.customerUserId !== customerUserId) {
        throw new NotFoundException("Order not found for this customer");
      }
      if (order.status !== OrderStatus.PENDING_PAYMENT) {
        throw new ConflictException("Order cannot create a new payment attempt in current status");
      }

      const latestInv = order.invoices[0];
      if (latestInv && latestInv.status !== InvoiceStatus.EXPIRED) {
        throw new ConflictException("Current invoice is not expired yet");
      }
      if (latestInv && new Decimal(latestInv.amountReceivedTotal.toString()).gt(0)) {
        throw new ConflictException("Old invoice already received funds; requires reconciliation");
      }

      const hdAddr = await this.hdWalletService.allocateNextInvoiceAddressInTx(tx, order.merchantId);

      const invoice = await tx.invoice.create({
        data: {
          merchantId: order.merchantId,
          orderId: order.id,
          invoiceCode: this.generateCode("INV"),
          attemptNo: (order.invoices.length || 0) + 1,
          depositAddress: hdAddr.address,
          derivationIndex: hdAddr.derivationIndex,
          amountExpected: order.amountExpected,
          status: InvoiceStatus.PENDING_PAYMENT,
          expiresAt,
        },
      });
      await tx.order.update({
        where: { id: order.id },
        data: { activeInvoiceId: invoice.id },
      });
      return invoice;
    });
  }

  /**
   * API-05: Checkout data view
   */
  async getCheckoutInvoice(invoiceCode: string) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { invoiceCode },
      include: {
        merchant: true,
        order: true,
        transfers: { orderBy: { blockNumber: "asc" } },
        refundRequests: { orderBy: { createdAt: "desc" } },
        sweepTask: true,
      },
    });
    if (!invoice) {
      throw new NotFoundException("Invoice not found");
    }

    const expected = new Decimal(invoice.amountExpected.toString());
    const received = new Decimal(invoice.amountReceivedTotal.toString());
    const confirmed = new Decimal(invoice.amountConfirmedOntime.toString());
    const remaining = Decimal.max(0, expected.minus(confirmed));
    const remainingToDetect = Decimal.max(0, expected.minus(received));

    return {
      ...invoice,
      amountExpected: expected.toString(),
      amountReceivedTotal: received.toString(),
      amountConfirmedOntime: confirmed.toString(),
      amountOverpaidLiability: invoice.amountOverpaidLiability.toString(),
      amountRemaining: remaining.toString(),
      amountRemainingToDetect: remainingToDetect.toString(),
      confirmationsRequired: this.requiredConfirmations,
      tokenSymbol: process.env.TOKEN_SYMBOL || "tUSDP",
      tokenDecimals: Number(process.env.TOKEN_DECIMALS || 6),
      tokenContract: process.env.TOKEN_CONTRACT_ADDRESS || "",
      chainId: Number(process.env.CHAIN_ID || 11155111),
      explorerBaseUrl: process.env.SEPOLIA_EXPLORER_URL || "https://sepolia.etherscan.io",
      transfers: invoice.transfers.map((t) => ({
        ...t,
        blockNumber: t.blockNumber.toString(),
        amount: t.amount.toString(),
      })),
    };
  }

  /**
   * List invoices for a merchant (with optional search/status filter)
   */
  async listMerchantInvoices(merchantId: string, query?: { status?: string; search?: string }) {
    return this.prisma.invoice.findMany({
      where: {
        merchantId,
        ...(query?.status && query.status !== "ALL" ? { status: query.status } : {}),
        ...(query?.search
          ? {
              OR: [
                { invoiceCode: { contains: query.search, mode: "insensitive" } },
                { depositAddress: { contains: query.search, mode: "insensitive" } },
                { order: { merchantOrderCode: { contains: query.search, mode: "insensitive" } } },
              ],
            }
          : {}),
      },
      include: { order: true, sweepTask: true },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  }

  /**
   * Recompute invoice totals and status after a block reorg drops one or more confirming transfers (FR-12).
   */
  async recomputeInvoiceAfterReorg(invoiceId: string) {
    await this.prisma.$transaction(async (tx) => {
      const invoice = await tx.invoice.findUnique({ where: { id: invoiceId } });
      if (!invoice || invoice.status === InvoiceStatus.PAID || invoice.status === InvoiceStatus.CANCELLED) {
        return;
      }

      const activeTransfers = await tx.onchainTransfer.findMany({
        where: { invoiceId, status: { not: TransferStatus.REORG_DROPPED } },
      });

      let receivedTotal = new Decimal(0);
      let confirmedOntime = new Decimal(0);
      for (const tr of activeTransfers) {
        const amt = new Decimal(tr.amount.toString());
        receivedTotal = receivedTotal.plus(amt);
        if (tr.status === TransferStatus.CONFIRMED && (!tr.isLateTransfer || invoice.lateAccepted)) {
          confirmedOntime = confirmedOntime.plus(amt);
        }
      }

      const hasConfirming = activeTransfers.some((t) => t.status === TransferStatus.CONFIRMING);
      const isExpired = Date.now() > invoice.expiresAt.getTime();
      let nextStatus: InvoiceStatus;
      if (receivedTotal.eq(0)) {
        nextStatus = isExpired ? InvoiceStatus.EXPIRED : InvoiceStatus.PENDING_PAYMENT;
      } else if (hasConfirming) {
        nextStatus = InvoiceStatus.CONFIRMING;
      } else {
        nextStatus = isExpired ? InvoiceStatus.NEEDS_RECONCILIATION : InvoiceStatus.UNDERPAID;
      }

      await tx.invoice.update({
        where: { id: invoiceId },
        data: {
          amountReceivedTotal: new Prisma.Decimal(receivedTotal.toFixed(18)),
          amountConfirmedOntime: new Prisma.Decimal(confirmedOntime.toFixed(18)),
          status: nextStatus,
        },
      });
    });
  }

  /**
   * Core Blockchain Event Ingestion & Confirmation Evaluation (UC-09, BR-05..BR-13, BR-23, CR-02)
   */
  async ingestAndEvaluateTransfer(input: {
    chainId: string;
    tokenContract: string;
    txHash: string;
    logIndex: number;
    fromAddress: string;
    toAddress: string;
    amountDecimal: string;
    blockNumber: bigint;
    blockHash: string;
    blockTimestamp: Date;
    currentHeadBlock: bigint;
  }) {
    const initialInv = await this.prisma.invoice.findFirst({
      where: { depositAddress: { equals: input.toAddress, mode: "insensitive" } },
      select: { id: true, orderId: true },
    });
    if (!initialInv) return null;

    const confirmations = Math.max(1, Number(input.currentHeadBlock - input.blockNumber) + 1);
    const isConfirmed = confirmations >= this.requiredConfirmations;

    const outboxEventIds: string[] = [];
    let sweepTaskId: string | null = null;
    let sweepHoldFlag = false;
    let isLate = false;

    await this.prisma.$transaction(async (tx) => {
      // Lock the parent Order row to guarantee at most ONE invoice per order can ever be marked PAID (BR-13)
      await tx.$executeRaw`SELECT id FROM orders WHERE id = ${initialInv.orderId}::uuid FOR UPDATE`;

      const invoice = await tx.invoice.findUnique({
        where: { id: initialInv.id },
        include: { order: true, merchant: { include: { config: true } }, sweepTask: true },
      });
      if (!invoice) return;

      isLate = input.blockTimestamp.getTime() > invoice.expiresAt.getTime() && !invoice.lateAccepted;
      sweepHoldFlag = invoice.sweepHoldFlag;

      // Idempotency check (chain_id, tx_hash, log_index) - BR-23
      const existingTransfer = await tx.onchainTransfer.findUnique({
        where: {
          chainId_txHash_logIndex: {
            chainId: input.chainId,
            txHash: input.txHash,
            logIndex: input.logIndex,
          },
        },
      });

      if (!existingTransfer) {
        await tx.onchainTransfer.create({
          data: {
            invoiceId: invoice.id,
            chainId: input.chainId,
            tokenContract: input.tokenContract,
            txHash: input.txHash,
            logIndex: input.logIndex,
            fromAddress: input.fromAddress,
            toAddress: input.toAddress,
            amount: new Prisma.Decimal(input.amountDecimal),
            blockNumber: input.blockNumber,
            blockHash: input.blockHash,
            blockTimestamp: input.blockTimestamp,
            confirmationsCount: confirmations,
            isLateTransfer: isLate,
            status: isConfirmed ? TransferStatus.CONFIRMED : TransferStatus.CONFIRMING,
          },
        });
      } else {
        await tx.onchainTransfer.update({
          where: { id: existingTransfer.id },
          data: {
            confirmationsCount: confirmations,
            status: isConfirmed ? TransferStatus.CONFIRMED : TransferStatus.CONFIRMING,
          },
        });
      }

      // Recompute totals from all non-reorged transfers for this invoice
      const allTransfers = await tx.onchainTransfer.findMany({
        where: { invoiceId: invoice.id, status: { not: TransferStatus.REORG_DROPPED } },
      });

      let receivedTotal = new Decimal(0);
      let confirmedOntimeTotal = new Decimal(0);

      for (const tr of allTransfers) {
        const amt = new Decimal(tr.amount.toString());
        receivedTotal = receivedTotal.plus(amt);
        if (tr.status === TransferStatus.CONFIRMED && (!tr.isLateTransfer || invoice.lateAccepted)) {
          confirmedOntimeTotal = confirmedOntimeTotal.plus(amt);
        }
      }

      // Case 0: Order or Invoice was already CANCELLED before funds arrived (BR-12, BR-20)
      if (
        invoice.status === InvoiceStatus.CANCELLED ||
        invoice.order.status === OrderStatus.CANCELLED
      ) {
        await tx.invoice.update({
          where: { id: invoice.id },
          data: { amountReceivedTotal: new Prisma.Decimal(receivedTotal.toFixed(18)) },
        });
        if (!existingTransfer) {
          await tx.refundRequest.create({
            data: {
              merchantId: invoice.merchantId,
              orderId: invoice.orderId,
              invoiceId: invoice.id,
              refundCode: this.generateCode("REF"),
              reasonType: RefundReasonType.ORDER_CANCELLED,
              sourceWalletType: RefundSourceWallet.INVOICE_WALLET,
              amountRefund: new Prisma.Decimal(input.amountDecimal),
              status: RefundStatus.AWAITING_ADDRESS,
            },
          });
        }
        return;
      }

      // Case 1: Order already paid by ANOTHER invoice (BR-13) -> auto-create refund for duplicate arrival
      if (
        [OrderStatus.AWAITING_FULFILLMENT, OrderStatus.PREPARING, OrderStatus.DELIVERED].includes(
          invoice.order.status as OrderStatus
        ) &&
        invoice.status !== InvoiceStatus.PAID
      ) {
        await tx.invoice.update({
          where: { id: invoice.id },
          data: { amountReceivedTotal: new Prisma.Decimal(receivedTotal.toFixed(18)) },
        });
        if (!existingTransfer) {
          await tx.refundRequest.create({
            data: {
              merchantId: invoice.merchantId,
              orderId: invoice.orderId,
              invoiceId: invoice.id,
              refundCode: this.generateCode("REF"),
              reasonType: RefundReasonType.DUPLICATE_ATTEMPT,
              sourceWalletType: RefundSourceWallet.INVOICE_WALLET,
              amountRefund: new Prisma.Decimal(input.amountDecimal),
              status: RefundStatus.AWAITING_ADDRESS,
            },
          });
        }
        return;
      }

      // Case 1B: Additional transfer arriving or confirming AFTER this invoice is already PAID (post-PAID overpayment)
      if (invoice.status === InvoiceStatus.PAID) {
        const expected = new Decimal(invoice.amountExpected.toString());
        const newOverpaid = Decimal.max(0, receivedTotal.minus(expected));
        await tx.invoice.update({
          where: { id: invoice.id },
          data: {
            amountReceivedTotal: new Prisma.Decimal(receivedTotal.toFixed(18)),
            amountOverpaidLiability: new Prisma.Decimal(newOverpaid.toFixed(18)),
          },
        });
        // Ensure all excess received above expected is covered by OVERPAYMENT refund requests
        // (even when a concurrent transfer was already ingested as CONFIRMING before the first transfer marked PAID)
        const existingOverpayRefunds = await tx.refundRequest.findMany({
          where: {
            invoiceId: invoice.id,
            reasonType: RefundReasonType.OVERPAYMENT,
            status: { not: RefundStatus.REJECTED },
          },
          select: { amountRefund: true },
        });
        const alreadyCoveredOverpay = existingOverpayRefunds.reduce(
          (acc, rf) => acc.plus(new Decimal(rf.amountRefund.toString())),
          new Decimal(0)
        );
        const uncoveredOverpay = newOverpaid.minus(alreadyCoveredOverpay);
        if (uncoveredOverpay.gt(0)) {
          // Funds beyond the original SweepTask amount remain sitting in INVOICE_WALLET
          const sweepAmount = invoice.sweepTask?.amountToSweep
            ? new Decimal(invoice.sweepTask.amountToSweep.toString())
            : new Decimal(0);
          const alreadySwept =
            invoice.sweepTask?.status === SweepStatus.COMPLETED ||
            invoice.sweepTask?.status === SweepStatus.TX_SENT;
          const excessStillInInvoiceWallet = receivedTotal.gt(sweepAmount);
          await tx.refundRequest.create({
            data: {
              merchantId: invoice.merchantId,
              orderId: invoice.orderId,
              invoiceId: invoice.id,
              refundCode: this.generateCode("REF"),
              reasonType: RefundReasonType.OVERPAYMENT,
              sourceWalletType:
                excessStillInInvoiceWallet || !alreadySwept
                  ? RefundSourceWallet.INVOICE_WALLET
                  : RefundSourceWallet.SHOP_REFUND_WALLET,
              amountRefund: new Prisma.Decimal(uncoveredOverpay.toFixed(18)),
              status: RefundStatus.AWAITING_ADDRESS,
            },
          });
        }
        return;
      }

      // Case 2: Late transfer arriving on unpaid invoice (BR-11)
      if (isLate) {
        await tx.invoice.update({
          where: { id: invoice.id },
          data: {
            amountReceivedTotal: new Prisma.Decimal(receivedTotal.toFixed(18)),
            status: InvoiceStatus.NEEDS_RECONCILIATION,
          },
        });
        return;
      }

      // Case 3: On-time transfer still confirming (< 40 confirmations) or underpaid
      const expected = new Decimal(invoice.amountExpected.toString());
      if (confirmedOntimeTotal.lt(expected)) {
        const hasAnyConfirming = allTransfers.some((t) => t.status === TransferStatus.CONFIRMING);
        const nowExpired = Date.now() > invoice.expiresAt.getTime() && !hasAnyConfirming;
        const nextStatus = nowExpired
          ? InvoiceStatus.NEEDS_RECONCILIATION
          : hasAnyConfirming
            ? InvoiceStatus.CONFIRMING
            : InvoiceStatus.UNDERPAID;

        await tx.invoice.update({
          where: { id: invoice.id },
          data: {
            amountReceivedTotal: new Prisma.Decimal(receivedTotal.toFixed(18)),
            amountConfirmedOntime: new Prisma.Decimal(confirmedOntimeTotal.toFixed(18)),
            status: nextStatus,
          },
        });
        return;
      }

      // Case 4: Confirmed on-time total >= expected! Mark PAID atomically with Outbox Webhook & SweepTask (CR-02)
      const overpaid = Decimal.max(0, confirmedOntimeTotal.minus(expected));

      await tx.invoice.update({
        where: { id: invoice.id },
        data: {
          amountReceivedTotal: new Prisma.Decimal(receivedTotal.toFixed(18)),
          amountConfirmedOntime: new Prisma.Decimal(confirmedOntimeTotal.toFixed(18)),
          amountOverpaidLiability: new Prisma.Decimal(overpaid.toFixed(18)),
          status: InvoiceStatus.PAID,
          paidAt: new Date(),
        },
      });

      // Update order to AWAITING_FULFILLMENT unless cancel was requested
      if (invoice.order.status === OrderStatus.PENDING_PAYMENT) {
        await tx.order.update({
          where: { id: invoice.orderId },
          data: { status: OrderStatus.AWAITING_FULFILLMENT },
        });
      }

      // Transactional Outbox Webhook
      const eventId = `evt_${invoice.invoiceCode}_paid`;
      const existingWh = await tx.webhookDelivery.findUnique({ where: { eventId } });
      if (!existingWh) {
        const wh = await tx.webhookDelivery.create({
          data: {
            merchantId: invoice.merchantId,
            invoiceId: invoice.id,
            eventId,
            eventType: "invoice.paid",
            payloadJson: {
              eventId,
              eventType: "invoice.paid",
              merchantCode: invoice.merchant.merchantCode,
              merchantOrderCode: invoice.order.merchantOrderCode,
              invoiceCode: invoice.invoiceCode,
              amountExpected: expected.toString(),
              amountConfirmed: confirmedOntimeTotal.toString(),
              overpaidAmount: overpaid.toString(),
              paidAt: new Date().toISOString(),
            },
            status: WebhookStatus.PENDING,
          },
        });
        outboxEventIds.push(wh.id);
      }

      // Create Sweep Task for FULL confirmed amount (including overpayment, BR-08)
      if (invoice.merchant.config) {
        const existingSweep = await tx.sweepTask.findUnique({ where: { invoiceId: invoice.id } });
        if (!existingSweep) {
          const sw = await tx.sweepTask.create({
            data: {
              merchantId: invoice.merchantId,
              invoiceId: invoice.id,
              sourceAddress: invoice.depositAddress,
              destinationAddress: invoice.merchant.config.treasuryWalletAddress,
              amountToSweep: new Prisma.Decimal(confirmedOntimeTotal.toFixed(18)),
              reservedFlag: true,
              status: SweepStatus.PENDING,
            },
          });
          sweepTaskId = sw.id;
        }
      }

      // Auto-create Overpayment Refund Request from SHOP_REFUND_WALLET (BR-08, BR-14)
      if (overpaid.gt(0)) {
        await tx.refundRequest.create({
          data: {
            merchantId: invoice.merchantId,
            orderId: invoice.orderId,
            invoiceId: invoice.id,
            refundCode: this.generateCode("REF"),
            reasonType: RefundReasonType.OVERPAYMENT,
            sourceWalletType: RefundSourceWallet.SHOP_REFUND_WALLET,
            amountRefund: new Prisma.Decimal(overpaid.toFixed(18)),
            status: RefundStatus.AWAITING_ADDRESS,
          },
        });
      }
    });

    // Push outbox jobs to Redis BullMQ (if Redis misses, periodic sync recovers)
    for (const whId of outboxEventIds) {
      await this.queueService.enqueueWebhook(whId);
    }
    if (sweepTaskId && !sweepHoldFlag) {
      await this.queueService.enqueueSweep(sweepTaskId);
    }

    return { confirmations, isConfirmed, isLate };
  }
}
