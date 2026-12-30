import {
  Body,
  Controller,
  ForbiddenException,
  Param,
  Patch,
  Post,
  Put,
  Req,
  UseGuards,
} from "@nestjs/common";
import { OrderStatus, RefundReasonType, UserRole } from "@spg/shared";
import { AuthService } from "../auth/auth.service";
import { JwtRolesGuard, Roles } from "../auth/auth.guard";
import { ReconciliationRefundService } from "./reconciliation-refund.service";

@Controller("api/v1")
export class ReconciliationRefundController {
  constructor(
    private readonly reconService: ReconciliationRefundService,
    private readonly authService: AuthService
  ) {}

  // API-07: Customer requests cancellation (verified via Signed Return Token from Shop)
  @Post("orders/:orderId/cancel")
  async cancelOrder(@Param("orderId") orderId: string, @Body() body: { returnToken: string }) {
    const payload = this.authService.verifyReturnToken(body.returnToken);
    if (payload.orderId && payload.orderId !== orderId) {
      throw new ForbiddenException("Verification token does not match this order (SPG-RBAC-403)");
    }
    return this.reconService.cancelOrder(orderId, payload.customerUserId);
  }

  // API-08: Customer submits or edits recipient address (verified via Signed Return Token)
  @Put("refunds/:refundCode/recipient-address")
  async submitRecipientAddress(
    @Param("refundCode") refundCode: string,
    @Body() body: { returnToken: string; recipientAddress: string }
  ) {
    const payload = this.authService.verifyReturnToken(body.returnToken);
    return this.reconService.submitRecipientAddress(
      refundCode,
      payload.customerUserId,
      body.recipientAddress,
      payload.orderId
    );
  }

  // Staff/Owner creates refund proposal (UC-04, BR-15)
  @Post("merchant/refunds")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.MERCHANT_OWNER, UserRole.MERCHANT_STAFF)
  async createRefundProposal(
    @Body() body: { invoiceId: string; reasonType: RefundReasonType; amountRefund: string },
    @Req() req: any
  ) {
    return this.reconService.createRefundProposal({
      merchantId: req.user.merchantId,
      actorUserId: req.user.id,
      invoiceId: body.invoiceId,
      reasonType: body.reasonType,
      amountRefund: body.amountRefund,
    });
  }

  // API-09: Merchant Owner extends invoice deadline (+15m, max 1 time)
  @Post("merchant/invoices/:invoiceId/extend")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.MERCHANT_OWNER)
  async extendInvoice(@Param("invoiceId") invoiceId: string, @Req() req: any) {
    return this.reconService.extendInvoiceDeadline(req.user.merchantId, invoiceId, req.user.id);
  }

  // API-10: Merchant Owner resolves late/underpaid reconciliation
  @Post("merchant/invoices/:invoiceId/reconcile-late")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.MERCHANT_OWNER)
  async resolveReconciliation(
    @Param("invoiceId") invoiceId: string,
    @Body() body: { decision: "ACCEPT" | "REJECT" },
    @Req() req: any
  ) {
    return this.reconService.resolveReconciliation(req.user.merchantId, invoiceId, req.user.id, body.decision);
  }

  // API-11: Merchant Owner approves refund (Idempotent)
  @Post("merchant/refunds/:refundId/approve")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.MERCHANT_OWNER)
  async approveRefund(@Param("refundId") refundId: string, @Req() req: any) {
    return this.reconService.approveRefund(req.user.merchantId, refundId, req.user.id);
  }

  // UC-06: Merchant Owner rejects refund/cancel request & releases sweepHoldFlag
  @Post("merchant/refunds/:refundId/reject")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.MERCHANT_OWNER)
  async rejectRefund(
    @Param("refundId") refundId: string,
    @Body() body: { reason?: string },
    @Req() req: any
  ) {
    return this.reconService.rejectRefund(req.user.merchantId, refundId, req.user.id, body?.reason);
  }

  // Staff/Owner updates order fulfillment
  @Patch("merchant/orders/:orderId/fulfillment")
  @UseGuards(JwtRolesGuard)
  @Roles(UserRole.MERCHANT_OWNER, UserRole.MERCHANT_STAFF)
  async updateFulfillment(
    @Param("orderId") orderId: string,
    @Body() body: { status: OrderStatus },
    @Req() req: any
  ) {
    return this.reconService.updateOrderFulfillment(req.user.merchantId, orderId, body.status, req.user.id);
  }
}
