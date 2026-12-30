import { NextRequest, NextResponse } from "next/server";
import { verifyHmacSha256 } from "@spg/shared";
import { loadShopStore, saveShopStore } from "../../../../lib/shop-store";

export async function POST(req: NextRequest) {
  const shopCode = process.env.SHOP_CODE || "SHOP-A";
  const whSecret =
    process.env.SHOP_WEBHOOK_SECRET || (shopCode === "SHOP-B" ? "whsec_shopB_demo" : "whsec_shopA_demo");

  const rawBody = await req.text();
  const ts = req.headers.get("x-spg-timestamp") || "";
  const sig = req.headers.get("x-spg-signature") || "";
  const eventId = req.headers.get("x-spg-event-id") || "";

  if (!verifyHmacSha256(whSecret, rawBody, ts, sig)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  const store = loadShopStore();
  if (eventId && store.processedEvents.includes(eventId)) {
    // Idempotent 200 OK (BR-27)
    return NextResponse.json({ received: true, duplicate: true });
  }

  const payload = JSON.parse(rawBody) as {
    eventType: string;
    merchantOrderCode: string;
    orderStatus?: string;
  };
  if (eventId) {
    store.processedEvents.push(eventId);
    if (store.processedEvents.length > 500) {
      store.processedEvents = store.processedEvents.slice(-500);
    }
  }

  const order = store.orders.find((o) => o.merchantOrderCode === payload.merchantOrderCode);
  if (order) {
    if (payload.eventType === "invoice.paid") {
      order.status = "AWAITING_FULFILLMENT";
    } else if (payload.eventType === "order.cancelled") {
      order.status = "CANCELLED";
    } else if (payload.eventType === "order.fulfillment_updated" && payload.orderStatus) {
      order.status = payload.orderStatus;
    }
  }

  saveShopStore(store);
  return NextResponse.json({ received: true });
}
