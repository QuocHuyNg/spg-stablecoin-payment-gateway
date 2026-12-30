import { Module } from "@nestjs/common";
import { APP_INTERCEPTOR } from "@nestjs/core";
import { PrismaService } from "./prisma/prisma.service";
import { AuthService } from "./auth/auth.service";
import { JwtRolesGuard, MerchantHmacGuard } from "./auth/auth.guard";
import { AuthController } from "./auth/auth.controller";
import { HdWalletService } from "./modules/hd-wallet.service";
import { MerchantAccessController } from "./modules/merchant-access.controller";
import { PaymentInvoiceService } from "./modules/payment-invoice.service";
import { PaymentInvoiceController } from "./modules/payment-invoice.controller";
import { ReconciliationRefundService } from "./modules/reconciliation-refund.service";
import { ReconciliationRefundController } from "./modules/reconciliation-refund.controller";
import { ReportingAuditController } from "./modules/reporting-audit.controller";
import { OperationsEnhancementsController } from "./modules/operations-enhancements.controller";
import { IdempotencyInterceptor } from "./common/idempotency.interceptor";
import { QueueService } from "./queues/queue.service";

@Module({
  controllers: [
    AuthController,
    MerchantAccessController,
    PaymentInvoiceController,
    ReconciliationRefundController,
    ReportingAuditController,
    OperationsEnhancementsController,
  ],
  providers: [
    PrismaService,
    QueueService,
    AuthService,
    JwtRolesGuard,
    MerchantHmacGuard,
    HdWalletService,
    PaymentInvoiceService,
    ReconciliationRefundService,
    { provide: APP_INTERCEPTOR, useClass: IdempotencyInterceptor },
  ],
  exports: [PrismaService, QueueService, PaymentInvoiceService],
})
export class AppModule {}

