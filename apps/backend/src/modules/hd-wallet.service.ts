import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { ethers } from "ethers";
import { PrismaService } from "../prisma/prisma.service";
import { deriveBip44Path } from "@spg/shared";

// Fixed advisory lock key for sequential HD invoice address allocation
const HD_ALLOC_LOCK_KEY = 44600001;

@Injectable()
export class HdWalletService {
  private cachedXpub: string | null = process.env.MASTER_XPUB || null;

  constructor(private readonly prisma: PrismaService) {}

  private async getXpub(): Promise<string> {
    if (this.cachedXpub) return this.cachedXpub;
    const signerUrl = process.env.SIGNER_URL || "http://signer:4100";
    const signerToken = process.env.SIGNER_INTERNAL_TOKEN || "dev-signer-internal-secret-change-me";
    const resp = await fetch(`${signerUrl}/xpub`, {
      headers: { "x-signer-token": signerToken },
    });
    if (!resp.ok) {
      throw new Error(`Failed to fetch xpub from signer: ${resp.status}`);
    }
    const data = (await resp.json()) as { xpub: string };
    this.cachedXpub = data.xpub;
    return data.xpub;
  }

  /**
   * Derives a public deposit address from xpub without ever touching private keys (Section 11.2).
   */
  async derivePublicAddressAtIndex(index: number): Promise<string> {
    const xpub = await this.getXpub();
    const node = ethers.HDNodeWallet.fromExtendedKey(xpub);
    return node.deriveChild(index).address;
  }

  /**
   * Allocates the next sequential invoice address inside an existing Prisma transaction
   * using a PostgreSQL advisory lock so concurrent invoice creations never collide on derivationIndex.
   */
  async allocateNextInvoiceAddressInTx(
    tx: Prisma.TransactionClient,
    merchantId: string
  ): Promise<{
    derivationIndex: number;
    derivationPath: string;
    address: string;
  }> {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${HD_ALLOC_LOCK_KEY})`;

    const maxRow = await tx.hdWalletAddress.aggregate({
      _max: { derivationIndex: true },
    });
    // Start invoice addresses from index 100 so indices 0..99 are reserved for Gas Station & Merchant Refund Wallets
    const nextIndex = Math.max(100, (maxRow._max.derivationIndex ?? 99) + 1);
    const address = await this.derivePublicAddressAtIndex(nextIndex);
    const derivationPath = deriveBip44Path(nextIndex);

    await tx.hdWalletAddress.create({
      data: {
        merchantId,
        walletRole: "INVOICE",
        derivationPath,
        derivationIndex: nextIndex,
        address,
      },
    });

    return { derivationIndex: nextIndex, derivationPath, address };
  }

  async allocateNextInvoiceAddress(merchantId: string): Promise<{
    derivationIndex: number;
    derivationPath: string;
    address: string;
  }> {
    return this.prisma.$transaction((tx) => this.allocateNextInvoiceAddressInTx(tx, merchantId));
  }
}
