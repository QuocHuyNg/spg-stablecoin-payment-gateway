import { describe, it, expect, vi } from "vitest";
import * as crypto from "crypto";
import { firstValueFrom, of, Subject } from "rxjs";
import { ConflictException, ForbiddenException } from "@nestjs/common";
import {
  InvoiceStatus,
  OrderStatus,
  RefundReasonType,
  RefundSourceWallet,
  RefundStatus,
  SweepStatus,
  TransferStatus,
  UserRole,
  WebhookStatus,
} from "@spg/shared";
import { AuthService } from "../auth/auth.service";
import { IdempotencyInterceptor } from "../common/idempotency.interceptor";
import { PaymentInvoiceService } from "../modules/payment-invoice.service";
import { ReconciliationRefundService } from "../modules/reconciliation-refund.service";
import { ReportingAuditController } from "../modules/reporting-audit.controller";
import { MerchantAccessController } from "../modules/merchant-access.controller";

describe("SPG Security, Concurrency & Business Logic Regression Suite", () => {
  describe("AuthService (Salted scrypt + legacy SHA-256 compatibility)", () => {
    it("hashes passwords with unique per-password salts and verifies both scrypt and legacy SHA-256", () => {
      const auth = new AuthService({} as any);
      const h1 = auth.hashPassword("Owner@123");
      const h2 = auth.hashPassword("Owner@123");

      expect(h1.startsWith("scrypt$")).toBe(true);
      expect(h1).not.toBe(h2);
      expect(auth.verifyPassword("Owner@123", h1)).toBe(true);
      expect(auth.verifyPassword("WrongPass", h1)).toBe(false);

      const legacySha256 = crypto.createHash("sha256").update("Admin@123").digest("hex");
      expect(auth.verifyPassword("Admin@123", legacySha256)).toBe(true);
      expect(auth.verifyPassword("WrongPass", legacySha256)).toBe(false);
    });
  });

  describe("IdempotencyInterceptor (Multi-tenant isolation & in-flight lock)", () => {
    it("isolates cache keys per merchant so Shop B cannot read Shop A cached responses (BR-01, NFR-08)", async () => {
      const store = new Map<string, any>();
      const prismaMock: any = {
        idempotencyRecord: {
          findUnique: vi.fn(({ where }) => Promise.resolve(store.get(where.key) || null)),
          upsert: vi.fn(({ where, create }) => {
            store.set(where.key, create);
            return Promise.resolve(create);
          }),
        },
      };
      const interceptor = new IdempotencyInterceptor(prismaMock);

      const makeCtx = (merchantId: string) => {
        const resHeaders: Record<string, string> = {};
        const req = {
          method: "POST",
          path: "/api/v1/merchant/staff",
          headers: { "idempotency-key": "same-key-1234" },
          user: { id: `user-${merchantId}`, merchantId },
        };
        const res = {
          statusCode: 201,
          setHeader: (k: string, v: string) => {
            resHeaders[k] = v;
          },
          status: vi.fn(),
        };
        return {
          ctx: {
            switchToHttp: () => ({ getRequest: () => req, getResponse: () => res }),
          } as any,
          resHeaders,
        };
      };

      const a = makeCtx("shop-a");
      const obsA = await interceptor.intercept(a.ctx, { handle: () => of({ shop: "A-secret" }) });
      expect(await firstValueFrom(obsA)).toEqual({ shop: "A-secret" });

      // Shop B uses the EXACT SAME Idempotency-Key -> must NOT receive Shop A's cached response!
      const b = makeCtx("shop-b");
      const obsB = await interceptor.intercept(b.ctx, { handle: () => of({ shop: "B-secret" }) });
      expect(await firstValueFrom(obsB)).toEqual({ shop: "B-secret" });
      expect(b.resHeaders["X-Idempotency-Replayed"]).toBeUndefined();

      // Shop A replays -> receives cached response with X-Idempotency-Replayed header
      const aReplay = makeCtx("shop-a");
      const obsAReplay = await interceptor.intercept(aReplay.ctx, {
        handle: () => of({ shop: "should-not-run" }),
      });
      expect(await firstValueFrom(obsAReplay)).toEqual({ shop: "A-secret" });
      expect(aReplay.resHeaders["X-Idempotency-Replayed"]).toBe("true");
    });

    it("rejects concurrent in-flight requests with the same Idempotency-Key (NFR-03)", async () => {
      const prismaMock: any = {
        idempotencyRecord: {
          findUnique: vi.fn().mockResolvedValue(null),
          upsert: vi.fn().mockResolvedValue({}),
        },
      };
      const interceptor = new IdempotencyInterceptor(prismaMock);
      const req = {
        method: "POST",
        path: "/api/v1/merchant/refunds/rf-1/approve",
        headers: { "idempotency-key": "concurrent-9999" },
        user: { id: "u1", merchantId: "shop-a" },
      };
      const ctx = {
        switchToHttp: () => ({
          getRequest: () => req,
          getResponse: () => ({ statusCode: 200, setHeader: vi.fn(), status: vi.fn() }),
        }),
      } as any;

      const pending$ = new Subject<any>();
      const obs1 = await interceptor.intercept(ctx, { handle: () => pending$ });
      const sub = obs1.subscribe();

      await expect(interceptor.intercept(ctx, { handle: () => of({ ok: true }) })).rejects.toThrow(
        ConflictException
      );

      pending$.next({ ok: true });
      pending$.complete();
      sub.unsubscribe();
    });
  });

  describe("PaymentInvoiceService (Anti-double-pay, Cancelled & Post-PAID transfers)", () => {
    it("computes amountRemainingToDetect = 0 while confirming so Checkout locks Pay button", async () => {
      const prismaMock: any = {
        invoice: {
          findUnique: vi.fn().mockResolvedValue({
            id: "inv-1",
            invoiceCode: "INV-001",
            amountExpected: "20",
            amountReceivedTotal: "20",
            amountConfirmedOntime: "0",
            amountOverpaidLiability: "0",
            transfers: [],
            refundRequests: [],
            sweepTask: null,
          }),
        },
      };
      const svc = new PaymentInvoiceService(prismaMock, {} as any, {} as any);
      const view = await svc.getCheckoutInvoice("INV-001");
      expect(view.amountRemaining).toBe("20");
      expect(view.amountRemainingToDetect).toBe("0");
    });

    it("does NOT mark a CANCELLED invoice as PAID when funds arrive; auto-creates refund instead (BR-12, BR-20)", async () => {
      const createdRefunds: any[] = [];
      const updatedInvoices: any[] = [];
      const txMock: any = {
        $executeRaw: vi.fn().mockResolvedValue(1),
        invoice: {
          findUnique: vi.fn().mockResolvedValue({
            id: "inv-c",
            merchantId: "m-1",
            orderId: "ord-1",
            invoiceCode: "INV-C",
            depositAddress: "0xabc",
            amountExpected: "10",
            status: InvoiceStatus.CANCELLED,
            expiresAt: new Date(Date.now() + 600_000),
            lateAccepted: false,
            sweepHoldFlag: false,
            order: { id: "ord-1", status: OrderStatus.CANCELLED, merchantOrderCode: "SHOP-A-001" },
            merchant: { merchantCode: "SHOP-A", config: null },
            sweepTask: null,
          }),
          update: vi.fn((arg) => {
            updatedInvoices.push(arg.data);
            return Promise.resolve(arg.data);
          }),
        },
        onchainTransfer: {
          findUnique: vi.fn().mockResolvedValue(null),
          create: vi.fn().mockResolvedValue({ id: "tr-1" }),
          findMany: vi.fn().mockResolvedValue([
            { amount: "10", status: TransferStatus.CONFIRMED, isLateTransfer: false },
          ]),
        },
        refundRequest: {
          findMany: vi.fn().mockResolvedValue([]),
          create: vi.fn((arg) => {
            createdRefunds.push(arg.data);
            return Promise.resolve(arg.data);
          }),
        },
      };
      const prismaMock: any = {
        invoice: { findFirst: vi.fn().mockResolvedValue({ id: "inv-c", orderId: "ord-1" }) },
        $transaction: vi.fn((fn: any) => fn(txMock)),
      };
      const queueMock: any = { enqueueWebhook: vi.fn(), enqueueSweep: vi.fn() };
      const svc = new PaymentInvoiceService(prismaMock, {} as any, queueMock);

      await svc.ingestAndEvaluateTransfer({
        chainId: "11155111",
        tokenContract: "0x36236d0Fd0466386BfeCD7E6093aed16985F9c4f",
        txHash: "0xtx1",
        logIndex: 0,
        fromAddress: "0xfrom",
        toAddress: "0xabc",
        amountDecimal: "10",
        blockNumber: 100n,
        blockHash: "0xblk",
        blockTimestamp: new Date(),
        currentHeadBlock: 150n,
      });

      expect(updatedInvoices[0].status).toBeUndefined(); // Never set to PAID
      expect(createdRefunds).toHaveLength(1);
      expect(createdRefunds[0].reasonType).toBe(RefundReasonType.ORDER_CANCELLED);
      expect(createdRefunds[0].sourceWalletType).toBe(RefundSourceWallet.INVOICE_WALLET);
      expect(queueMock.enqueueSweep).not.toHaveBeenCalled();
    });

    it("creates OVERPAYMENT refund when an extra transfer arrives AFTER invoice is already PAID", async () => {
      const createdRefunds: any[] = [];
      const txMock: any = {
        $executeRaw: vi.fn().mockResolvedValue(1),
        invoice: {
          findUnique: vi.fn().mockResolvedValue({
            id: "inv-p",
            merchantId: "m-1",
            orderId: "ord-1",
            invoiceCode: "INV-P",
            depositAddress: "0xabc",
            amountExpected: "20",
            status: InvoiceStatus.PAID,
            expiresAt: new Date(Date.now() + 600_000),
            lateAccepted: false,
            sweepHoldFlag: false,
            order: { id: "ord-1", status: OrderStatus.AWAITING_FULFILLMENT, merchantOrderCode: "SHOP-A-002" },
            merchant: { merchantCode: "SHOP-A", config: null },
            sweepTask: { status: SweepStatus.COMPLETED },
          }),
          update: vi.fn().mockResolvedValue({}),
        },
        onchainTransfer: {
          findUnique: vi.fn().mockResolvedValue(null),
          create: vi.fn().mockResolvedValue({ id: "tr-2" }),
          findMany: vi.fn().mockResolvedValue([
            { amount: "20", status: TransferStatus.CONFIRMED, isLateTransfer: false },
            { amount: "5", status: TransferStatus.CONFIRMED, isLateTransfer: false },
          ]),
        },
        refundRequest: {
          findMany: vi.fn().mockResolvedValue([]),
          create: vi.fn((arg) => {
            createdRefunds.push(arg.data);
            return Promise.resolve(arg.data);
          }),
        },
      };
      const prismaMock: any = {
        invoice: { findFirst: vi.fn().mockResolvedValue({ id: "inv-p", orderId: "ord-1" }) },
        $transaction: vi.fn((fn: any) => fn(txMock)),
      };
      const svc = new PaymentInvoiceService(prismaMock, {} as any, {
        enqueueWebhook: vi.fn(),
        enqueueSweep: vi.fn(),
      } as any);

      await svc.ingestAndEvaluateTransfer({
        chainId: "11155111",
        tokenContract: "0x36236d0Fd0466386BfeCD7E6093aed16985F9c4f",
        txHash: "0xtx2",
        logIndex: 0,
        fromAddress: "0xfrom",
        toAddress: "0xabc",
        amountDecimal: "5",
        blockNumber: 200n,
        blockHash: "0xblk2",
        blockTimestamp: new Date(),
        currentHeadBlock: 250n,
      });

      expect(createdRefunds).toHaveLength(1);
      expect(createdRefunds[0].reasonType).toBe(RefundReasonType.OVERPAYMENT);
      expect(createdRefunds[0].amountRefund.toString()).toBe("5");
    });
  });

  describe("ReconciliationRefundService (Approve/Reject, 40-conf wait, State Machine)", () => {
    it("blocks submitRecipientAddress if returnToken orderId mismatches (BR-16 / RBAC)", async () => {
      const prismaMock: any = {
        refundRequest: {
          findUnique: vi.fn().mockResolvedValue({
            id: "rf-1",
            orderId: "order-A",
            addressLocked: false,
            status: RefundStatus.AWAITING_ADDRESS,
            order: { customerUserId: "cust-1" },
          }),
        },
      };
      const svc = new ReconciliationRefundService(prismaMock, {} as any);
      await expect(
        svc.submitRecipientAddress(
          "REF-1",
          "cust-1",
          "0x4a5842dFA0540A93D24ef594918a1b1a190EA41F",
          "order-B"
        )
      ).rejects.toThrow(ForbiddenException);
    });

    it("holds INVOICE_WALLET refund in AWAITING_FUNDS when transfers are still CONFIRMING (< 40 confs, BR-20)", async () => {
      const updatedData: any[] = [];
      const txMock: any = {
        $executeRaw: vi.fn().mockResolvedValue(1),
        refundRequest: {
          findFirst: vi.fn().mockResolvedValue({
            id: "rf-1",
            merchantId: "m-1",
            status: RefundStatus.PENDING_APPROVAL,
            recipientAddress: "0x4a5842dFA0540A93D24ef594918a1b1a190EA41F",
            invoice: {
              sweepTask: null,
              transfers: [{ status: TransferStatus.CONFIRMING }],
            },
          }),
          update: vi.fn((arg) => {
            updatedData.push(arg.data);
            return Promise.resolve({ id: "rf-1", ...arg.data });
          }),
        },
        auditLog: { create: vi.fn().mockResolvedValue({}) },
      };
      const prismaMock: any = { $transaction: vi.fn((fn: any) => fn(txMock)) };
      const queueMock: any = { enqueueRefund: vi.fn() };
      const svc = new ReconciliationRefundService(prismaMock, queueMock);

      const res = await svc.approveRefund("m-1", "rf-1", "owner-1");
      expect(res.refund.status).toBe(RefundStatus.AWAITING_FUNDS);
      expect(res.refund.addressLocked).toBe(true);
      expect(queueMock.enqueueRefund).not.toHaveBeenCalled();
    });

    it("rejects approving a REJECTED refund request", async () => {
      const txMock: any = {
        $executeRaw: vi.fn().mockResolvedValue(1),
        refundRequest: {
          findFirst: vi.fn().mockResolvedValue({
            id: "rf-rej",
            merchantId: "m-1",
            status: RefundStatus.REJECTED,
            recipientAddress: "0x4a5842dFA0540A93D24ef594918a1b1a190EA41F",
            invoice: { sweepTask: null, transfers: [] },
          }),
        },
      };
      const prismaMock: any = { $transaction: vi.fn((fn: any) => fn(txMock)) };
      const svc = new ReconciliationRefundService(prismaMock, { enqueueRefund: vi.fn() } as any);

      await expect(svc.approveRefund("m-1", "rf-rej", "owner-1")).rejects.toThrow(ConflictException);
    });

    it("rejectRefund releases sweepHoldFlag, restores order status, and re-enqueues SweepTask (UC-06, CR-01)", async () => {
      const invoiceUpdates: any[] = [];
      const orderUpdates: any[] = [];
      const txMock: any = {
        $executeRaw: vi.fn().mockResolvedValue(1),
        refundRequest: {
          findFirst: vi.fn().mockResolvedValue({
            id: "rf-cancel",
            merchantId: "m-1",
            invoiceId: "inv-1",
            orderId: "ord-1",
            reasonType: RefundReasonType.ORDER_CANCELLED,
            status: RefundStatus.PENDING_APPROVAL,
            invoice: {
              status: InvoiceStatus.PAID,
              sweepTask: { id: "sw-1", status: SweepStatus.PENDING },
            },
            order: { status: OrderStatus.CANCEL_REQUESTED },
          }),
          update: vi.fn().mockResolvedValue({ id: "rf-cancel", status: RefundStatus.REJECTED }),
        },
        invoice: {
          update: vi.fn((arg) => {
            invoiceUpdates.push(arg.data);
            return Promise.resolve({});
          }),
        },
        order: {
          update: vi.fn((arg) => {
            orderUpdates.push(arg.data);
            return Promise.resolve({});
          }),
        },
        auditLog: { create: vi.fn().mockResolvedValue({}) },
      };
      const prismaMock: any = { $transaction: vi.fn((fn: any) => fn(txMock)) };
      const queueMock: any = { enqueueSweep: vi.fn() };
      const svc = new ReconciliationRefundService(prismaMock, queueMock);

      const res = await svc.rejectRefund("m-1", "rf-cancel", "owner-1");
      expect(res.rejected).toBe(true);
      expect(invoiceUpdates[0]).toEqual({ sweepHoldFlag: false });
      expect(orderUpdates[0]).toEqual({ status: OrderStatus.AWAITING_FULFILLMENT });
      expect(queueMock.enqueueSweep).toHaveBeenCalledWith("sw-1");
    });

    it("enforces valid Order fulfillment state transitions (prevents unpaid -> DELIVERED)", async () => {
      const prismaMock: any = {
        order: {
          findFirst: vi.fn().mockResolvedValue({
            id: "ord-1",
            status: OrderStatus.PENDING_PAYMENT,
            merchant: { merchantCode: "SHOP-A" },
            invoices: [],
          }),
        },
      };
      const svc = new ReconciliationRefundService(prismaMock, { enqueueWebhook: vi.fn() } as any);
      await expect(
        svc.updateOrderFulfillment("m-1", "ord-1", OrderStatus.DELIVERED, "staff-1")
      ).rejects.toThrow(ConflictException);
    });
  });

  describe("ReportingAuditController & MerchantAccessController", () => {
    it("excludes COMPLETED refunds from refundLiability and resets attemptCount on webhook replay", async () => {
      const webhookUpdates: any[] = [];
      const prismaMock: any = {
        merchant: { findUnique: vi.fn().mockResolvedValue({ id: "m-1", merchantCode: "SHOP-A", name: "Shop A", config: null }) },
        invoice: {
          findMany: vi.fn().mockResolvedValue([
            { status: InvoiceStatus.PAID, amountExpected: "20", amountReceivedTotal: "22", amountOverpaidLiability: "2" },
          ]),
        },
        sweepTask: { findMany: vi.fn().mockResolvedValue([]) },
        refundRequest: {
          findMany: vi.fn().mockResolvedValue([
            { status: RefundStatus.COMPLETED, amountRefund: "2", gasFeeEth: "0.001" },
            { status: RefundStatus.AWAITING_GAS, amountRefund: "3", gasFeeEth: "0" },
          ]),
        },
        webhookDelivery: {
          findMany: vi.fn().mockResolvedValue([]),
          findFirst: vi.fn().mockResolvedValue({
            id: "wh-1",
            merchantId: "m-1",
            eventId: "evt-1",
            status: WebhookStatus.EXHAUSTED,
          }),
        },
        $transaction: vi.fn((fn: any) =>
          fn({
            webhookDelivery: {
              update: vi.fn((arg) => {
                webhookUpdates.push(arg.data);
                return Promise.resolve({ id: "wh-1", ...arg.data });
              }),
            },
            auditLog: { create: vi.fn().mockResolvedValue({}) },
          })
        ),
      };
      const queueMock: any = { enqueueWebhook: vi.fn() };
      const ctrl = new ReportingAuditController(prismaMock, queueMock);

      const summary = await ctrl.getDashboardSummary({ user: { merchantId: "m-1" } });
      expect(summary.metrics.salesRevenue).toBe("20");
      expect(summary.metrics.refundLiability).toBe("3"); // 2 completed is excluded; 3 AWAITING_GAS is included
      expect(summary.metrics.pendingRefundsCount).toBe(1);

      await ctrl.replayWebhook("wh-1", { user: { id: "owner-1", role: UserRole.MERCHANT_OWNER, merchantId: "m-1" } });
      expect(webhookUpdates[0].attemptCount).toBe(0);
      expect(webhookUpdates[0].status).toBe(WebhookStatus.PENDING);
      expect(queueMock.enqueueWebhook).toHaveBeenCalledWith("wh-1");
    });

    it("does NOT select apiSecret or webhookSecret in admin listMerchants", async () => {
      const findManySpy = vi.fn().mockResolvedValue([]);
      const ctrl = new MerchantAccessController(
        { merchant: { findMany: findManySpy } } as any,
        {} as any,
        {} as any,
        {} as any
      );
      await ctrl.listMerchants();
      const selectObj = findManySpy.mock.calls[0][0].include.config.select;
      expect(selectObj.apiSecret).toBeUndefined();
      expect(selectObj.webhookSecret).toBeUndefined();
      expect(selectObj.apiKeyId).toBe(true);
    });
  });
});

