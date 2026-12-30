"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, Copy, LogOut, RefreshCw, Wallet } from "lucide-react";

const SEPOLIA_CHAIN_ID = Number(process.env.NEXT_PUBLIC_CHAIN_ID || 11155111);
const SEPOLIA_CHAIN_HEX = `0x${SEPOLIA_CHAIN_ID.toString(16)}`;
const TOKEN_ADDRESS = process.env.NEXT_PUBLIC_TOKEN_ADDRESS || "";
const TOKEN_SYMBOL = process.env.NEXT_PUBLIC_TOKEN_SYMBOL || "tUSDP";
const TOKEN_DECIMALS = Number(process.env.NEXT_PUBLIC_TOKEN_DECIMALS || 6);
const DISCONNECT_KEY = "spg_wallet_disconnected";

export interface ConnectedWalletState {
  address: string;
  chainId: number | null;
  ethBalance: string | null;
  tokenBalance: string | null;
  isWrongNetwork: boolean;
}

function formatUnitsHex(hexVal: string, decimals: number): string {
  try {
    const raw = BigInt(hexVal || "0x0");
    const base = 10n ** BigInt(decimals);
    const whole = raw / base;
    const frac = raw % base;
    if (frac === 0n) return whole.toString();
    const fracStr = frac.toString().padStart(decimals, "0").slice(0, 4).replace(/0+$/, "");
    return fracStr ? `${whole.toString()}.${fracStr}` : whole.toString();
  } catch {
    return "0";
  }
}

export function useCustomerWallet() {
  const [address, setAddress] = useState("");
  const [chainId, setChainId] = useState<number | null>(null);
  const [ethBalance, setEthBalance] = useState<string | null>(null);
  const [tokenBalance, setTokenBalance] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [walletError, setWalletError] = useState("");
  const addressRef = useRef("");
  const chainIdRef = useRef<number | null>(null);

  useEffect(() => {
    addressRef.current = address;
    chainIdRef.current = chainId;
  }, [address, chainId]);

  async function refreshBalances(addr: string, cId: number | null) {
    const eth = typeof window !== "undefined" ? (window as any).ethereum : null;
    if (!eth || !addr) return;
    try {
      const balHex = await eth.request({ method: "eth_getBalance", params: [addr, "latest"] });
      setEthBalance(formatUnitsHex(balHex, 18));

      if (cId === SEPOLIA_CHAIN_ID && TOKEN_ADDRESS && TOKEN_ADDRESS !== "0x0000000000000000000000000000000000000000") {
        // ERC-20 balanceOf(address) selector: 0x70a08231 + 32-byte padded address
        const paddedAddr = addr.toLowerCase().replace(/^0x/, "").padStart(64, "0");
        const callData = `0x70a08231${paddedAddr}`;
        const tokHex = await eth.request({
          method: "eth_call",
          params: [{ to: TOKEN_ADDRESS, data: callData }, "latest"],
        });
        setTokenBalance(formatUnitsHex(tokHex, TOKEN_DECIMALS));
      } else {
        setTokenBalance(null);
      }
    } catch {
      // Ignore transient RPC read errors
    }
  }

  useEffect(() => {
    const eth = typeof window !== "undefined" ? (window as any).ethereum : null;
    if (!eth) return;

    const wasDisconnected =
      typeof window !== "undefined" && window.sessionStorage.getItem(DISCONNECT_KEY) === "1";

    if (!wasDisconnected) {
      eth
        .request({ method: "eth_accounts" })
        .then(async (accs: string[]) => {
          if (accs && accs[0]) {
            const cidHex = await eth.request({ method: "eth_chainId" });
            const cid = parseInt(cidHex, 16);
            setAddress(accs[0]);
            setChainId(cid);
            refreshBalances(accs[0], cid);
          }
        })
        .catch(() => {});
    }

    const onAccounts = (accs: string[]) => {
      const next = accs[0] || "";
      if (next) {
        if (typeof window !== "undefined") window.sessionStorage.removeItem(DISCONNECT_KEY);
        setAddress(next);
        refreshBalances(next, chainIdRef.current);
      } else {
        setAddress("");
        setEthBalance(null);
        setTokenBalance(null);
      }
    };
    const onChain = (hex: string) => {
      const cid = parseInt(hex, 16);
      setChainId(cid);
      if (addressRef.current) refreshBalances(addressRef.current, cid);
    };

    eth.on?.("accountsChanged", onAccounts);
    eth.on?.("chainChanged", onChain);
    return () => {
      eth.removeListener?.("accountsChanged", onAccounts);
      eth.removeListener?.("chainChanged", onChain);
    };
  }, []);

  async function connect() {
    const eth = typeof window !== "undefined" ? (window as any).ethereum : null;
    if (!eth) {
      setWalletError("MetaMask was not detected in your browser.");
      return;
    }
    setConnecting(true);
    setWalletError("");
    try {
      const wasDisconnected =
        typeof window !== "undefined" && window.sessionStorage.getItem(DISCONNECT_KEY) === "1";
      if (typeof window !== "undefined") window.sessionStorage.removeItem(DISCONNECT_KEY);

      // If already authorized and user didn't explicitly disconnect, reuse silently without popup
      let accs: string[] = [];
      if (!wasDisconnected) {
        accs = await eth.request({ method: "eth_accounts" });
      }
      if (!accs || accs.length === 0) {
        // Only open account picker when user explicitly disconnected or site isn't connected yet
        if (wasDisconnected) {
          try {
            await eth.request({
              method: "wallet_requestPermissions",
              params: [{ eth_accounts: {} }],
            });
          } catch (permErr: any) {
            if (permErr?.code === 4001) throw permErr;
          }
        }
        accs = await eth.request({ method: "eth_requestAccounts" });
      }
      const cidHex: string = await eth.request({ method: "eth_chainId" });
      const cid = parseInt(cidHex, 16);
      if (accs[0]) {
        setAddress(accs[0]);
        setChainId(cid);
        await refreshBalances(accs[0], cid);
      }
    } catch (err: any) {
      setWalletError(err.code === 4001 ? "Wallet connection cancelled." : err.message || "Wallet connection failed");
    } finally {
      setConnecting(false);
    }
  }

  async function switchToSepolia() {
    const eth = typeof window !== "undefined" ? (window as any).ethereum : null;
    if (!eth) return;
    try {
      await eth.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: SEPOLIA_CHAIN_HEX }],
      });
      setChainId(SEPOLIA_CHAIN_ID);
      if (address) await refreshBalances(address, SEPOLIA_CHAIN_ID);
    } catch (err: any) {
      setWalletError(err.message || "Unable to switch network to Sepolia");
    }
  }

  async function disconnect() {
    if (typeof window !== "undefined") window.sessionStorage.setItem(DISCONNECT_KEY, "1");
    setAddress("");
    setEthBalance(null);
    setTokenBalance(null);
    const eth = typeof window !== "undefined" ? (window as any).ethereum : null;
    if (eth) {
      try {
        await eth.request({
          method: "wallet_revokePermissions",
          params: [{ eth_accounts: {} }],
        });
      } catch {
        // Ignore if wallet does not support EIP-2255 wallet_revokePermissions
      }
    }
  }

  return {
    address,
    chainId,
    ethBalance,
    tokenBalance,
    tokenSymbol: TOKEN_SYMBOL,
    isWrongNetwork: Boolean(address && chainId !== null && chainId !== SEPOLIA_CHAIN_ID),
    connecting,
    walletError,
    connect,
    switchToSepolia,
    disconnect,
    refresh: () => address && refreshBalances(address, chainId),
  };
}

