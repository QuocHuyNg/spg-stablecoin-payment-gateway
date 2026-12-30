import * as crypto from "crypto";

export function signHmacSha256(secret: string, payload: string, timestamp: string): string {
  const data = `${timestamp}.${payload}`;
  return crypto.createHmac("sha256", secret).update(data).digest("hex");
}

export function verifyHmacSha256(
  secret: string,
  payload: string,
  timestamp: string,
  signature: string,
  maxSkewSeconds = 300
): boolean {
  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum)) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - tsNum) > maxSkewSeconds) return false;

  const expected = signHmacSha256(secret, payload, timestamp);
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(signature, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function deriveBip44Path(index: number): string {
  return `m/44'/60'/0'/0/${index}`;
}

