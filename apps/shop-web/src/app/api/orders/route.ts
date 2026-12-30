import { NextRequest, NextResponse } from "next/server";
import { signHmacSha256 } from "@spg/shared";
import { getStoreBrand } from "../../../lib/store-catalog";
import { loadShopStore, saveShopStore, ShopOrderRecord } from "../../../lib/shop-store";

function getShopConfig() {
  const code = process.env.SHOP_CODE || "SHOP-A";
  const isB = code === "SHOP-B";
  return {
    shopCode: code,
    apiKey: process.env.SHOP_API_KEY || (isB ? "ak_live_shopB_demo" : "ak_live_shopA_demo"),
    apiSecret: process.env.SHOP_API_SECRET || (isB ? "sec_live_shopB_demo" : "sec_live_shopA_demo"),
    apiUrl: process.env.SPG_API_INTERNAL_URL || "http://localhost:4000",
  };
}

async function verifyCustomerToken(
  req: NextRequest,
  apiUrl: string,
  shopCode: string
): Promise<{ id: string; email: string; role: string; merchantCode?: string } | null> {
  const auth = req.headers.get("authorization");
  if (!auth || !auth.startsWith("Bearer ")) return null;
  try {
    const resp = await fetch(`${apiUrl}/api/v1/auth/me`, {
      headers: { Authorization: auth },
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      user: { id: string; email: string; role: string; merchantId: string | null };
    };
    if (data.user?.role !== "CUSTOMER") return null;
    void shopCode;
    return data.user;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const cfg = getShopConfig();
  const user = await verifyCustomerToken(req, cfg.apiUrl, cfg.shopCode);
  const store = loadShopStore();

  // Only return orders belonging to the authenticated customer (prevents exposing other customers' orders)
  const customerOrders = user
    ? store.orders.filter((o) => o.customerEmail.toLowerCase() === user.email.toLowerCase())
    : [];

  return NextResponse.json({
    shopCode: cfg.shopCode,
    shopName: process.env.SHOP_NAME || (cfg.shopCode === "SHOP-B" ? "Shop B — FashionHub Global" : "Shop A — TechGear VN"),
    orders: customerOrders,
  });
}

export async function POST(req: NextRequest) {
  const cfg = getShopConfig();
  const user = await verifyCustomerToken(req, cfg.apiUrl, cfg.shopCode);
  if (!user) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập tài khoản khách hàng hợp lệ trước khi đặt hàng." },
      { status: 401 }
    );
  }

  const body = (await req.json()) as {
    merchantOrderCode?: string;
    productName: string;
    items?: ShopOrderRecord["items"];
    shippingInfo?: ShopOrderRecord["shippingInfo"];
    amountExpected?: string;
  };

  const store = loadShopStore();
  let orderCode: string;
  let serverAmountExpected: string;

  if (body.merchantOrderCode) {
    // Reopen checkout for an existing order belonging to this customer
    const existingOrder = store.orders.find(
      (o) =>
        o.merchantOrderCode === body.merchantOrderCode &&
        o.customerEmail.toLowerCase() === user.email.toLowerCase()
    );
    if (!existingOrder) {
      return NextResponse.json({ error: "Không tìm thấy đơn hàng thuộc tài khoản của bạn." }, { status: 404 });
    }
    orderCode = existingOrder.merchantOrderCode;
    serverAmountExpected = existingOrder.amountExpected;
  } else {
    // Compute total strictly server-side from catalog SKU prices (never trust client-supplied price!)
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json({ error: "Giỏ hàng trống hoặc không hợp lệ." }, { status: 400 });
    }
    const brand = getStoreBrand(cfg.shopCode);
    let computedTotal = 0;
    for (const it of body.items) {
      const catalogProduct = brand.products.find((p) => p.sku === it.sku);
      const qty = Math.floor(Number(it.qty));
      if (!catalogProduct || !Number.isFinite(qty) || qty <= 0) {
        return NextResponse.json({ error: `Sản phẩm hoặc số lượng không hợp lệ (${it.sku}).` }, { status: 400 });
      }
      computedTotal += catalogProduct.price * qty;
    }
    serverAmountExpected = Number(computedTotal.toFixed(6)).toString();
    store.seq = Math.max(store.seq, store.orders.length) + 1;
    const suffix = Date.now().toString(36).toUpperCase().slice(-4);
    orderCode = `${cfg.shopCode}-${suffix}-${String(store.seq).padStart(3, "0")}`;
  }

  const payload = JSON.stringify({
    merchantOrderCode: orderCode,
    amountExpected: serverAmountExpected,
    customerEmail: user.email,
  });
  const ts = Math.floor(Date.now() / 1000).toString();
  const sig = signHmacSha256(cfg.apiSecret, payload, ts);

  const resp = await fetch(`${cfg.apiUrl}/api/v1/invoices`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": cfg.apiKey,
      "x-timestamp": ts,
      "x-signature": sig,
    },
    body: payload,
  });

  const data = await resp.json();
  if (!resp.ok) {
    return NextResponse.json({ error: data.message || "Gateway invoice error" }, { status: resp.status });
  }

  const existing = store.orders.find((o) => o.merchantOrderCode === orderCode);
  if (!existing) {
    store.orders.unshift({
      merchantOrderCode: orderCode,
      productName: body.productName,
      items: body.items,
      shippingInfo: body.shippingInfo,
      amountExpected: serverAmountExpected,
      customerEmail: user.email,
      status: data.order?.status || "PENDING_PAYMENT",
      invoiceCode: data.invoice?.invoiceCode,
      checkoutUrl: data.checkoutUrl,
      orderId: data.order?.id,
      createdAt: new Date().toISOString(),
    });
  } else {
    existing.invoiceCode = data.invoice?.invoiceCode;
    existing.checkoutUrl = data.checkoutUrl;
    if (data.order?.status) existing.status = data.order.status;
  }
  saveShopStore(store);

  return NextResponse.json({
    reused: data.reused,
    checkoutUrl: data.checkoutUrl,
    invoiceCode: data.invoice?.invoiceCode,
    merchantOrderCode: orderCode,
  });
}
