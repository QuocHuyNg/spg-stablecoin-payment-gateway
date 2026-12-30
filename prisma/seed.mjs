import { PrismaClient } from "@prisma/client";
import * as crypto from "crypto";
import { ethers } from "ethers";

const prisma = new PrismaClient();

function hashPassword(pwd) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(pwd, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

function deriveAddress(mnemonic, index) {
  return ethers.HDNodeWallet.fromPhrase(mnemonic, undefined, `m/44'/60'/0'/0/${index}`).address;
}

async function main() {
  console.log("[Seed] Initializing SPG Demo Data (Gateway Admin, Shop A, Shop B, Gas Station)...");

  const mnemonic =
    process.env.MASTER_MNEMONIC || "test test test test test test test test test test test junk";

  // 1. Gateway Admin
  await prisma.user.upsert({
    where: { email: "admin@spg-gateway.io" },
    update: {},
    create: {
      email: "admin@spg-gateway.io",
      passwordHash: hashPassword("Admin@123"),
      role: "GATEWAY_ADMIN",
      status: "ACTIVE",
    },
  });

  // 2. Gas Station HD Wallet (index 0) — derived dynamically from MASTER_MNEMONIC to match Signer 100%
  const gasIndex = Number(process.env.GAS_STATION_DERIVATION_INDEX || 0);
  const gasAddr = process.env.GAS_STATION_ADDRESS || deriveAddress(mnemonic, gasIndex);
  await prisma.hdWalletAddress.upsert({
    where: { derivationPath: `m/44'/60'/0'/0/${gasIndex}` },
    update: { address: gasAddr, walletRole: "GAS_STATION" },
    create: {
      walletRole: "GAS_STATION",
      derivationPath: `m/44'/60'/0'/0/${gasIndex}`,
      derivationIndex: gasIndex,
      address: gasAddr,
    },
  });
  console.log(`[Seed] Gas Station (index ${gasIndex}): ${gasAddr}`);

  // 3. Shop A & Shop B
  // Use indices 10 and 11 for Refund Wallets so they NEVER collide with Gas Station (0) or Shop A Treasury (which may be index 2)
  const shopARefundIdx = Number(process.env.SHOP_A_REFUND_DERIVATION_INDEX || 10);
  const shopBRefundIdx = Number(process.env.SHOP_B_REFUND_DERIVATION_INDEX || 11);

  const shops = [
    {
      code: "SHOP-A",
      name: "Shop A — TechGear VN",
      treasury: "0xe66C49056E7D3EBdCa34d98558322C5B030A97e3",
      refundAddr: deriveAddress(mnemonic, shopARefundIdx),
      refundIdx: shopARefundIdx,
      apiKey: "ak_live_shopA_demo",
      apiSecret: "sec_live_shopA_demo",
      webhookUrl: process.env.SHOP_A_INTERNAL_WEBHOOK_URL || "http://shop-a:3001/api/webhooks/spg",
      webhookSecret: "whsec_shopA_demo",
      ownerEmail: "owner@shop-a.vn",
      staffEmail: "staff@shop-a.vn",
      customerEmail: "khachhang.a@techgear.vn",
    },
    {
      code: "SHOP-B",
      name: "Shop B — FashionHub Global",
      treasury: "0x8001aaF0EB0279cC016231FD1FE0aE4Dc2Db306b",
      refundAddr: deriveAddress(mnemonic, shopBRefundIdx),
      refundIdx: shopBRefundIdx,
      apiKey: "ak_live_shopB_demo",
      apiSecret: "sec_live_shopB_demo",
      webhookUrl: process.env.SHOP_B_INTERNAL_WEBHOOK_URL || "http://shop-b:3002/api/webhooks/spg",
      webhookSecret: "whsec_shopB_demo",
      ownerEmail: "owner@shop-b.vn",
      staffEmail: "staff@shop-b.vn",
      customerEmail: "khachhang.b@fashionhub.vn",
    },
  ];

  for (const s of shops) {
    const merchant = await prisma.merchant.upsert({
      where: { merchantCode: s.code },
      update: {},
      create: {
        merchantCode: s.code,
        name: s.name,
        status: "ACTIVE",
      },
    });

    await prisma.merchantConfig.upsert({
      where: { merchantId: merchant.id },
      update: {
        refundWalletAddress: s.refundAddr,
        refundDerivationIndex: s.refundIdx,
      },
      create: {
        merchantId: merchant.id,
        treasuryWalletAddress: s.treasury,
        refundWalletAddress: s.refundAddr,
        refundDerivationIndex: s.refundIdx,
        apiKeyId: s.apiKey,
        apiSecret: s.apiSecret,
        webhookUrl: s.webhookUrl,
        webhookSecret: s.webhookSecret,
      },
    });

    await prisma.hdWalletAddress.upsert({
      where: { derivationPath: `m/44'/60'/0'/0/${s.refundIdx}` },
      update: { address: s.refundAddr, merchantId: merchant.id, walletRole: "REFUND" },
      create: {
        merchantId: merchant.id,
        walletRole: "REFUND",
        derivationPath: `m/44'/60'/0'/0/${s.refundIdx}`,
        derivationIndex: s.refundIdx,
        address: s.refundAddr,
      },
    });
    console.log(`[Seed] ${s.code} Refund Wallet (index ${s.refundIdx}): ${s.refundAddr}`);

    await prisma.user.upsert({
      where: { email: s.ownerEmail },
      update: {},
      create: {
        merchantId: merchant.id,
        email: s.ownerEmail,
        passwordHash: hashPassword("Owner@123"),
        role: "MERCHANT_OWNER",
      },
    });

    await prisma.user.upsert({
      where: { email: s.staffEmail },
      update: {},
      create: {
        merchantId: merchant.id,
        email: s.staffEmail,
        passwordHash: hashPassword("Staff@123"),
        role: "MERCHANT_STAFF",
      },
    });

    await prisma.user.upsert({
      where: { email: s.customerEmail },
      update: {},
      create: {
        merchantId: merchant.id,
        email: s.customerEmail,
        passwordHash: hashPassword("Customer@123"),
        role: "CUSTOMER",
      },
    });
  }

  console.log("[Seed] Completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
