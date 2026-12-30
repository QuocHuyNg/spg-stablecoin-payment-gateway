import { NextRequest, NextResponse } from "next/server";
import * as jwt from "jsonwebtoken";
import { loadShopStore } from "../../../lib/shop-store";

// Issues Signed Return Token (OQ-04) verifying real authenticated customer session & order ownership
export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    orderId: string;
    merchantOrderCode: string;
    accessToken?: string;
  };
  const secret = process.env.RETURN_TOKEN_SECRET || "dev-return-token-secret-change-me";
  const shopCode = process.env.SHOP_CODE || "SHOP-A";
  const apiUrl = process.env.SPG_API_INTERNAL_URL || "http://localhost:4000";

  if (!body.accessToken) {
    return NextResponse.json({ error: "Vui lòng đăng nhập tài khoản khách hàng tại Shop trước." }, { status: 401 });
  }

  const meResp = await fetch(`${apiUrl}/api/v1/auth/me`, {
    headers: { Authorization: `Bearer ${body.accessToken}` },
  });
  if (!meResp.ok) {
    return NextResponse.json({ error: "Phiên đăng nhập khách hàng không hợp lệ hoặc đã hết hạn." }, { status: 401 });
  }
  const meData = (await meResp.json()) as {
    user: { id: string; email: string; merchantId: string; role: string };
  };

  if (meData.user.role !== "CUSTOMER") {
    return NextResponse.json({ error: "Chỉ chủ tài khoản khách hàng mới được xác minh." }, { status: 403 });
  }

  // Verify the order belongs to this customer in this shop
  const store = loadShopStore();
  const owned = store.orders.find(
    (o) =>
      o.orderId === body.orderId &&
      o.merchantOrderCode === body.merchantOrderCode &&
      o.customerEmail.toLowerCase() === meData.user.email.toLowerCase()
  );
  if (!owned) {
    return NextResponse.json({ error: "Đơn hàng không thuộc tài khoản của bạn tại cửa hàng này." }, { status: 403 });
  }

  const returnToken = jwt.sign(
    {
      customerUserId: meData.user.id,
      merchantId: meData.user.merchantId,
      orderId: body.orderId,
      merchantOrderCode: body.merchantOrderCode,
      shopCode,
    },
    secret,
    { expiresIn: "15m" }
  );

  return NextResponse.json({ returnToken });
}