export function WalletConnectPill({
  wallet,
  primaryBg,
}: {
  wallet: ReturnType<typeof useCustomerWallet>;
  primaryBg: string;
}) {
  const [copied, setCopied] = useState(false);

  if (!wallet.address) {
    return (
      <button
        type="button"
        disabled={wallet.connecting}
        onClick={wallet.connect}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800/90 px-3 py-2 text-xs font-semibold text-white transition hover:border-emerald-400 hover:bg-slate-800"
      >
        <Wallet className="h-3.5 w-3.5 text-emerald-400" />
        <span>{wallet.connecting ? "Connecting..." : "Connect Wallet"}</span>
      </button>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/90 px-2.5 py-1.5 text-xs text-slate-100">
      {wallet.isWrongNetwork ? (
        <button
          type="button"
          onClick={wallet.switchToSepolia}
          className="inline-flex items-center gap-1 rounded bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-red-700"
        >
          <AlertTriangle className="h-3 w-3" /> Switch to Sepolia
        </button>
      ) : (
        <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-white ${primaryBg}`}>
          Sepolia
        </span>
      )}
      <span className="font-mono text-[11px]">
        {wallet.address.slice(0, 6)}…{wallet.address.slice(-4)}
      </span>
      {wallet.tokenBalance !== null && !wallet.isWrongNetwork && (
        <span className="hidden rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[11px] font-bold text-emerald-300 xl:inline">
          {wallet.tokenBalance} {wallet.tokenSymbol}
        </span>
      )}
      <button
        type="button"
        title="Copy wallet address"
        onClick={() => {
          navigator.clipboard.writeText(wallet.address);
          setCopied(true);
          setTimeout(() => setCopied(false), 1200);
        }}
        className="rounded p-0.5 text-slate-400 hover:text-white"
      >
        {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
      </button>
      <button type="button" title="Refresh balance" onClick={wallet.refresh} className="rounded p-0.5 text-slate-400 hover:text-white">
        <RefreshCw className="h-3 w-3" />
      </button>
      <button type="button" title="Disconnect wallet" onClick={wallet.disconnect} className="rounded p-0.5 text-slate-400 hover:text-red-400">
        <LogOut className="h-3 w-3" />
      </button>
    </div>
  );
}

