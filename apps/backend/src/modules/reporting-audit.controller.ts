import { Controller, Get, NotFoundException, Param, Post, Req, UseGuards } from "@nestjs/common";
import Decimal from "decimal.js";
import { InvoiceStatus, RefundStatus, SweepStatus, UserRole, WebhookStatus } from "@spg/shared";
import { PrismaService } from "../prisma/prisma.service";
import { JwtRolesGuard, Roles } from "../auth/auth.guard";
import { QueueService } from "../queues/queue.service";

@Controller("api/v1")
export class ReportingAuditController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queueService: QueueService
  ) {}

  // API-13: Merchant Dashboard Summary (accurately separating salesRevenue vs outstanding refundLiability, BR-08)
  @Get("merchant/dashboard/summary")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.MERCHANT_OWNER, UserRole.MERCHANT_STAFF)
  async getDashboardSummary(@Req() req: any) {
    const merchantId = req.user.merchantId;
    const [merchant, invoices, sweeps, refunds, webhooks] = await Promise.all([
      this.prisma.merchant.findUnique({ where: { id: merchantId }, include: { config: true } }),
      this.prisma.invoice.findMany({
        where: { merchantId },
        include: { order: true, sweepTask: true },
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.sweepTask.findMany({ where: { merchantId }, orderBy: { updatedAt: "desc" } }),
      this.prisma.refundRequest.findMany({
        where: { merchantId },
        include: { invoice: true, order: true },
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.webhookDelivery.findMany({
        where: { merchantId },
        include: { invoice: true },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    let salesRevenue = new Decimal(0);
    let totalReceived = new Decimal(0);

    for (const inv of invoices) {
      totalReceived = totalReceived.plus(inv.amountReceivedTotal.toString());
      if (inv.status === InvoiceStatus.PAID) {
        salesRevenue = salesRevenue.plus(inv.amountExpected.toString());
      }
    }

    // Outstanding refund liability = sum of all active (non-COMPLETED, non-REJECTED) refund requests
    let refundLiability = new Decimal(0);
    const activeRefundStatuses: RefundStatus[] = [
      RefundStatus.AWAITING_ADDRESS,
      RefundStatus.PENDING_APPROVAL,
      RefundStatus.AWAITING_FUNDS,
      RefundStatus.AWAITING_GAS,
      RefundStatus.TX_SENT,
    ];
    for (const rf of refunds) {
      if (activeRefundStatuses.includes(rf.status as RefundStatus)) {
        refundLiability = refundLiability.plus(rf.amountRefund.toString());
      }
    }

    let sweptTotal = new Decimal(0);
    let awaitingSweepTotal = new Decimal(0);
    let totalGasEth = new Decimal(0);

    for (const sw of sweeps) {
      totalGasEth = totalGasEth.plus(sw.gasTopupEth.toString()).plus(sw.sweepGasFeeEth.toString());
      if (sw.status === SweepStatus.COMPLETED) {
        sweptTotal = sweptTotal.plus(sw.amountToSweep.toString());
      } else {
        awaitingSweepTotal = awaitingSweepTotal.plus(sw.amountToSweep.toString());
      }
    }

    for (const rf of refunds) {
      totalGasEth = totalGasEth.plus(rf.gasFeeEth.toString());
    }

    const needsReconciliation = invoices.filter((i) => i.status === InvoiceStatus.NEEDS_RECONCILIATION);
    const pendingRefunds = refunds.filter((r) => activeRefundStatuses.includes(r.status as RefundStatus));

    return {
      merchant: merchant
        ? {
            id: merchant.id,
            merchantCode: merchant.merchantCode,
            name: merchant.name,
            treasuryWalletAddress: merchant.config?.treasuryWalletAddress,
            refundWalletAddress: merchant.config?.refundWalletAddress,
            webhookUrl: merchant.config?.webhookUrl,
            apiKeyId: merchant.config?.apiKeyId,
            sweepThreshold: merchant.config?.sweepThreshold?.toString() || "0",
          }
        : null,
      metrics: {
        salesRevenue: salesRevenue.toString(),
        totalReceived: totalReceived.toString(),
        sweptTotal: sweptTotal.toString(),
        awaitingSweepTotal: awaitingSweepTotal.toString(),
        refundLiability: refundLiability.toString(),
        totalGasEth: totalGasEth.toString(),
        needsReconciliationCount: needsReconciliation.length,
        pendingRefundsCount: pendingRefunds.length,
      },
      invoices,
      sweeps,
      refunds,
      webhooks,
    };
  }

  // API-12: Manual Webhook Replay for Merchant Owner or Gateway Admin (resets attemptCount + AuditLog)
  @Post("webhooks/:deliveryId/replay")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.MERCHANT_OWNER, UserRole.GATEWAY_ADMIN)
  async replayWebhook(@Param("deliveryId") deliveryId: string, @Req() req: any) {
    const where: any = { id: deliveryId };
    if (req.user.role === UserRole.MERCHANT_OWNER) {
      where.merchantId = req.user.merchantId;
    }

    const delivery = await this.prisma.webhookDelivery.findFirst({ where });
    if (!delivery) throw new NotFoundException("Webhook delivery not found");

    const updated = await this.prisma.$transaction(async (tx) => {
      const res = await tx.webhookDelivery.update({
        where: { id: delivery.id },
        data: { status: WebhookStatus.PENDING, attemptCount: 0, nextRetryAt: null },
      });
      await tx.auditLog.create({
        data: {
          merchantId: delivery.merchantId,
          actorUserId: req.user.id,
          actionCode: "WEBHOOK_MANUAL_REPLAY",
          entityType: "WEBHOOK_DELIVERY",
          entityId: delivery.id,
          metadataJson: { eventId: delivery.eventId, previousStatus: delivery.status },
        },
      });
      return res;
    });

    await this.queueService.enqueueWebhook(updated.id);
    return { replayed: true, delivery: updated };
  }
}
