import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import Decimal from "decimal.js";
import { ethers } from "ethers";
import * as crypto from "crypto";
import {
  InvoiceStatus,
  OrderStatus,
  RefundReasonType,
  RefundSourceWallet,
  RefundStatus,
  SPG_ERROR_CODES,
  SweepStatus,
  TransferStatus,
  WebhookStatus,
} from "@spg/shared";
import { PrismaService } from "../prisma/prisma.service";
import { QueueService } from "../queues/queue.service";

const VALID_FULFILLMENT_TRANSITIONS: Record<string, string[]> = {
  [OrderStatus.AWAITING_FULFILLMENT]: [OrderStatus.PREPARING],
  [OrderStatus.PREPARING]: [OrderStatus.DELIVERED],
};

@Injectable()
export class ReconciliationRefundService {
  private readonly expiryMinutes = Number(process.env.INVOICE_EXPIRY_MINUTES || 15);

  constructor(
    private readonly prisma: PrismaService,
    private readonly queueService: QueueService
  ) {}

  private genRefundCode() {
    return `REF-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
  }

  /**
   * API-07: Customer requests order cancellation (BR-20, BR-21, CR-01)
   */
  async cancelOrder(orderId: string, customerUserId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        merchant: true,
        invoices: { orderBy: { attemptNo: "desc" }, include: { transfers: true, sweepTask: true } },
      },
    });
    if (!order || order.customerUserId !== customerUserId) {
      throw new ForbiddenException("Not owner of this order (SPG-RBAC-403)");
    }
    if ([OrderStatus.PREPARING, OrderStatus.DELIVERED, OrderStatus.CANCELLED].includes(order.status as OrderStatus)) {
      throw new ConflictException("Order cannot be cancelled in current fulfillment state");
    }

    const activeInv = order.invoices[0];
    if (!activeInv || new Decimal(activeInv.amountReceivedTotal.toString()).eq(0)) {
      // No money received -> cancel immediately & keep watching address (BR-20)
      let whId: string | null = null;
      await this.prisma.$transaction(async (tx) => {
        await tx.order.update({ where: { id: order.id }, data: { status: OrderStatus.CANCELLED } });
        if (activeInv) {
          await tx.invoice.update({ where: { id: activeInv.id }, data: { status: InvoiceStatus.CANCELLED } });
          const eventId = `evt_${activeInv.invoiceCode}_cancelled_${Date.now()}`;
          const wh = await tx.webhookDelivery.create({
            data: {
              merchantId: order.merchantId,
              invoiceId: activeInv.id,
              eventId,
              eventType: "order.cancelled",
              payloadJson: {
                eventId,
                eventType: "order.cancelled",
                merchantCode: order.merchant.merchantCode,
                merchantOrderCode: order.merchantOrderCode,
                invoiceCode: activeInv.invoiceCode,
                cancelledAt: new Date().toISOString(),
              },
              status: WebhookStatus.PENDING,
            },
          });
          whId = wh.id;
        }
      });
      if (whId) await this.queueService.enqueueWebhook(whId);
      return { cancelledImmediately: true, status: OrderStatus.CANCELLED };
    }

    // Money detected/paid -> set CANCEL_REQUESTED + sweepHoldFlag = true + create RefundRequest (CR-01)
    const refund = await this.prisma.$transaction(async (tx) => {
      await tx.order.update({ where: { id: order.id }, data: { status: OrderStatus.CANCEL_REQUESTED } });
      await tx.invoice.update({ where: { id: activeInv.id }, data: { sweepHoldFlag: true } });

      const existingRef = await tx.refundRequest.findFirst({
        where: {
          invoiceId: activeInv.id,
          reasonType: RefundReasonType.ORDER_CANCELLED,
          status: { not: RefundStatus.REJECTED },
        },
      });
      if (existingRef) return existingRef;

      const sourceWallet =
        activeInv.sweepTask?.status === SweepStatus.COMPLETED || activeInv.sweepTask?.status === SweepStatus.TX_SENT
          ? RefundSourceWallet.SHOP_REFUND_WALLET
          : RefundSourceWallet.INVOICE_WALLET;

      return tx.refundRequest.create({
        data: {
          merchantId: order.merchantId,
          orderId: order.id,
          invoiceId: activeInv.id,
          refundCode: this.genRefundCode(),
          reasonType: RefundReasonType.ORDER_CANCELLED,
          sourceWalletType: sourceWallet,
          amountRefund: activeInv.amountReceivedTotal,
          requestedByUserId: customerUserId,
          status: RefundStatus.AWAITING_ADDRESS,
        },
      });
    });

    return { cancelledImmediately: false, status: OrderStatus.CANCEL_REQUESTED, refund };
  }

  /**
   * API-08: Customer submits or edits recipient address while status is AWAITING_ADDRESS or PENDING_APPROVAL (BR-16)
   */
  async submitRecipientAddress(
    refundCode: string,
    customerUserId: string,
    recipientAddress: string,
    tokenOrderId?: string
  ) {
    if (!recipientAddress || !ethers.isAddress(recipientAddress)) {
      throw new BadRequestException("Invalid Ethereum address");
    }

    const refund = await this.prisma.refundRequest.findUnique({
      where: { refundCode },
      include: { order: true },
    });
    if (!refund) throw new NotFoundException("Refund request not found");
    if (refund.order.customerUserId !== customerUserId) {
      throw new ForbiddenException("Customer does not own this order (SPG-RBAC-403)");
    }
    if (tokenOrderId && refund.orderId !== tokenOrderId) {
      throw new ForbiddenException("Verification token does not match this refund order (SPG-RBAC-403)");
    }

    if (
      refund.addressLocked ||
      ![RefundStatus.AWAITING_ADDRESS, RefundStatus.PENDING_APPROVAL].includes(refund.status as RefundStatus)
    ) {
      throw new HttpException(
        { code: SPG_ERROR_CODES.REFUND_ADDRESS_LOCKED, message: "Refund address is locked after merchant approval" },
        423
      );
    }

    return this.prisma.refundRequest.update({
      where: { id: refund.id },
      data: {
        recipientAddress: ethers.getAddress(recipientAddress),
        status: RefundStatus.PENDING_APPROVAL,
      },
    });
  }

  /**
   * Staff or Owner creates a manual refund proposal (UC-04, BR-15)
   */
  async createRefundProposal(params: {
    merchantId: string;
    actorUserId: string;
    invoiceId: string;
    reasonType: RefundReasonType;
    amountRefund: string;
  }) {
    if (!params.invoiceId || !params.reasonType || params.amountRefund === undefined) {
      throw new BadRequestException("invoiceId, reasonType, and amountRefund are required");
    }
    let amtDec: Decimal;
    try {
      amtDec = new Decimal(params.amountRefund);
    } catch {
      throw new BadRequestException("Invalid amountRefund");
    }
    if (!amtDec.isFinite() || amtDec.lte(0)) {
      throw new BadRequestException("amountRefund must be > 0");
    }

    const invoice = await this.prisma.invoice.findFirst({
      where: { id: params.invoiceId, merchantId: params.merchantId },
      include: { sweepTask: true },
    });
    if (!invoice) throw new NotFoundException("Invoice not found in your shop");

    const maxRefundable = new Decimal(invoice.amountReceivedTotal.toString());
    if (amtDec.gt(maxRefundable)) {
      throw new BadRequestException(
        `amountRefund (${amtDec.toString()}) cannot exceed received amount (${maxRefundable.toString()})`
      );
    }

    const sourceWallet =
      invoice.sweepTask?.status === SweepStatus.COMPLETED || invoice.sweepTask?.status === SweepStatus.TX_SENT
        ? RefundSourceWallet.SHOP_REFUND_WALLET
        : RefundSourceWallet.INVOICE_WALLET;

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.refundRequest.create({
        data: {
          merchantId: params.merchantId,
          orderId: invoice.orderId,
          invoiceId: invoice.id,
          refundCode: this.genRefundCode(),
          reasonType: params.reasonType,
          sourceWalletType: sourceWallet,
          amountRefund: new Prisma.Decimal(amtDec.toFixed(18)),
          requestedByUserId: params.actorUserId,
          status: RefundStatus.AWAITING_ADDRESS,
        },
      });
      await tx.auditLog.create({
        data: {
          merchantId: params.merchantId,
          actorUserId: params.actorUserId,
          actionCode: "REFUND_PROPOSAL_CREATED",
          entityType: "REFUND_REQUEST",
          entityId: created.id,
          metadataJson: {
            refundCode: created.refundCode,
            reasonType: params.reasonType,
            amountRefund: amtDec.toString(),
          },
        },
      });
      return created;
    });
  }

  /**
   * API-09: Merchant Owner extends underpaid expired invoice max 1 time (+15m) (BR-10)
   */
  async extendInvoiceDeadline(merchantId: string, invoiceId: string, ownerUserId: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id: invoiceId, merchantId },
    });
    if (!invoice) throw new NotFoundException("Invoice not found in your shop");
    if (invoice.status !== InvoiceStatus.NEEDS_RECONCILIATION) {
      throw new ConflictException("Invoice is not in NEEDS_RECONCILIATION state");
    }
    if (invoice.extensionCount >= 1) {
      throw new HttpException(
        { code: SPG_ERROR_CODES.EXTENSION_LIMIT_REACHED, message: "Maximum 1 extension reached (BR-10)" },
        HttpStatus.UNPROCESSABLE_ENTITY
      );
    }
    const received = new Decimal(invoice.amountReceivedTotal.toString());
    const expected = new Decimal(invoice.amountExpected.toString());
    if (received.gte(expected)) {
      throw new HttpException(
        { message: "Invoice already received full/late amount; use ACCEPT or REJECT instead of extending" },
        HttpStatus.UNPROCESSABLE_ENTITY
      );
    }

    const newExpiry = new Date(Date.now() + this.expiryMinutes * 60 * 1000);
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.invoice.update({
        where: { id: invoice.id },
        data: {
          extensionCount: 1,
          extendedAt: new Date(),
          expiresAt: newExpiry,
          status: InvoiceStatus.UNDERPAID,
        },
      });
      await tx.auditLog.create({
        data: {
          merchantId,
          actorUserId: ownerUserId,
          actionCode: "INVOICE_EXTENDED",
          entityType: "INVOICE",
          entityId: invoice.id,
          metadataJson: { newExpiry: newExpiry.toISOString() },
        },
      });
      return updated;
    });
  }

  /**
   * API-10: Merchant Owner accepts or rejects late/underpaid reconciliation invoice (BR-11, BR-13)
   */
  async resolveReconciliation(
    merchantId: string,
    invoiceId: string,
    ownerUserId: string,
    decision: "ACCEPT" | "REJECT"
  ) {
    if (!["ACCEPT", "REJECT"].includes(decision)) {
      throw new BadRequestException("decision must be ACCEPT or REJECT");
    }

    const invoice = await this.prisma.invoice.findFirst({
      where: { id: invoiceId, merchantId },
      include: { order: true, transfers: true, merchant: { include: { config: true } } },
    });
    if (!invoice) throw new NotFoundException("Invoice not found in your shop");
    if (invoice.status !== InvoiceStatus.NEEDS_RECONCILIATION) {
      throw new ConflictException("Invoice is not in NEEDS_RECONCILIATION state");
    }

    if (decision === "REJECT") {
      return this.prisma.$transaction(async (tx) => {
        await tx.invoice.update({ where: { id: invoice.id }, data: { status: InvoiceStatus.CANCELLED } });
        const refund = await tx.refundRequest.create({
          data: {
            merchantId,
            orderId: invoice.orderId,
            invoiceId: invoice.id,
            refundCode: this.genRefundCode(),
            reasonType: RefundReasonType.LATE_REJECTED,
            sourceWalletType: RefundSourceWallet.INVOICE_WALLET,
            amountRefund: invoice.amountReceivedTotal,
            requestedByUserId: ownerUserId,
            status: RefundStatus.AWAITING_ADDRESS,
          },
        });
        await tx.auditLog.create({
          data: {
            merchantId,
            actorUserId: ownerUserId,
            actionCode: "RECONCILIATION_REJECTED_TO_REFUND",
            entityType: "INVOICE",
            entityId: invoice.id,
            metadataJson: { refundCode: refund.refundCode },
          },
        });
        return { decision: "REJECT", refund };
      });
    }

    // ACCEPT: ensure order wasn't already paid by another invoice (BR-13)
    if (
      [OrderStatus.AWAITING_FULFILLMENT, OrderStatus.PREPARING, OrderStatus.DELIVERED].includes(
        invoice.order.status as OrderStatus
      )
    ) {
      throw new ConflictException("Order was already paid by another invoice; must refund instead (BR-13)");
    }

    const activeTransfers = invoice.transfers.filter((t) => t.status !== TransferStatus.REORG_DROPPED);
    const totalDetected = activeTransfers.reduce(
      (acc, t) => acc.plus(new Decimal(t.amount.toString())),
      new Decimal(0)
    );
    const expected = new Decimal(invoice.amountExpected.toString());
    if (totalDetected.lt(expected)) {
      throw new HttpException(
        { message: "Cannot ACCEPT underpaid invoice with total received < expected; extend or reject instead" },
        HttpStatus.UNPROCESSABLE_ENTITY
      );
    }

    let sweepTaskId: string | null = null;
    let webhookId: string | null = null;

    const updated = await this.prisma.$transaction(async (tx) => {
      const confirmedTotal = activeTransfers
        .filter((t) => t.status === TransferStatus.CONFIRMED)
        .reduce((acc, t) => acc.plus(new Decimal(t.amount.toString())), new Decimal(0));

      const allConfirmedEnough = confirmedTotal.gte(expected);
      const overpaid = allConfirmedEnough ? Decimal.max(0, confirmedTotal.minus(expected)) : new Decimal(0);

      const inv = await tx.invoice.update({
        where: { id: invoice.id },
        data: {
          lateAccepted: true,
          amountConfirmedOntime: new Prisma.Decimal(confirmedTotal.toFixed(18)),
          amountOverpaidLiability: new Prisma.Decimal(overpaid.toFixed(18)),
          status: allConfirmedEnough ? InvoiceStatus.PAID : InvoiceStatus.CONFIRMING,
          paidAt: allConfirmedEnough ? new Date() : null,
        },
      });

      if (allConfirmedEnough) {
        await tx.order.update({
          where: { id: invoice.orderId },
          data: { status: OrderStatus.AWAITING_FULFILLMENT },
        });
        if (invoice.merchant.config) {
          const existingSweep = await tx.sweepTask.findUnique({ where: { invoiceId: invoice.id } });
          if (!existingSweep) {
            const sw = await tx.sweepTask.create({
              data: {
                merchantId,
                invoiceId: invoice.id,
                sourceAddress: invoice.depositAddress,
                destinationAddress: invoice.merchant.config.treasuryWalletAddress,
                amountToSweep: new Prisma.Decimal(confirmedTotal.toFixed(18)),
                status: SweepStatus.PENDING,
              },
            });
            sweepTaskId = sw.id;
          }
        }
        const eventId = `evt_${invoice.invoiceCode}_late_paid`;
        const existingWh = await tx.webhookDelivery.findUnique({ where: { eventId } });
        if (!existingWh) {
          const wh = await tx.webhookDelivery.create({
            data: {
              merchantId,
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
                amountConfirmed: confirmedTotal.toString(),
                overpaidAmount: overpaid.toString(),
              },
              status: WebhookStatus.PENDING,
            },
          });
          webhookId = wh.id;
        }
        if (overpaid.gt(0)) {
          await tx.refundRequest.create({
            data: {
              merchantId,
              orderId: invoice.orderId,
              invoiceId: invoice.id,
              refundCode: this.genRefundCode(),
              reasonType: RefundReasonType.OVERPAYMENT,
              sourceWalletType: RefundSourceWallet.SHOP_REFUND_WALLET,
              amountRefund: new Prisma.Decimal(overpaid.toFixed(18)),
              status: RefundStatus.AWAITING_ADDRESS,
            },
          });
        }
      }

      await tx.auditLog.create({
        data: {
          merchantId,
          actorUserId: ownerUserId,
          actionCode: "LATE_PAYMENT_ACCEPTED",
          entityType: "INVOICE",
          entityId: invoice.id,
          metadataJson: { allConfirmedEnough, overpaid: overpaid.toString() },
        },
      });
      return inv;
    });

    if (sweepTaskId) await this.queueService.enqueueSweep(sweepTaskId);
    if (webhookId) await this.queueService.enqueueWebhook(webhookId);

    return { decision: "ACCEPT", invoice: updated };
  }

  /**
   * API-11: Idempotent Refund Approval + Lock Address + Enqueue Execution (BR-16, BR-18, BR-20)
   * Serialized via SELECT ... FOR UPDATE inside transaction to prevent concurrent double-approval.
   */
  async approveRefund(merchantId: string, refundId: string, ownerUserId: string) {
    let shouldEnqueue = false;

    const result = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT id FROM refund_requests WHERE id = ${refundId}::uuid FOR UPDATE`;

      const refund = await tx.refundRequest.findFirst({
        where: { id: refundId, merchantId },
        include: { invoice: { include: { sweepTask: true, transfers: true } } },
      });
      if (!refund) throw new NotFoundException("Refund request not found in your shop");

      // Idempotent check (BR-18): repeated clicks return current progress
      if (
        [
          RefundStatus.AWAITING_FUNDS,
          RefundStatus.AWAITING_GAS,
          RefundStatus.TX_SENT,
          RefundStatus.COMPLETED,
        ].includes(refund.status as RefundStatus)
      ) {
        return { idempotentReused: true, code: SPG_ERROR_CODES.REFUND_ALREADY_APPROVED, refund };
      }

      if (refund.status === RefundStatus.REJECTED) {
        throw new ConflictException("Cannot approve a rejected refund request");
      }

      if (!refund.recipientAddress || refund.status !== RefundStatus.PENDING_APPROVAL) {
        throw new BadRequestException("Customer has not provided a recipient address yet");
      }

      const sourceWallet =
        refund.invoice.sweepTask?.status === SweepStatus.COMPLETED ||
        refund.invoice.sweepTask?.status === SweepStatus.TX_SENT
          ? RefundSourceWallet.SHOP_REFUND_WALLET
          : RefundSourceWallet.INVOICE_WALLET;

      // BR-20 / UC-06 Alt 2B: If refunding from INVOICE_WALLET while transfer is still < 40 confirmations,
      // wait in AWAITING_FUNDS until 40/40 confirmations settle (prevents reorg loss!)
      const hasConfirmingTransfers = refund.invoice.transfers.some(
        (t) => t.status === TransferStatus.CONFIRMING
      );
      const nextStatus =
        sourceWallet === RefundSourceWallet.INVOICE_WALLET && hasConfirmingTransfers
          ? RefundStatus.AWAITING_FUNDS
          : RefundStatus.AWAITING_GAS;

      const updated = await tx.refundRequest.update({
        where: { id: refund.id },
        data: {
          addressLocked: true,
          approvedByUserId: ownerUserId,
          sourceWalletType: sourceWallet,
          status: nextStatus,
        },
      });

      await tx.auditLog.create({
        data: {
          merchantId,
          actorUserId: ownerUserId,
          actionCode: "REFUND_APPROVED",
          entityType: "REFUND_REQUEST",
          entityId: refund.id,
          metadataJson: {
            sourceWallet,
            recipientAddress: refund.recipientAddress,
            waitingConfirmations: hasConfirmingTransfers,
          },
        },
      });

      shouldEnqueue = nextStatus === RefundStatus.AWAITING_GAS;
      return { idempotentReused: false, refund: updated };
    });

    if (shouldEnqueue) {
      await this.queueService.enqueueRefund(result.refund.id);
    }
    return result;
  }

  /**
   * UC-06: Merchant Owner rejects a pending refund/cancel request and releases sweepHoldFlag (CR-01)
   */
  async rejectRefund(merchantId: string, refundId: string, ownerUserId: string, reason?: string) {
    let releaseSweepTaskId: string | null = null;

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT id FROM refund_requests WHERE id = ${refundId}::uuid FOR UPDATE`;

      const refund = await tx.refundRequest.findFirst({
        where: { id: refundId, merchantId },
        include: { invoice: { include: { sweepTask: true } }, order: true },
      });
      if (!refund) throw new NotFoundException("Refund request not found in your shop");

      if (![RefundStatus.AWAITING_ADDRESS, RefundStatus.PENDING_APPROVAL].includes(refund.status as RefundStatus)) {
        throw new ConflictException(`Cannot reject refund in status ${refund.status}`);
      }

      const res = await tx.refundRequest.update({
        where: { id: refund.id },
        data: { status: RefundStatus.REJECTED, approvedByUserId: ownerUserId },
      });

      // Release sweepHoldFlag and revert order status if this was a cancel request
      if (refund.reasonType === RefundReasonType.ORDER_CANCELLED) {
        await tx.invoice.update({
          where: { id: refund.invoiceId },
          data: { sweepHoldFlag: false },
        });
        if (refund.order.status === OrderStatus.CANCEL_REQUESTED) {
          await tx.order.update({
            where: { id: refund.orderId },
            data: {
              status:
                refund.invoice.status === InvoiceStatus.PAID
                  ? OrderStatus.AWAITING_FULFILLMENT
                  : OrderStatus.PENDING_PAYMENT,
            },
          });
        }
        if (
          refund.invoice.sweepTask &&
          [SweepStatus.PENDING, SweepStatus.AWAITING_GAS].includes(
            refund.invoice.sweepTask.status as SweepStatus
          )
        ) {
          releaseSweepTaskId = refund.invoice.sweepTask.id;
        }
      }

      await tx.auditLog.create({
        data: {
          merchantId,
          actorUserId: ownerUserId,
          actionCode: "REFUND_REJECTED",
          entityType: "REFUND_REQUEST",
          entityId: refund.id,
          metadataJson: { reason: reason || "Rejected by merchant owner" },
        },
      });

      return res;
    });

    if (releaseSweepTaskId) {
      await this.queueService.enqueueSweep(releaseSweepTaskId);
    }

    return { rejected: true, refund: updated };
  }

  /**
   * Staff/Owner updates order fulfillment status with strict state machine & AuditLog + Webhook (UC-04, NFR-12)
   */
  async updateOrderFulfillment(
    merchantId: string,
    orderId: string,
    status: OrderStatus,
    actorUserId?: string
  ) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, merchantId },
      include: { merchant: true, invoices: { orderBy: { attemptNo: "desc" }, take: 1 } },
    });
    if (!order) throw new NotFoundException("Order not found in your shop");

    const allowedNext = VALID_FULFILLMENT_TRANSITIONS[order.status] || [];
    if (!allowedNext.includes(status)) {
      throw new ConflictException(
        `Invalid fulfillment transition from ${order.status} to ${status}`
      );
    }

    let webhookId: string | null = null;
    const updated = await this.prisma.$transaction(async (tx) => {
      const res = await tx.order.update({ where: { id: order.id }, data: { status } });
      await tx.auditLog.create({
        data: {
          merchantId,
          actorUserId: actorUserId || null,
          actionCode: "ORDER_FULFILLMENT_UPDATED",
          entityType: "ORDER",
          entityId: order.id,
          metadataJson: { fromStatus: order.status, toStatus: status },
        },
      });
      const latestInv = order.invoices[0];
      if (latestInv) {
        const eventId = `evt_${latestInv.invoiceCode}_order_${status.toLowerCase()}_${Date.now()}`;
        const wh = await tx.webhookDelivery.create({
          data: {
            merchantId,
            invoiceId: latestInv.id,
            eventId,
            eventType: "order.fulfillment_updated",
            payloadJson: {
              eventId,
              eventType: "order.fulfillment_updated",
              merchantCode: order.merchant.merchantCode,
              merchantOrderCode: order.merchantOrderCode,
              invoiceCode: latestInv.invoiceCode,
              orderStatus: status,
              updatedAt: new Date().toISOString(),
            },
            status: WebhookStatus.PENDING,
          },
        });
        webhookId = wh.id;
      }
      return res;
    });

    if (webhookId) await this.queueService.enqueueWebhook(webhookId);
    return updated;
  }
}
