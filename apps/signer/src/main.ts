import express, { Request, Response, NextFunction } from "express";
import { PrismaClient } from "@prisma/client";
import { ethers } from "ethers";

const prisma = new PrismaClient();
const app = express();
app.use(express.json());

const PORT = Number(process.env.PORT || 4100);
const SIGNER_TOKEN = process.env.SIGNER_INTERNAL_TOKEN || "dev-signer-internal-secret-change-me";
const MASTER_MNEMONIC =
  process.env.MASTER_MNEMONIC || "test test test test test test test test test test test junk";
const CHAIN_ID = BigInt(process.env.CHAIN_ID || "11155111");
const RPC_URL = process.env.SEPOLIA_RPC_URL || "";

const ERC20_IFACE = new ethers.Interface([
  "function transfer(address to, uint256 value) returns (bool)",
]);

function getHdWallet(index: number): ethers.HDNodeWallet {
  const path = `m/44'/60'/0'/0/${index}`;
  return ethers.HDNodeWallet.fromPhrase(MASTER_MNEMONIC, undefined, path);
}

let cachedProvider: ethers.JsonRpcProvider | null = null;
function getProvider(): ethers.JsonRpcProvider {
  if (!RPC_URL) {
    throw new Error("SEPOLIA_RPC_URL is not configured");
  }
  if (!cachedProvider) {
    cachedProvider = new ethers.JsonRpcProvider(RPC_URL);
  }
  return cachedProvider;
}

// Per-wallet in-memory mutex + DB row lock to guarantee strict sequential Nonce allocation (BR-26)
const walletLocks = new Map<string, Promise<void>>();
async function withWalletLock<T>(address: string, fn: () => Promise<T>): Promise<T> {
  const key = address.toLowerCase();
  const prev = walletLocks.get(key) || Promise.resolve();
  let release!: () => void;
  const next = new Promise<void>((res) => {
    release = res;
  });
  walletLocks.set(key, prev.then(() => next));
  await prev;
  try {
    return await fn();
  } finally {
    release();
  }
}

function requireInternalAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.header("x-signer-token");
  if (token !== SIGNER_TOKEN) {
    return res.status(401).json({ error: "Unauthorized signer access" });
  }
  next();
}

app.get("/health", (_req, res) => {
  const gasWallet = getHdWallet(Number(process.env.GAS_STATION_DERIVATION_INDEX || 0));
  res.json({ status: "ok", gasStationAddress: gasWallet.address });
});

// Expose xpub so API server can derive public deposit addresses without holding mnemonic
app.get("/xpub", requireInternalAuth, (_req, res) => {
  const accountNode = ethers.HDNodeWallet.fromPhrase(MASTER_MNEMONIC, undefined, "m/44'/60'/0'/0");
  res.json({ xpub: accountNode.neuter().extendedKey });
});

// Reserve next sequential nonce from chain & DB, then sign raw transaction without broadcasting (CR-03)
app.post("/sign/erc20-transfer", requireInternalAuth, async (req, res) => {
  try {
    const {
      derivationIndex,
      tokenContract,
      toAddress,
      amountBaseUnits,
      gasLimit = "90000",
      overrideNonce,
      feeMultiplier = 1,
    } = req.body as {
      derivationIndex: number;
      tokenContract: string;
      toAddress: string;
      amountBaseUnits: string;
      gasLimit?: string;
      overrideNonce?: string | number;
      feeMultiplier?: number;
    };

    const wallet = getHdWallet(derivationIndex);
    const provider = getProvider();

    const result = await withWalletLock(wallet.address, async () => {
      const feeData = await provider.getFeeData();
      const multBps = BigInt(Math.max(100, Math.round(feeMultiplier * 100)));
      const minMaxFee = ethers.parseUnits("1.5", "gwei");
      const minPrioFee = ethers.parseUnits("0.1", "gwei");
      const rawMaxFee = feeData.maxFeePerGas ?? ethers.parseUnits("20", "gwei");
      const rawPrioFee = feeData.maxPriorityFeePerGas ?? ethers.parseUnits("2", "gwei");
      const baseMaxFee = rawMaxFee > minMaxFee ? rawMaxFee : minMaxFee;
      const basePrioFee = rawPrioFee > minPrioFee ? rawPrioFee : minPrioFee;

      let reservedNonce: bigint;
      if (overrideNonce !== undefined && overrideNonce !== null) {
        reservedNonce = BigInt(overrideNonce);
      } else {
        const pendingNonce = BigInt(await provider.getTransactionCount(wallet.address, "pending"));
        reservedNonce = await prisma.$transaction(async (tx) => {
          const rows = await tx.$queryRaw<Array<{ last_reserved_nonce: bigint }>>`
            SELECT last_reserved_nonce FROM hd_wallet_addresses
            WHERE LOWER(address) = LOWER(${wallet.address})
            FOR UPDATE
          `;
          const dbLast = rows.length > 0 ? BigInt(rows[0].last_reserved_nonce) : -1n;
          const nextNonce = pendingNonce > dbLast + 1n ? pendingNonce : dbLast + 1n;

          if (rows.length > 0) {
            await tx.$executeRaw`
              UPDATE hd_wallet_addresses SET last_reserved_nonce = ${nextNonce}
              WHERE LOWER(address) = LOWER(${wallet.address})
            `;
          }
          return nextNonce;
        });
      }

      const data = ERC20_IFACE.encodeFunctionData("transfer", [toAddress, BigInt(amountBaseUnits)]);
      let finalGasLimit = BigInt(gasLimit);
      try {
        const estimated = await provider.estimateGas({ from: wallet.address, to: tokenContract, data });
        const buffered = (estimated * 125n) / 100n;
        if (buffered > finalGasLimit) finalGasLimit = buffered;
      } catch {
        if (finalGasLimit < 250000n) finalGasLimit = 250000n;
      }
      const txRequest: ethers.TransactionRequest = {
        chainId: CHAIN_ID,
        to: tokenContract,
        data,
        value: 0n,
        nonce: Number(reservedNonce),
        gasLimit: finalGasLimit,
        maxFeePerGas: (baseMaxFee * multBps) / 100n,
        maxPriorityFeePerGas: (basePrioFee * multBps) / 100n,
      };

      const signedRawTx = await wallet.signTransaction(txRequest);
      const txHash = ethers.keccak256(signedRawTx);

      return {
        fromAddress: wallet.address,
        nonce: reservedNonce.toString(),
        signedRawTx,
        txHash,
      };
    });

    res.json(result);
  } catch (err: any) {
    console.error("[Signer] erc20-transfer error:", err);
    res.status(500).json({ error: err.message || "Signing failed" });
  }
});

