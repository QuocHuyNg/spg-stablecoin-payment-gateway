import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  MessageEvent,
  Param,
  Post,
  Query,
  Req,
  Sse,
  UseGuards,
} from "@nestjs/common";
import { Observable, timer, switchMap, from, map, catchError, of } from "rxjs";
import { MerchantHmacGuard, JwtRolesGuard, Roles } from "../auth/auth.guard";
import { AuthService } from "../auth/auth.service";
import { PaymentInvoiceService } from "./payment-invoice.service";

@Controller("api/v1")
export class PaymentInvoiceController {
  constructor(
    private readonly paymentService: PaymentInvoiceService,
    private readonly authService: AuthService
  ) {}

  // API-03: Merchant Backend creates or reuses an invoice (HMAC authenticated)
  @Post("invoices")
  @UseGuards(MerchantHmacGuard)
  async createInvoice(
    @Body() body: { merchantOrderCode: string; amountExpected: string; customerEmail: string },
    @Req() req: any
  ) {
    const result = await this.paymentService.createOrReuseInvoice({
      merchantId: req.merchant.id,
      customerEmail: body.customerEmail,
      merchantOrderCode: body.merchantOrderCode,
      amountExpected: body.amountExpected,
    });
    const gatewayWebUrl = process.env.GATEWAY_WEB_URL || "http://localhost:3000";
    return {
      ...result,
      checkoutUrl: `${gatewayWebUrl}/checkout/${result.invoice.invoiceCode}`,
    };
  }

  // API-04: Customer creates a new invoice attempt when old invoice expired with 0 received
  @Post("orders/:orderId/retry-invoice")
  async retryInvoice(@Param("orderId") orderId: string, @Body() body: { returnToken: string }) {
    const payload = this.authService.verifyReturnToken(body.returnToken);
    if (payload.orderId && payload.orderId !== orderId) {
      throw new ForbiddenException("Verification token does not match this order (SPG-RBAC-403)");
    }
    const invoice = await this.paymentService.retryExpiredInvoice(orderId, payload.customerUserId);
    const gatewayWebUrl = process.env.GATEWAY_WEB_URL || "http://localhost:3000";
    return {
      invoice,
      checkoutUrl: `${gatewayWebUrl}/checkout/${invoice.invoiceCode}`,
    };
  }

  // API-05: Public / Customer Checkout details
  @Get("checkout/invoices/:invoiceCode")
  async getCheckoutInvoice(@Param("invoiceCode") invoiceCode: string) {
    return this.paymentService.getCheckoutInvoice(invoiceCode);
  }

  // API-06: SSE live confirmation stream (x/40) — emits immediately at t=0 and every 2s (NFR-10)
  @Sse("checkout/invoices/:invoiceCode/stream")
  streamInvoice(@Param("invoiceCode") invoiceCode: string): Observable<MessageEvent> {
    return timer(0, 2000).pipe(
      switchMap(() =>
        from(this.paymentService.getCheckoutInvoice(invoiceCode)).pipe(
          map((data) => ({ data }) as MessageEvent),
          catchError((err) => of({ data: { error: err?.message || "Invoice not found" } } as MessageEvent))
        )
      )
    );
  }

  // Merchant Staff/Owner invoice list & search (UC-04)
  @Get("merchant/invoices")
  @UseGuards(JwtRolesGuard)
  @Roles("MERCHANT_OWNER", "MERCHANT_STAFF")
  async listMerchantInvoices(
    @Req() req: any,
    @Query("status") status?: string,
    @Query("search") search?: string
  ) {
    return this.paymentService.listMerchantInvoices(req.user.merchantId, { status, search });
  }
}
