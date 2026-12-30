"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { createWalletClient, custom, parseUnits } from "viem";
import { sepolia } from "viem/chains";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Lock,
  RefreshCw,
  ShieldCheck,
  Wifi,
  WifiOff,
} from "lucide-react";
import { AsyncButton, StatusBadge } from "./ui/fintech-kit";
import type { useCustomerWallet } from "./wallet-connect-pill";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

const ERC20_TRANSFER_ABI = [
  {
    name: "transfer",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "to", type: "address" },
      { name: "value", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
] as const;

const REFUND_STEPS = [
  { key: "VERIFY", label: "Shop Verified" },
  { key: "AWAITING_ADDRESS", label: "Enter Wallet" },
  { key: "PENDING_APPROVAL", label: "Pending Approval" },
  { key: "EXECUTING", label: "Executing" },
  { key: "COMPLETED", label: "Completed" },
];

function refundStepIndex(status: string): number {
  if (status === "AWAITING_ADDRESS") return 1;
  if (status === "PENDING_APPROVAL") return 2;
  if (["AWAITING_FUNDS", "AWAITING_GAS", "TX_SENT"].includes(status)) return 3;
  if (status === "COMPLETED") return 4;
  return 0;
}

function formatMoney(amount: string | number): string {
  const numStr = String(amount ?? "0");
  return numStr.includes(".") ? numStr.replace(/\.?0+$/, "") || "0" : numStr;
}

function formatStatusLabel(status: string): string {
  return String(status || "")
    .toLowerCase()
    .split("_")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ");
}

function InlineCountdown({
  expiresAt,
  hasConfirmingTransfer = false,
}: {
  expiresAt: string;
  hasConfirmingTransfer?: boolean;
}) {
  const [remainSec, setRemainSec] = useState(() =>
    Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000)
  );

  useEffect(() => {
    const t = setInterval(() => {
      setRemainSec(Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
    }, 1000);
    return () => clearInterval(t);
  }, [expiresAt]);

  if (remainSec <= 0) {
    if (hasConfirmingTransfer) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
          <Clock className="h-3.5 w-3.5" />
          Window closed — Waiting for 40 confirmations
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
        <AlertTriangle className="h-3.5 w-3.5" />
        Expired (evaluated by block time)
      </span>
    );
  }

  const mins = Math.floor(remainSec / 60);
  const secs = remainSec % 60;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1 font-mono text-xs font-bold text-[#0F766E] tabular-nums">
      <Clock className="h-3.5 w-3.5" />
      {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")} left
    </span>
  );
}

function CopyExplorerAddr({
  address,
  explorerBaseUrl,
  type = "address",
  full = false,
  locked = false,
}: {
  address?: string | null;
  explorerBaseUrl?: string;
  type?: "address" | "tx";
  full?: boolean;
  locked?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  if (!address) return <span className="text-xs text-slate-400">—</span>;
  const display = full || address.length <= 16 ? address : `${address.slice(0, 8)}…${address.slice(-6)}`;

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-xs text-slate-800">
      {locked && <Lock className="h-3 w-3 text-amber-600" />}
      <span title={address} className="break-all">
        {display}
      </span>
      <button
        type="button"
        onClick={() => {
          navigator.clipboard.writeText(address);
          setCopied(true);
          setTimeout(() => setCopied(false), 1200);
        }}
        title="Copy"
        className="rounded p-0.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
      >
        {copied ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <Copy className="h-3.5 w-3.5" />}
      </button>
      {explorerBaseUrl && (
        <a
          href={`${explorerBaseUrl}/${type}/${address}`}
          target="_blank"
          rel="noreferrer"
          title="View on Sepolia Etherscan"
          className="rounded p-0.5 text-[#0F766E] hover:bg-teal-50"
        >
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
    </span>
  );
}

export function EmbeddedCheckoutView({
  invoiceCode,
  accessToken,
  wallet,
  primaryBg,
  primaryHover,
  onBackToOrders,
  onInvoiceChanged,
}: {
  invoiceCode: string;
  accessToken: string;
  wallet: ReturnType<typeof useCustomerWallet>;
  primaryBg: string;
  primaryHover: string;
  onBackToOrders: () => void;
  onInvoiceChanged: (newInvoiceCode: string) => void;
}) {
  const [invoice, setInvoice] = useState<any>(null);
  const [sseConnected, setSseConnected] = useState(true);
  const [paying, setPaying] = useState(false);
  const [checking, setChecking] = useState(false);
  const [copiedAmount, setCopiedAmount] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [pendingTxHash, setPendingTxHash] = useState<string | null>(null);
  const [refundAddrInputs, setRefundAddrInputs] = useState<Record<string, string>>({});
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err" | "warn"; text: string } | null>(null);

  async function fetchInvoice(manual = false) {
    if (manual) setChecking(true);
    try {
      const res = await fetch(`${API_URL}/api/v1/checkout/invoices/${invoiceCode}`);
      if (res.ok) {
        const data = await res.json();
        setInvoice(data);
        if (manual) {
          setStatusMsg({
            type: "ok",
            text: `Invoice synced: ${formatStatusLabel(data.status)} (${formatMoney(data.amountReceivedTotal)} ${data.tokenSymbol || "tUSDP"} detected).`,
          });
        }
      }
    } finally {
      if (manual) setChecking(false);
    }
  }

  useEffect(() => {
    setInvoice(null);
    setStatusMsg(null);
    try {
      const savedTx = localStorage.getItem(`spg_pending_tx_${invoiceCode}`);
      setPendingTxHash(savedTx || null);
    } catch {
      setPendingTxHash(null);
    }
    fetchInvoice().catch(() => {});
    const es = new EventSource(`${API_URL}/api/v1/checkout/invoices/${invoiceCode}/stream`);
    es.onopen = () => {
      setSseConnected(true);
      fetchInvoice().catch(() => {});
    };
    es.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(ev.data);
        if (!parsed.error) setInvoice(parsed);
        setSseConnected(true);
      } catch {}
    };
    es.onerror = () => setSseConnected(false);
    return () => es.close();
  }, [invoiceCode]);

  async function getShopReturnToken(): Promise<string | null> {
    if (!invoice?.orderId || !invoice?.order?.merchantOrderCode) return null;
    const res = await fetch("/api/return-token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: invoice.orderId,
        merchantOrderCode: invoice.order.merchantOrderCode,
        accessToken,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.returnToken) {
      setStatusMsg({ type: "err", text: data.error || "Unable to verify customer session." });
      return null;
    }
    return data.returnToken;
  }

  async function payWithConnectedWallet() {
    const eth = typeof window !== "undefined" ? (window as any).ethereum : null;
    if (!eth) {
      setStatusMsg({ type: "err", text: "MetaMask was not detected. You can scan the QR code to transfer manually." });
      return;
    }
    setPaying(true);
    setStatusMsg(null);
    try {
      let account = wallet.address;
      if (!account) {
        await wallet.connect();
        const accs: string[] = await eth.request({ method: "eth_accounts" });
        account = accs?.[0] || "";
      }
      if (!account) {
        setStatusMsg({ type: "warn", text: "Please connect your MetaMask wallet before paying." });
        return;
      }

      const cidHex: string = await eth.request({ method: "eth_chainId" });
      const cid = parseInt(cidHex, 16);
      const expectedChainId = invoice.chainId || sepolia.id;
      if (cid !== expectedChainId) {
        await wallet.switchToSepolia();
        const recheck = parseInt(await eth.request({ method: "eth_chainId" }), 16);
        if (recheck !== expectedChainId) {
          setStatusMsg({ type: "warn", text: "Please switch your wallet network to Ethereum Sepolia first." });
          return;
        }
      }

      const remainToDetect = invoice.amountRemainingToDetect ?? invoice.amountRemaining;
      const amountToPay = Number(remainToDetect) > 0 ? String(remainToDetect) : String(invoice.amountExpected);
      const client = createWalletClient({ chain: sepolia, transport: custom(eth) });
      const hash = await client.writeContract({
        address: invoice.tokenContract as `0x${string}`,
        abi: ERC20_TRANSFER_ABI,
        functionName: "transfer",
        args: [invoice.depositAddress as `0x${string}`, parseUnits(amountToPay, invoice.tokenDecimals || 6)],
        account: account as `0x${string}`,
      });

      setPendingTxHash(hash);
      try {
        localStorage.setItem(`spg_pending_tx_${invoiceCode}`, hash);
      } catch {}

      setStatusMsg({
        type: "ok",
        text: `Transaction ${hash.slice(0, 12)}… broadcasted to Sepolia. Waiting for block inclusion & ${invoice.confirmationsRequired} confirmations.`,
      });
      wallet.refresh();
    } catch (err: any) {
      setStatusMsg({
        type: "warn",
        text: err.code === 4001 ? "Signature cancelled in MetaMask. Your invoice remains active." : `Wallet error: ${err.shortMessage || err.message}`,
      });
    } finally {
      setPaying(false);
    }
  }

  async function submitRefundAddress(refundCode: string) {
    const addr = (refundAddrInputs[refundCode] || "").trim();
    const returnToken = await getShopReturnToken();
    if (!returnToken) return;
    const res = await fetch(`${API_URL}/api/v1/refunds/${refundCode}/recipient-address`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ returnToken, recipientAddress: addr }),
    });
    const data = await res.json();
    setStatusMsg(
      res.ok
        ? { type: "ok", text: `Saved refund recipient wallet for ${refundCode}. You may update it until Merchant Owner approval.` }
        : { type: "err", text: data.message || "Failed to save refund wallet address" }
    );
    await fetchInvoice();
  }

  async function confirmCancelOrder() {
    setCancelling(true);
    try {
      const returnToken = await getShopReturnToken();
      if (!returnToken) return;
      const res = await fetch(`${API_URL}/api/v1/orders/${invoice.orderId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ returnToken }),
      });
      const data = await res.json();
      setStatusMsg(
        res.ok
          ? {
              type: "ok",
              text: data.cancelledImmediately
                ? "Order cancelled immediately and payment window closed."
                : "Cancellation submitted for Merchant Owner refund approval (sweep has been placed on hold).",
            }
          : { type: "err", text: data.message || "Unable to cancel order" }
      );
      await fetchInvoice();
    } finally {
      setCancelling(false);
      setCancelConfirmOpen(false);
    }
  }

  async function retryExpiredInvoice() {
    setRetrying(true);
    try {
      const returnToken = await getShopReturnToken();
      if (!returnToken) return;
      const res = await fetch(`${API_URL}/api/v1/orders/${invoice.orderId}/retry-invoice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ returnToken }),
      });
      const data = await res.json();
      if (res.ok && data.invoice?.invoiceCode) {
        onInvoiceChanged(data.invoice.invoiceCode);
      } else {
        setStatusMsg({ type: "err", text: data.message || "Unable to create a new payment invoice." });
      }
    } finally {
      setRetrying(false);
    }
  }

  if (!invoice) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12 text-center text-sm text-slate-500">
        Loading invoice payment details for {invoiceCode}...
      </main>
    );
  }

  const tokenSym = invoice.tokenSymbol || wallet.tokenSymbol || "tUSDP";
  const decimals = invoice.tokenDecimals || 6;
  const expectedChainId = invoice.chainId || sepolia.id;
  const remainingToDetectStr = invoice.amountRemainingToDetect ?? invoice.amountRemaining;
  const remainingToDetectNum = Number(remainingToDetectStr);
  const amountDueNow = remainingToDetectNum > 0 ? remainingToDetectStr : "0";
  const baseUnitsForQr = (() => {
    try {
      return parseUnits(String(amountDueNow), decimals).toString();
    } catch {
      return "0";
    }
  })();
  const qrValue = `ethereum:${invoice.tokenContract}@${expectedChainId}/transfer?address=${invoice.depositAddress}&uint256=${baseUnitsForQr}`;
  const hasConfirmingTransfer = (invoice.transfers || []).some((t: any) => t.status === "CONFIRMING");
  const isPaid = invoice.status === "PAID";
  const canPayNow = ["PENDING_PAYMENT", "UNDERPAID", "CONFIRMING"].includes(invoice.status);
  const canRetryExpired = invoice.status === "EXPIRED" && Number(invoice.amountReceivedTotal) === 0;
  const pendingTxAlreadyDetected = Boolean(
    pendingTxHash &&
      (invoice.transfers || []).some((t: any) => String(t.txHash || "").toLowerCase() === pendingTxHash.toLowerCase())
  );
  const hasUnindexedPendingTx = Boolean(pendingTxHash && !pendingTxAlreadyDetected && canPayNow);
  const hasDetectedFunds = Number(invoice.amountReceivedTotal) > 0;

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-5">
      {/* Embedded Checkout Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToOrders}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> My Orders
          </button>
          <div>
            <div className="text-sm font-bold text-slate-900">
              Checkout • Order {invoice.order?.merchantOrderCode}
            </div>
            <div className="font-mono text-[11px] text-slate-500">Invoice: {invoice.invoiceCode}</div>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              sseConnected ? "bg-emerald-50 text-[#15803D]" : "bg-amber-50 text-amber-700"
            }`}
          >
            {sseConnected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {sseConnected ? "SSE Live" : "Reconnecting..."}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Payment Card */}
        <section className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">Stablecoin Payment</h2>
                <StatusBadge status={invoice.status} />
              </div>
              {!isPaid && <InlineCountdown expiresAt={invoice.expiresAt} hasConfirmingTransfer={hasConfirmingTransfer} />}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div>
                <div className="text-xs text-slate-500">Total Expected</div>
                <div className="mt-1 font-mono text-xl font-extrabold text-slate-900 tabular-nums">
                  {formatMoney(invoice.amountExpected)} <span className="text-xs font-medium text-slate-500">{tokenSym}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-500">Remaining to Send</div>
                <div className="mt-1 flex items-center justify-end gap-1.5 font-mono text-xl font-extrabold text-[#0F766E] tabular-nums">
                  <span>{formatMoney(amountDueNow)}</span>
                  <span className="text-xs font-medium text-slate-500">{tokenSym}</span>
                  {Number(amountDueNow) > 0 && (
                    <button
                      type="button"
                      title="Copy exact remaining amount"
                      onClick={() => {
                        navigator.clipboard.writeText(String(amountDueNow));
                        setCopiedAmount(true);
                        setTimeout(() => setCopiedAmount(false), 1200);
                      }}
                      className="rounded border border-slate-200 bg-white p-1 text-slate-500 hover:text-slate-900"
                    >
                      {copiedAmount ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  )}
                </div>
                {Number(amountDueNow) === 0 && Number(invoice.amountRemaining) > 0 && (
                  <div className="mt-0.5 text-[10px] font-semibold text-amber-700">Confirming on-chain</div>
                )}
              </div>
              <div className="border-t border-slate-200 pt-2.5">
                <div className="text-[11px] text-slate-500">Detected On-Chain</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-amber-700 tabular-nums">
                  {formatMoney(invoice.amountReceivedTotal)} {tokenSym}
                </div>
              </div>
              <div className="border-t border-slate-200 pt-2.5 text-right">
                <div className="text-[11px] text-slate-500">Confirmed ({invoice.confirmationsRequired} blocks)</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-[#15803D] tabular-nums">
                  {formatMoney(invoice.amountConfirmedOntime)} {tokenSym}
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Dedicated Deposit Address (HD BIP44 — Sepolia)</span>
                <span className="font-mono text-[11px] text-slate-400">{tokenSym}</span>
              </div>
              <CopyExplorerAddr address={invoice.depositAddress} explorerBaseUrl={invoice.explorerBaseUrl} full />
            </div>

            {wallet.isWrongNetwork && !isPaid && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
                <div className="flex items-center gap-2 font-bold">
                  <AlertTriangle className="h-4 w-4" /> MetaMask is on the wrong network (Ethereum Sepolia required)
                </div>
                <AsyncButton variant="danger" onClick={wallet.switchToSepolia} className="mt-2.5 w-full">
                  Switch to Ethereum Sepolia
                </AsyncButton>
              </div>
            )}

            {hasUnindexedPendingTx && (
              <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50 p-3.5 text-xs text-[#0F766E] space-y-2">
                <div className="flex items-center justify-between gap-2 font-bold">
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4" /> Payment Broadcasted — Detecting On-Chain
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingTxHash(null);
                      try {
                        localStorage.removeItem(`spg_pending_tx_${invoiceCode}`);
                      } catch {}
                    }}
                    className="text-[11px] font-semibold underline hover:text-teal-900"
                  >
                    Send another?
                  </button>
                </div>
                <p className="text-slate-700">
                  Do not pay again while Sepolia includes your transaction. It will appear in the confirmation tracker automatically.
                </p>
                <CopyExplorerAddr address={pendingTxHash} explorerBaseUrl={invoice.explorerBaseUrl} type="tx" />
              </div>
            )}

            {canPayNow && (
              <>
                {remainingToDetectNum > 0 && !hasUnindexedPendingTx && (
                  <div className="mt-4 flex flex-col items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row">
                    <div className="rounded-lg bg-white p-2 shadow-xs">
                      <QRCodeSVG value={qrValue} size={112} />
                    </div>
                    <div className="text-xs leading-relaxed text-slate-600">
                      <div className="font-bold text-slate-900">
                        Scan EIP-681 QR: {amountDueNow} {tokenSym}
                      </div>
                      <p className="mt-1">
                        Your connected Shop wallet signs directly here without switching tabs or reconnecting.
                      </p>
                    </div>
                  </div>
                )}

                <div className="mt-4 space-y-2">
                  <AsyncButton
                    loading={paying}
                    disabled={wallet.isWrongNetwork || remainingToDetectNum <= 0 || hasUnindexedPendingTx}
                    onClick={payWithConnectedWallet}
                    className={`w-full py-3 ${primaryBg} ${primaryHover}`}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {hasUnindexedPendingTx
                      ? "Transaction Broadcasted — Waiting for On-Chain Detection…"
                      : remainingToDetectNum <= 0
                        ? `Full ${formatMoney(invoice.amountExpected)} ${tokenSym} detected — Waiting for ${invoice.confirmationsRequired} confirmations`
                        : wallet.address
                          ? `Sign & Pay ${amountDueNow} ${tokenSym} (${wallet.address.slice(0, 6)}…${wallet.address.slice(-4)})`
                          : `Connect Wallet & Pay ${amountDueNow} ${tokenSym}`}
                  </AsyncButton>

                  <AsyncButton
                    variant="secondary"
                    loading={checking}
                    onClick={() => fetchInvoice(true)}
                    className="w-full text-xs"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> I&apos;ve Paid — Check Status Now
                  </AsyncButton>
                </div>
              </>
            )}

            {canRetryExpired && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 space-y-2.5">
                <div className="font-bold">The 15-minute payment window expired with no detected transfers.</div>
                <AsyncButton loading={retrying} onClick={retryExpiredInvoice} className="w-full">
                  Create New Payment Attempt
                </AsyncButton>
              </div>
            )}

            {isPaid && (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-[#DCFCE7] p-4 text-sm text-[#15803D] space-y-3">
                <div>
                  <div className="flex items-center gap-2 font-bold">
                    <CheckCircle2 className="h-5 w-5" /> Payment Confirmed ({invoice.confirmationsRequired}/{invoice.confirmationsRequired} confirmations)!
                  </div>
                  <p className="mt-1 text-xs">Order has moved to <strong>Awaiting Fulfillment</strong>.</p>
                </div>
                <AsyncButton variant="secondary" onClick={onBackToOrders} className="w-full text-xs">
                  <ArrowLeft className="h-3.5 w-3.5" /> Back to My Orders
                </AsyncButton>
              </div>
            )}

            {["CANCELLED", "NEEDS_RECONCILIATION"].includes(invoice.status) && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-800">
                {invoice.status === "CANCELLED"
                  ? "This invoice is cancelled — please do not send additional tokens to this address."
                  : "Invoice requires reconciliation — awaiting Merchant Owner review."}
              </div>
            )}

            {statusMsg && (
              <div
                className={`mt-3 rounded-lg border px-3 py-2 text-xs font-medium ${
                  statusMsg.type === "ok"
                    ? "border-teal-200 bg-teal-50 text-[#0F766E]"
                    : statusMsg.type === "warn"
                      ? "border-amber-200 bg-amber-50 text-amber-800"
                      : "border-red-200 bg-red-50 text-red-700"
                }`}
              >
                {statusMsg.text}
              </div>
            )}
          </div>
        </section>

        {/* Right: On-chain Transfers + Refund/Cancel */}
        <section className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Confirmation Progress on Ethereum Sepolia ({invoice.confirmationsRequired} blocks)
                </h3>
                <p className="text-xs text-slate-500">Automatically updated every block via SSE.</p>
              </div>
              <button
                onClick={() => fetchInvoice(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Refresh
              </button>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 uppercase tracking-wider text-slate-500">
                    <th className="px-3 py-2.5">TxHash</th>
                    <th className="px-3 py-2.5">Block</th>
                    <th className="px-3 py-2.5 text-right">Amount</th>
                    <th className="px-3 py-2.5">Progress</th>
                    <th className="px-3 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(invoice.transfers || []).length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                        No {tokenSym} transfers detected for this invoice address yet.
                      </td>
                    </tr>
                  ) : (
                    invoice.transfers.map((t: any) => {
                      const pct = Math.min(100, Math.round((t.confirmationsCount / invoice.confirmationsRequired) * 100));
                      return (
                        <tr key={t.id}>
                          <td className="px-3 py-3">
                            <CopyExplorerAddr address={t.txHash} explorerBaseUrl={invoice.explorerBaseUrl} type="tx" />
                          </td>
                          <td className="px-3 py-3 font-mono text-slate-600">
                            #{t.blockNumber}
                            {t.isLateTransfer && <span className="ml-1 font-sans font-bold text-red-600">(Late)</span>}
                          </td>
                          <td className="px-3 py-3 text-right font-mono font-bold">
                            {formatMoney(t.amount)} {tokenSym}
                          </td>
                          <td className="px-3 py-3">
                            <div className="font-mono font-bold">
                              {Math.min(t.confirmationsCount, invoice.confirmationsRequired)} / {invoice.confirmationsRequired}
                            </div>
                            <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-slate-200">
                              <div className="h-full rounded-full bg-[#0F766E]" style={{ width: `${pct}%` }} />
                            </div>
                          </td>
                          <td className="px-3 py-3"><StatusBadge status={t.status} /></td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Embedded Refund & Cancel */}
          <div className="rounded-2xl border border-amber-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {hasDetectedFunds || (invoice.refundRequests || []).length > 0
                    ? "Order Cancellation & Refunds"
                    : "Order Cancellation"}
                </h3>
                <p className="text-xs text-slate-500">
                  {hasDetectedFunds
                    ? "Verified via your signed-in Shop session — cancelling will hold sweeping and initiate a refund."
                    : "No funds detected yet — cancelling will close this invoice immediately."}
                </p>
              </div>
              {["PENDING_PAYMENT", "AWAITING_FULFILLMENT"].includes(invoice.order?.status) && (
                <AsyncButton variant="danger" onClick={() => setCancelConfirmOpen(true)} className="text-xs">
                  {hasDetectedFunds ? "Request Cancellation & Refund" : "Cancel Order"}
                </AsyncButton>
              )}
            </div>

            {cancelConfirmOpen && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900 space-y-3">
                <div className="font-bold">Confirm cancellation for order {invoice.order?.merchantOrderCode}?</div>
                <p>
                  {Number(invoice.amountReceivedTotal) > 0
                    ? "Funds already detected: cancellation will hold sweeping and queue a refund for Merchant Owner approval."
                    : "No funds detected yet: order will be cancelled immediately."}
                </p>
                <div className="flex gap-2">
                  <AsyncButton variant="secondary" onClick={() => setCancelConfirmOpen(false)} className="text-xs">
                    Close
                  </AsyncButton>
                  <AsyncButton variant="danger" loading={cancelling} onClick={confirmCancelOrder} className="text-xs">
                    Confirm Cancellation
                  </AsyncButton>
                </div>
              </div>
            )}

            {(invoice.refundRequests || []).length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">
                No refund requests exist for this invoice yet.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {invoice.refundRequests.map((rf: any) => {
                  const curStep = refundStepIndex(rf.status);
                  return (
                    <div key={rf.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-mono text-sm font-bold text-slate-900">
                          {rf.refundCode} • {formatMoney(rf.amountRefund)} {tokenSym}
                        </div>
                        <StatusBadge status={rf.status} />
                      </div>
                      <div className="flex flex-wrap gap-3 text-xs text-slate-600">
                        <span>Reason: <strong>{rf.reasonType}</strong></span>
                        <span>
                          Source: <strong>{rf.sourceWalletType === "INVOICE_WALLET" ? "Invoice Wallet" : "Shop Refund Wallet"}</strong>
                        </span>
                      </div>
                      <div className="grid grid-cols-5 gap-1">
                        {REFUND_STEPS.map((st, idx) => (
                          <div key={st.key} className="text-center">
                            <div className={`h-1.5 rounded-full ${idx <= curStep ? "bg-[#0F766E]" : "bg-slate-200"}`} />
                            <div className={`mt-1 text-[10px] font-semibold ${idx <= curStep ? "text-[#0F766E]" : "text-slate-400"}`}>
                              {st.label}
                            </div>
                          </div>
                        ))}
                      </div>
                      {rf.addressLocked ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3 text-xs">
                          <span className="font-semibold text-slate-700">Refund Recipient Wallet (locked after approval):</span>
                          <CopyExplorerAddr address={rf.recipientAddress} explorerBaseUrl={invoice.explorerBaseUrl} locked />
                        </div>
                      ) : (
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <input
                            placeholder={rf.recipientAddress || wallet.address || "Enter refund recipient wallet (0x...)"}
                            value={refundAddrInputs[rf.refundCode] ?? ""}
                            onChange={(e) =>
                              setRefundAddrInputs((prev) => ({ ...prev, [rf.refundCode]: e.target.value }))
                            }
                            className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs"
                          />
                          <AsyncButton variant="warning" onClick={() => submitRefundAddress(rf.refundCode)} className="text-xs">
                            {rf.recipientAddress ? "Update Refund Wallet" : "Save Refund Wallet"}
                          </AsyncButton>
                        </div>
                      )}
                      {rf.refundTxHash && (
                        <div className="flex items-center justify-between text-xs text-slate-600">
                          <span>Refund TxHash:</span>
                          <CopyExplorerAddr address={rf.refundTxHash} explorerBaseUrl={invoice.explorerBaseUrl} type="tx" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
