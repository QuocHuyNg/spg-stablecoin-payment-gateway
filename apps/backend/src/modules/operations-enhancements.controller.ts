import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import { Response } from "express";
import { Prisma } from "@prisma/client";
import Decimal from "decimal.js";
import * as crypto from "crypto";
import { ethers } from "ethers";
import { InvoiceStatus, signHmacSha256, SweepStatus, UserRole } from "@spg/shared";
import { PrismaService } from "../prisma/prisma.service";
import { JwtRolesGuard, Roles } from "../auth/auth.guard";
import { QueueService, getSharedRpcProvider } from "../queues/queue.service";

const ERC20_BAL_ABI = ["function balanceOf(address owner) view returns (uint256)"];

@Controller("api/v1")
export class OperationsEnhancementsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queueService: QueueService
  ) {}

  // Idea 4: Update Merchant Sweep Threshold (0 = immediate sweep)
  @Patch("merchant/config/sweep-threshold")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.MERCHANT_OWNER)
  async updateSweepThreshold(@Body() body: { sweepThreshold: string }, @Req() req: any) {
    let val: Decimal;
    try {
      val = new Decimal(body.sweepThreshold ?? "0");
    } catch {
      throw new BadRequestException("Invalid sweepThreshold");
    }
    if (!val.isFinite() || val.lt(0)) throw new BadRequestException("sweepThreshold must be >= 0");

    const updated = await this.prisma.merchantConfig.update({
      where: { merchantId: req.user.merchantId },
      data: { sweepThreshold: new Prisma.Decimal(val.toFixed(18)) },
    });

    await this.prisma.auditLog.create({
      data: {
        merchantId: req.user.merchantId,
        actorUserId: req.user.id,
        actionCode: "SWEEP_THRESHOLD_UPDATED",
        entityType: "MERCHANT_CONFIG",
        entityId: updated.id,
        metadataJson: { sweepThreshold: val.toString() },
      },
    });

    return { sweepThreshold: updated.sweepThreshold.toString() };
  }

  @Patch("merchant/config/webhook-url")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.MERCHANT_OWNER)
  async updateWebhookUrl(@Body() body: { webhookUrl: string }, @Req() req: any) {
    const url = String(body.webhookUrl || "").trim();
    if (!url || (!url.startsWith("http://") && !url.startsWith("https://"))) {
      throw new BadRequestException("Valid http:// or https:// webhookUrl is required");
    }

    const updated = await this.prisma.merchantConfig.update({
      where: { merchantId: req.user.merchantId },
      data: { webhookUrl: url },
    });

    await this.prisma.auditLog.create({
      data: {
        merchantId: req.user.merchantId,
        actorUserId: req.user.id,
        actionCode: "WEBHOOK_URL_UPDATED",
        entityType: "MERCHANT_CONFIG",
        entityId: updated.id,
        metadataJson: { webhookUrl: url },
      },
    });

    return { webhookUrl: updated.webhookUrl };
  }

  // Idea 4: Force immediate sweep for a pending sweep task below threshold
  @Post("merchant/sweeps/:sweepTaskId/force")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.MERCHANT_OWNER)
  async forceSweep(@Param("sweepTaskId") sweepTaskId: string, @Req() req: any) {
    const task = await this.prisma.sweepTask.findFirst({
      where: { id: sweepTaskId, merchantId: req.user.merchantId },
    });
    if (!task) throw new NotFoundException("Sweep task not found");
    if (task.status === SweepStatus.COMPLETED) {
      return { alreadyCompleted: true, task };
    }
    await this.queueService.enqueueSweep(task.id, true);
    return { queued: true, sweepTaskId: task.id };
  }

  // Idea 6: On-Chain vs Off-Chain Ledger Reconciliation Report (+ CSV Export)
  @Get("merchant/reports/reconciliation")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.MERCHANT_OWNER)
  async getLedgerReconciliation(
    @Query("format") format: string | undefined,
    @Req() req: any,
    @Res({ passthrough: true }) res: Response
  ) {
    const merchantId = req.user.merchantId;
    const [config, invoices, sweeps] = await Promise.all([
      this.prisma.merchantConfig.findUnique({ where: { merchantId } }),
      this.prisma.invoice.findMany({ where: { merchantId }, orderBy: { createdAt: "desc" } }),
      this.prisma.sweepTask.findMany({ where: { merchantId } }),
    ]);

    const tokenContract = process.env.TOKEN_CONTRACT_ADDRESS || "";
    const decimals = Number(process.env.TOKEN_DECIMALS || 6);
    const tokenSymbol = process.env.TOKEN_SYMBOL || "tUSDP";

    let treasuryOnchain = "0";
    let refundOnchain = "0";
    let rpcConnected = false;

    const provider = getSharedRpcProvider();
    if (provider && tokenContract && tokenContract !== "0x0000000000000000000000000000000000000000" && config) {
      try {
        const token = new ethers.Contract(tokenContract, ERC20_BAL_ABI, provider);
        const [tBal, rBal] = await Promise.all([
          token.balanceOf(config.treasuryWalletAddress),
          token.balanceOf(config.refundWalletAddress),
        ]);
        treasuryOnchain = ethers.formatUnits(tBal, decimals);
        refundOnchain = ethers.formatUnits(rBal, decimals);
        rpcConnected = true;
      } catch {
        rpcConnected = false;
      }
    }

    let dbSalesRevenue = new Decimal(0);
    let dbOverpaidLiability = new Decimal(0);
    let dbSweptCompleted = new Decimal(0);
    let dbPendingSweep = new Decimal(0);

    for (const inv of invoices) {
      if (inv.status === InvoiceStatus.PAID) {
        dbSalesRevenue = dbSalesRevenue.plus(inv.amountExpected.toString());
        dbOverpaidLiability = dbOverpaidLiability.plus(inv.amountOverpaidLiability.toString());
      }
    }
    for (const sw of sweeps) {
      if (sw.status === SweepStatus.COMPLETED) {
        dbSweptCompleted = dbSweptCompleted.plus(sw.amountToSweep.toString());
      } else {
        dbPendingSweep = dbPendingSweep.plus(sw.amountToSweep.toString());
      }
    }

    const report = {
      generatedAt: new Date().toISOString(),
      tokenSymbol,
      rpcConnected,
      treasuryWalletAddress: config?.treasuryWalletAddress || "",
      refundWalletAddress: config?.refundWalletAddress || "",
      offchainLedger: {
        salesRevenue: dbSalesRevenue.toString(),
        overpaidLiability: dbOverpaidLiability.toString(),
        sweptCompleted: dbSweptCompleted.toString(),
        pendingSweep: dbPendingSweep.toString(),
      },
      onchainBalances: {
        treasuryWalletBalance: treasuryOnchain,
        refundWalletBalance: refundOnchain,
      },
      treasuryDelta: new Decimal(treasuryOnchain).minus(dbSweptCompleted).toString(),
    };

    if (format === "csv") {
      const rows = [
        ["Metric", "Value", "Unit"],
        ["Generated At", report.generatedAt, "UTC"],
        ["Treasury Wallet", report.treasuryWalletAddress, "Sepolia"],
        ["Refund Wallet", report.refundWalletAddress, "Sepolia"],
        ["Off-chain Sales Revenue", report.offchainLedger.salesRevenue, tokenSymbol],
        ["Off-chain Overpaid Liability", report.offchainLedger.overpaidLiability, tokenSymbol],
        ["Off-chain Swept Completed", report.offchainLedger.sweptCompleted, tokenSymbol],
        ["Off-chain Pending Sweep", report.offchainLedger.pendingSweep, tokenSymbol],
        ["On-chain Treasury Balance", report.onchainBalances.treasuryWalletBalance, tokenSymbol],
        ["On-chain Refund Wallet Balance", report.onchainBalances.refundWalletBalance, tokenSymbol],
        ["Treasury On-chain vs Swept Delta", report.treasuryDelta, tokenSymbol],
      ];
      const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="spg-reconciliation-${Date.now()}.csv"`);
      return csv;
    }

    return report;
  }

  // Idea 7: Rotate API Secret or Webhook Secret (1-time display)
  @Post("merchant/config/rotate-secrets")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.MERCHANT_OWNER)
  async rotateSecrets(
    @Body() body: { target: "API_SECRET" | "WEBHOOK_SECRET" },
    @Req() req: any
  ) {
    if (!["API_SECRET", "WEBHOOK_SECRET"].includes(body.target)) {
      throw new BadRequestException("target must be API_SECRET or WEBHOOK_SECRET");
    }

    const newSecret =
      body.target === "API_SECRET"
        ? `sec_${crypto.randomBytes(16).toString("hex")}`
        : `whsec_${crypto.randomBytes(16).toString("hex")}`;

    const updated = await this.prisma.merchantConfig.update({
      where: { merchantId: req.user.merchantId },
      data: body.target === "API_SECRET" ? { apiSecret: newSecret } : { webhookSecret: newSecret },
    });

    await this.prisma.auditLog.create({
      data: {
        merchantId: req.user.merchantId,
        actorUserId: req.user.id,
        actionCode: `${body.target}_ROTATED`,
        entityType: "MERCHANT_CONFIG",
        entityId: updated.id,
        metadataJson: { target: body.target, rotatedAt: new Date().toISOString() },
      },
    });

    return {
      target: body.target,
      apiKeyId: updated.apiKeyId,
      newSecretOneTime: newSecret,
      notice: "Lưu lại secret ngay bây giờ; hệ thống sẽ không hiển thị lại nguyên văn.",
    };
  }

  // Idea 8: Webhook Sandbox Tester (sends real signed test event to merchant's webhookUrl)
  @Post("merchant/webhooks/test")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.MERCHANT_OWNER)
  async testWebhook(@Req() req: any) {
    const config = await this.prisma.merchantConfig.findUnique({
      where: { merchantId: req.user.merchantId },
      include: { merchant: true },
    });
    if (!config) throw new NotFoundException("Merchant config not found");

    const eventId = `evt_sandbox_${Date.now()}`;
    const payloadObj = {
      eventId,
      eventType: "webhook.test",
      merchantCode: config.merchant.merchantCode,
      merchantOrderCode: `${config.merchant.merchantCode}-TEST-001`,
      invoiceCode: "INV-SANDBOX-TEST",
      message: "SPG Webhook Sandbox Verification Event",
      sentAt: new Date().toISOString(),
    };
    const payloadStr = JSON.stringify(payloadObj);
    const ts = Math.floor(Date.now() / 1000).toString();
    const signature = signHmacSha256(config.webhookSecret, payloadStr, ts);

    const started = Date.now();
    try {
      const resp = await fetch(config.webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-spg-timestamp": ts,
          "x-spg-signature": signature,
          "x-spg-event-id": eventId,
        },
        body: payloadStr,
        signal: AbortSignal.timeout(8000),
      });
      const latencyMs = Date.now() - started;
      const responseBody = await resp.text();
      return {
        ok: resp.ok,
        webhookUrl: config.webhookUrl,
        httpStatus: resp.status,
        latencyMs,
        eventId,
        signaturePreview: `${signature.slice(0, 16)}...`,
        responseBody: responseBody.slice(0, 500),
      };
    } catch (err: any) {
      return {
        ok: false,
        webhookUrl: config.webhookUrl,
        httpStatus: 0,
        latencyMs: Date.now() - started,
        eventId,
        error: err.message,
      };
    }
  }

  // Idea 10: Merchant Audit Logs with filter
  @Get("merchant/audit-logs")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.MERCHANT_OWNER)
  async getMerchantAuditLogs(
    @Query("actionCode") actionCode: string | undefined,
    @Query("entityId") entityId: string | undefined,
    @Req() req: any
  ) {
    return this.prisma.auditLog.findMany({
      where: {
        merchantId: req.user.merchantId,
        ...(actionCode ? { actionCode: { contains: actionCode, mode: "insensitive" } } : {}),
        ...(entityId ? { entityId: { contains: entityId, mode: "insensitive" } } : {}),
      },
      include: { actor: { select: { email: true, role: true } } },
      orderBy: { createdAt: "desc" },
      take: 60,
    });
  }

  // Idea 10: Admin Global Audit Logs
  @Get("admin/audit-logs")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.GATEWAY_ADMIN)
  async getAdminAuditLogs(
    @Query("actionCode") actionCode: string | undefined,
    @Query("entityId") entityId: string | undefined
  ) {
    return this.prisma.auditLog.findMany({
      where: {
        ...(actionCode ? { actionCode: { contains: actionCode, mode: "insensitive" } } : {}),
        ...(entityId ? { entityId: { contains: entityId, mode: "insensitive" } } : {}),
      },
      include: {
        actor: { select: { email: true, role: true } },
        merchant: { select: { merchantCode: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 80,
    });
  }
}

