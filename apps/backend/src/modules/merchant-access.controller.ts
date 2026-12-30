import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import * as crypto from "crypto";
import { ethers } from "ethers";
import { RefundStatus, SweepStatus, UserRole } from "@spg/shared";
import { PrismaService } from "../prisma/prisma.service";
import { JwtRolesGuard, Roles } from "../auth/auth.guard";
import { AuthService } from "../auth/auth.service";
import { HdWalletService } from "./hd-wallet.service";
import { QueueService, getSharedRpcProvider } from "../queues/queue.service";

@Controller("api/v1")
export class MerchantAccessController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
    private readonly hdWalletService: HdWalletService,
    private readonly queueService: QueueService
  ) {}

  // API-01: Gateway Admin creates Merchant + Fixed Treasury Wallet + Refund Wallet + Owner User
  @Post("admin/merchants")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.GATEWAY_ADMIN)
  async createMerchant(
    @Body()
    body: {
      merchantCode: string;
      name: string;
      treasuryWalletAddress: string;
      webhookUrl: string;
      ownerEmail: string;
      ownerPassword: string;
    },
    @Req() req: any
  ) {
    if (
      !body.merchantCode ||
      !body.name ||
      !body.ownerEmail ||
      !body.ownerPassword ||
      !body.webhookUrl ||
      !body.treasuryWalletAddress
    ) {
      throw new BadRequestException("Missing required merchant fields");
    }
    if (!ethers.isAddress(body.treasuryWalletAddress)) {
      throw new BadRequestException("Invalid treasuryWalletAddress");
    }
    const existing = await this.prisma.merchant.findUnique({
      where: { merchantCode: body.merchantCode },
    });
    if (existing) {
      throw new ConflictException("Merchant code already exists");
    }
    const existingEmail = await this.prisma.user.findUnique({
      where: { email: body.ownerEmail },
    });
    if (existingEmail) {
      throw new ConflictException("Owner email already exists");
    }

    // Allocate next refund wallet index within reserved range 10..99 (never collides with Gas Station 0 or Invoices >= 100)
    const maxRefund = await this.prisma.merchantConfig.aggregate({
      _max: { refundDerivationIndex: true },
    });
    const refundIdx = Math.max(10, (maxRefund._max.refundDerivationIndex ?? 9) + 1);
    if (refundIdx >= 100) {
      throw new ConflictException("Reserved refund wallet derivation range (10..99) exhausted");
    }
    const refundAddr = await this.hdWalletService.derivePublicAddressAtIndex(refundIdx);

    const apiKeyId = `ak_live_${body.merchantCode.toLowerCase()}_${crypto.randomBytes(4).toString("hex")}`;
    const apiSecret = `sec_${crypto.randomBytes(16).toString("hex")}`;
    const webhookSecret = `whsec_${crypto.randomBytes(16).toString("hex")}`;

    const created = await this.prisma.$transaction(async (tx) => {
      const merchant = await tx.merchant.create({
        data: { merchantCode: body.merchantCode, name: body.name, status: "ACTIVE" },
      });
      const config = await tx.merchantConfig.create({
        data: {
          merchantId: merchant.id,
          treasuryWalletAddress: ethers.getAddress(body.treasuryWalletAddress),
          refundWalletAddress: refundAddr,
          refundDerivationIndex: refundIdx,
          apiKeyId,
          apiSecret,
          webhookUrl: body.webhookUrl,
          webhookSecret,
        },
      });
      await tx.hdWalletAddress.create({
        data: {
          merchantId: merchant.id,
          walletRole: "REFUND",
          derivationPath: `m/44'/60'/0'/0/${refundIdx}`,
          derivationIndex: refundIdx,
          address: refundAddr,
        },
      });
      const owner = await tx.user.create({
        data: {
          merchantId: merchant.id,
          email: body.ownerEmail,
          passwordHash: this.authService.hashPassword(body.ownerPassword),
          role: UserRole.MERCHANT_OWNER,
          status: "ACTIVE",
        },
      });
      await tx.auditLog.create({
        data: {
          merchantId: merchant.id,
          actorUserId: req.user.id,
          actionCode: "MERCHANT_CREATED",
          entityType: "MERCHANT",
          entityId: merchant.id,
          metadataJson: { merchantCode: merchant.merchantCode, treasury: config.treasuryWalletAddress },
        },
      });
      return { merchant, config, owner: { id: owner.id, email: owner.email, role: owner.role } };
    });

    return created;
  }

  @Get("admin/merchants")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.GATEWAY_ADMIN)
  async listMerchants() {
    // Strip apiSecret and webhookSecret so secrets are only displayed once upon creation/rotation
    return this.prisma.merchant.findMany({
      include: {
        config: {
          select: {
            id: true,
            merchantId: true,
            treasuryWalletAddress: true,
            refundWalletAddress: true,
            refundDerivationIndex: true,
            apiKeyId: true,
            webhookUrl: true,
            sweepThreshold: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });
  }

  @Patch("admin/merchants/:merchantId/status")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.GATEWAY_ADMIN)
  async updateMerchantStatus(
    @Param("merchantId") merchantId: string,
    @Body() body: { status: "ACTIVE" | "SUSPENDED" },
    @Req() req: any
  ) {
    if (!["ACTIVE", "SUSPENDED"].includes(body.status)) {
      throw new BadRequestException("status must be ACTIVE or SUSPENDED");
    }
    const merchant = await this.prisma.merchant.findUnique({ where: { id: merchantId } });
    if (!merchant) throw new NotFoundException("Merchant not found");

    const updated = await this.prisma.merchant.update({
      where: { id: merchantId },
      data: { status: body.status },
    });

    await this.prisma.auditLog.create({
      data: {
        merchantId,
        actorUserId: req.user.id,
        actionCode: "MERCHANT_STATUS_UPDATED",
        entityType: "MERCHANT",
        entityId: merchantId,
        metadataJson: { status: body.status },
      },
    });

    return updated;
  }

  @Patch("admin/merchants/:merchantId/webhook-url")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.GATEWAY_ADMIN)
  async adminUpdateMerchantWebhookUrl(
    @Param("merchantId") merchantId: string,
    @Body() body: { webhookUrl: string },
    @Req() req: any
  ) {
    const url = String(body.webhookUrl || "").trim();
    if (!url || (!url.startsWith("http://") && !url.startsWith("https://"))) {
      throw new BadRequestException("Valid http:// or https:// webhookUrl is required");
    }
    const config = await this.prisma.merchantConfig.findUnique({ where: { merchantId } });
    if (!config) throw new NotFoundException("Merchant config not found");

    const updated = await this.prisma.merchantConfig.update({
      where: { merchantId },
      data: { webhookUrl: url },
    });

    await this.prisma.auditLog.create({
      data: {
        merchantId,
        actorUserId: req.user.id,
        actionCode: "WEBHOOK_URL_UPDATED",
        entityType: "MERCHANT_CONFIG",
        entityId: config.id,
        metadataJson: { webhookUrl: url },
      },
    });

    return { webhookUrl: updated.webhookUrl };
  }

  @Get("admin/operations")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.GATEWAY_ADMIN)
  async getAdminOperations() {
    const [checkpoint, gasWallet, sweepTasks, refundTasks, webhookTasks, totalWh, succeededWh] =
      await Promise.all([
        this.prisma.blockchainCheckpoint.findFirst(),
        this.prisma.hdWalletAddress.findFirst({ where: { walletRole: "GAS_STATION" } }),
        this.prisma.sweepTask.findMany({
          include: { merchant: true, invoice: true },
          orderBy: { updatedAt: "desc" },
          take: 30,
        }),
        this.prisma.refundRequest.findMany({
          include: { merchant: true, invoice: true },
          orderBy: { updatedAt: "desc" },
          take: 30,
        }),
        this.prisma.webhookDelivery.findMany({
          include: { merchant: true, invoice: true },
          orderBy: { createdAt: "desc" },
          take: 30,
        }),
        this.prisma.webhookDelivery.count(),
        this.prisma.webhookDelivery.count({ where: { status: "SUCCEEDED" } }),
      ]);

    // Live Gas Station ETH balance & Watcher Block Lag observability using cached JsonRpcProvider
    let gasStationBalanceEth: string | null = null;
    let gasStationLowAlert = false;
    let latestChainBlock: string | null = null;
    let watcherBlockLag: number | null = null;

    const provider = getSharedRpcProvider();
    if (provider) {
      try {
        const [headNum, gasBalWei] = await Promise.all([
          provider.getBlockNumber(),
          gasWallet ? provider.getBalance(gasWallet.address) : Promise.resolve(0n),
        ]);
        latestChainBlock = headNum.toString();
        gasStationBalanceEth = ethers.formatEther(gasBalWei);
        gasStationLowAlert = Number(gasStationBalanceEth) < 0.05;
        if (checkpoint) {
          watcherBlockLag = Math.max(0, headNum - Number(checkpoint.lastScannedBlock));
        }
      } catch {
        // RPC unreachable - keep null so UI flags disconnected
      }
    }

    const webhookSuccessRate = totalWh > 0 ? Math.round((succeededWh / totalWh) * 100) : 100;

    return {
      checkpoint: checkpoint
        ? { ...checkpoint, lastScannedBlock: checkpoint.lastScannedBlock.toString() }
        : null,
      observability: {
        latestChainBlock,
        watcherBlockLag,
        gasStationBalanceEth,
        gasStationLowAlert,
        webhookSuccessRate,
        totalWebhooks: totalWh,
      },
      gasStation: gasWallet
        ? { address: gasWallet.address, lastReservedNonce: gasWallet.lastReservedNonce.toString() }
        : null,
      sweepTasks,
      refundTasks,
      webhookTasks,
    };
  }

  // Gateway Admin fast-syncs a lagging watcher checkpoint close to current Sepolia head
  @Post("admin/watcher/resync")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.GATEWAY_ADMIN)
  async resyncWatcherCheckpoint(@Req() req: any) {
    const provider = getSharedRpcProvider();
    if (!provider) {
      throw new BadRequestException("Sepolia RPC provider is not configured");
    }
    const chainId = process.env.CHAIN_ID || "11155111";
    const headNum = BigInt(await provider.getBlockNumber());
    const targetBlock = headNum > 120n ? headNum - 120n : 0n;
    const blk = await provider.getBlock(Number(targetBlock));

    const existing = await this.prisma.blockchainCheckpoint.findUnique({ where: { chainId } });
    const previousBlock = existing?.lastScannedBlock?.toString() || "0";

    const updated = existing
      ? await this.prisma.blockchainCheckpoint.update({
          where: { chainId },
          data: { lastScannedBlock: targetBlock, lastBlockHash: blk?.hash || ethers.ZeroHash },
        })
      : await this.prisma.blockchainCheckpoint.create({
          data: { chainId, lastScannedBlock: targetBlock, lastBlockHash: blk?.hash || ethers.ZeroHash },
        });

    await this.prisma.auditLog.create({
      data: {
        actorUserId: req.user.id,
        actionCode: "ADMIN_WATCHER_RESYNCED",
        entityType: "BLOCKCHAIN_CHECKPOINT",
        entityId: updated.id,
        metadataJson: {
          previousBlock,
          newBlock: targetBlock.toString(),
          headBlock: headNum.toString(),
        },
      },
    });

    return {
      previousBlock,
      lastScannedBlock: updated.lastScannedBlock.toString(),
      headBlock: headNum.toString(),
    };
  }

  // UC-08 Step 3: Gateway Admin manually re-triggers a stuck/failed sweep or refund task
  @Post("admin/tasks/:type/:taskId/retry")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.GATEWAY_ADMIN)
  async retryAdminTask(
    @Param("type") type: "sweep" | "refund",
    @Param("taskId") taskId: string,
    @Req() req: any
  ) {
    if (type === "sweep") {
      const task = await this.prisma.sweepTask.findUnique({ where: { id: taskId } });
      if (!task) throw new NotFoundException("Sweep task not found");
      if (task.status === SweepStatus.COMPLETED) return { alreadyCompleted: true, task };
      await this.prisma.sweepTask.update({
        where: { id: task.id },
        data: { status: SweepStatus.PENDING },
      });
      await this.queueService.enqueueSweep(task.id, true);
      await this.prisma.auditLog.create({
        data: {
          merchantId: task.merchantId,
          actorUserId: req.user.id,
          actionCode: "ADMIN_SWEEP_RETRY_TRIGGERED",
          entityType: "SWEEP_TASK",
          entityId: task.id,
          metadataJson: { previousStatus: task.status },
        },
      });
      return { queued: true, type: "sweep", taskId: task.id };
    }

    if (type === "refund") {
      const rf = await this.prisma.refundRequest.findUnique({ where: { id: taskId } });
      if (!rf) throw new NotFoundException("Refund request not found");
      if (
        ![RefundStatus.AWAITING_GAS, RefundStatus.AWAITING_FUNDS, RefundStatus.TX_SENT].includes(
          rf.status as RefundStatus
        )
      ) {
        throw new BadRequestException(`Refund in status ${rf.status} cannot be retried by admin`);
      }
      await this.queueService.enqueueRefund(rf.id);
      await this.prisma.auditLog.create({
        data: {
          merchantId: rf.merchantId,
          actorUserId: req.user.id,
          actionCode: "ADMIN_REFUND_RETRY_TRIGGERED",
          entityType: "REFUND_REQUEST",
          entityId: rf.id,
          metadataJson: { status: rf.status },
        },
      });
      return { queued: true, type: "refund", taskId: rf.id };
    }

    throw new BadRequestException("type must be sweep or refund");
  }

  // API-02: Merchant Owner creates or locks staff accounts within their own shop
  @Get("merchant/staff")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.MERCHANT_OWNER)
  async listStaff(@Req() req: any) {
    return this.prisma.user.findMany({
      where: { merchantId: req.user.merchantId, role: UserRole.MERCHANT_STAFF },
      select: { id: true, email: true, role: true, status: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });
  }

  @Post("merchant/staff")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.MERCHANT_OWNER)
  async createStaff(@Body() body: { email: string; password: string }, @Req() req: any) {
    if (!body?.email || !body.email.includes("@") || !body?.password || body.password.length < 6) {
      throw new BadRequestException("Valid email and password (min 6 chars) are required");
    }
    const exists = await this.prisma.user.findUnique({ where: { email: body.email.trim() } });
    if (exists) {
      throw new ConflictException("Email already exists");
    }
    const staff = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          merchantId: req.user.merchantId,
          email: body.email.trim(),
          passwordHash: this.authService.hashPassword(body.password),
          role: UserRole.MERCHANT_STAFF,
          status: "ACTIVE",
        },
        select: { id: true, email: true, role: true, status: true, createdAt: true },
      });
      await tx.auditLog.create({
        data: {
          merchantId: req.user.merchantId,
          actorUserId: req.user.id,
          actionCode: "STAFF_CREATED",
          entityType: "USER",
          entityId: created.id,
          metadataJson: { email: created.email },
        },
      });
      return created;
    });
    return staff;
  }

  @Patch("merchant/staff/:staffId/status")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.MERCHANT_OWNER)
  async toggleStaffStatus(
    @Param("staffId") staffId: string,
    @Body() body: { status: "ACTIVE" | "LOCKED" },
    @Req() req: any
  ) {
    if (!["ACTIVE", "LOCKED"].includes(body?.status)) {
      throw new BadRequestException("status must be ACTIVE or LOCKED");
    }
    const staff = await this.prisma.user.findFirst({
      where: { id: staffId, merchantId: req.user.merchantId, role: UserRole.MERCHANT_STAFF },
    });
    if (!staff) {
      throw new BadRequestException("Staff not found in this shop");
    }
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: staff.id },
        data: { status: body.status },
        select: { id: true, email: true, role: true, status: true },
      });
      await tx.auditLog.create({
        data: {
          merchantId: req.user.merchantId,
          actorUserId: req.user.id,
          actionCode: body.status === "LOCKED" ? "STAFF_LOCKED" : "STAFF_UNLOCKED",
          entityType: "USER",
          entityId: staff.id,
          metadataJson: { email: staff.email, status: body.status },
        },
      });
      return updated;
    });
  }
}
