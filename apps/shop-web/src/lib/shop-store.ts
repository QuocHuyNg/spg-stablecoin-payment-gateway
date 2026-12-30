import * as fs from "fs";
import * as path from "path";

export interface ShopOrderRecord {
  merchantOrderCode: string;
  productName: string;
  items?: Array<{ sku: string; name: string; variant: string; qty: number; price: number }>;
  shippingInfo?: { fullName: string; phone: string; address: string; note?: string };
  amountExpected: string;
  customerEmail: string;
  status: string;
  invoiceCode?: string;
  checkoutUrl?: string;
  orderId?: string;
  createdAt: string;
}

interface PersistedShopData {
  seq: number;
  orders: ShopOrderRecord[];
  processedEvents: string[];
}

function getStoreFilePath(): string {
  const shopCode = (process.env.SHOP_CODE || "SHOP-A").toLowerCase();
  const dir = path.resolve(process.cwd(), "data");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return path.join(dir, `shop-store-${shopCode}.json`);
}

export function loadShopStore(): PersistedShopData {
  try {
    const file = getStoreFilePath();
    if (fs.existsSync(file)) {
      const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as PersistedShopData;
      return {
        seq: Number(parsed.seq || parsed.orders?.length || 0),
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
        processedEvents: Array.isArray(parsed.processedEvents) ? parsed.processedEvents : [],
      };
    }
  } catch {
    // Fallback to empty store on parse error
  }
  return { seq: 0, orders: [], processedEvents: [] };
}

export function saveShopStore(data: PersistedShopData): void {
  try {
    const file = getStoreFilePath();
    fs.writeFileSync(file, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.error("[ShopStore] Failed to persist shop data:", err);
  }
}