// Sign native ETH top-up from Gas Station Wallet (index 0)
app.post("/sign/eth-transfer", requireInternalAuth, async (req, res) => {
  try {
    const {
      toAddress,
      amountWei,
      gasLimit = "21000",
    } = req.body as {
      toAddress: string;
      amountWei: string;
      gasLimit?: string;
    };

    const gasIdx = Number(process.env.GAS_STATION_DERIVATION_INDEX || 0);
    const wallet = getHdWallet(gasIdx);
    const provider = getProvider();

    const result = await withWalletLock(wallet.address, async () => {
      const feeData = await provider.getFeeData();
      const pendingNonce = BigInt(await provider.getTransactionCount(wallet.address, "pending"));

      const reservedNonce = await prisma.$transaction(async (tx) => {
        const rows = await tx.$queryRaw<Array<{ last_reserved_nonce: bigint }>>`
          SELECT last_reserved_nonce FROM hd_wallet_addresses
          WHERE LOWER(address) = LOWER(${wallet.address})
          FOR UPDATE
        `;
        const dbLast = rows.length > 0 ? BigInt(rows[0].last_reserved_nonce) : -1n;
        const nextNonce = pendingNonce > dbLast + 1n ? pendingNonce : dbLast + 1n;

        if (rows.length > 0) {
          await tx.$executeRaw`
            UPDATE hd_wallet_addresses SET last_reserved_nonce = ${nextNonce}
            WHERE LOWER(address) = LOWER(${wallet.address})
          `;
        }
        return nextNonce;
      });

      let finalGasLimit = BigInt(gasLimit);
      try {
        const estimated = await provider.estimateGas({
          from: wallet.address,
          to: toAddress,
          value: BigInt(amountWei),
        });
        const buffered = (estimated * 125n) / 100n;
        if (buffered > finalGasLimit) finalGasLimit = buffered;
      } catch {
        if (finalGasLimit < 260000n) finalGasLimit = 260000n;
      }
      const minMaxFee = ethers.parseUnits("1.5", "gwei");
      const minPrioFee = ethers.parseUnits("0.1", "gwei");
      const rawMaxFee = feeData.maxFeePerGas ?? ethers.parseUnits("20", "gwei");
      const rawPrioFee = feeData.maxPriorityFeePerGas ?? ethers.parseUnits("2", "gwei");
      const txRequest: ethers.TransactionRequest = {
        chainId: CHAIN_ID,
        to: toAddress,
        value: BigInt(amountWei),
        nonce: Number(reservedNonce),
        gasLimit: finalGasLimit,
        maxFeePerGas: rawMaxFee > minMaxFee ? rawMaxFee : minMaxFee,
        maxPriorityFeePerGas: rawPrioFee > minPrioFee ? rawPrioFee : minPrioFee,
      };

      const signedRawTx = await wallet.signTransaction(txRequest);
      const txHash = ethers.keccak256(signedRawTx);

      return {
        fromAddress: wallet.address,
        nonce: reservedNonce.toString(),
        signedRawTx,
        txHash,
      };
    });

    res.json(result);
  } catch (err: any) {
    console.error("[Signer] eth-transfer error:", err);
    res.status(500).json({ error: err.message || "ETH signing failed" });
  }
});

app.listen(PORT, () => {
  const gasWallet = getHdWallet(Number(process.env.GAS_STATION_DERIVATION_INDEX || 0));
  console.log(`[SPG Signer] Running on port ${PORT}. Gas Station Address: ${gasWallet.address}`);
});

