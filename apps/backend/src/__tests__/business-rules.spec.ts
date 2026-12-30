import { describe, it, expect } from "vitest";
import Decimal from "decimal.js";
import {
  signHmacSha256,
  verifyHmacSha256,
  WEBHOOK_RETRY_DELAYS_MS,
  deriveBip44Path,
} from "@spg/shared";

describe("SPG Core Business Rules & Cryptographic Helpers", () => {
  it("BR-25 / NFR-06: Webhook retry schedule has exact 5 backoff steps (10s, 30s, 1m, 5m, 15m)", () => {
    expect(WEBHOOK_RETRY_DELAYS_MS).toEqual([10_000, 30_000, 60_000, 300_000, 900_000]);
  });

  it("BR-27: HMAC-SHA256 signing and verification detects tampering and expired timestamps", () => {
    const secret = "whsec_shopA_demo";
    const payload = JSON.stringify({ merchantOrderCode: "SHOP-A-001", amountExpected: "20" });
    const ts = Math.floor(Date.now() / 1000).toString();
    const sig = signHmacSha256(secret, payload, ts);

    expect(verifyHmacSha256(secret, payload, ts, sig)).toBe(true);
    expect(verifyHmacSha256(secret, payload.replace("20", "1"), ts, sig)).toBe(false);
    expect(verifyHmacSha256("wrong_secret", payload, ts, sig)).toBe(false);

    const oldTs = (Math.floor(Date.now() / 1000) - 600).toString();
    const oldSig = signHmacSha256(secret, payload, oldTs);
    expect(verifyHmacSha256(secret, payload, oldTs, oldSig, 300)).toBe(false);
  });

  it("BR-03: HD BIP44 derivation path follows m/44'/60'/0'/0/{index}", () => {
    expect(deriveBip44Path(0)).toBe("m/44'/60'/0'/0/0");
    expect(deriveBip44Path(100)).toBe("m/44'/60'/0'/0/100");
  });

  it("BR-06 & BR-08: Accumulation & Overpayment separation (22 received for 20 expected -> revenue 20, liability 2)", () => {
    const expected = new Decimal("20");
    const transfer1 = new Decimal("12");
    const transfer2 = new Decimal("10");
    const confirmedOntime = transfer1.plus(transfer2); // 22

    expect(confirmedOntime.gte(expected)).toBe(true);
    const overpaidLiability = Decimal.max(0, confirmedOntime.minus(expected));
    const salesRevenue = expected;

    expect(salesRevenue.toString()).toBe("20");
    expect(overpaidLiability.toString()).toBe("2");
  });

  it("OQ-03: 40-confirmation formula (currentHead - txBlock + 1) hits 40 at block B + 39", () => {
    const txBlock = 7102400n;
    const atInclusion = Number(7102400n - txBlock) + 1;
    const at40th = Number(7102439n - txBlock) + 1;
    expect(atInclusion).toBe(1);
    expect(at40th).toBe(40);
  });
});

