"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Info,
  Loader2,
  Lock,
  ShieldAlert,
  X,
  XCircle,
} from "lucide-react";

type BadgeTone = "success" | "warning" | "danger" | "info" | "neutral";

const STATUS_MAP: Record<string, { label: string; tone: BadgeTone }> = {
  // Order
  PENDING_PAYMENT: { label: "Pending Payment", tone: "warning" },
  AWAITING_FULFILLMENT: { label: "Awaiting Fulfillment", tone: "success" },
  PREPARING: { label: "Preparing", tone: "info" },
  DELIVERED: { label: "Delivered", tone: "success" },
  CANCEL_REQUESTED: { label: "Cancel Requested", tone: "warning" },
  CANCELLED: { label: "Cancelled", tone: "danger" },
  // Invoice
  UNDERPAID: { label: "Underpaid (Active)", tone: "warning" },
  CONFIRMING: { label: "Confirming", tone: "warning" },
  PAID: { label: "Paid", tone: "success" },
  EXPIRED: { label: "Expired", tone: "danger" },
  NEEDS_RECONCILIATION: { label: "Needs Reconciliation", tone: "danger" },
  // Sweep
  PENDING: { label: "Pending", tone: "neutral" },
  AWAITING_GAS: { label: "Awaiting ETH Gas", tone: "warning" },
  TX_SENT: { label: "Tx Sent", tone: "info" },
  COMPLETED: { label: "Completed", tone: "success" },
  FAILED_MANUAL: { label: "Manual Review", tone: "danger" },
  // Refund
  AWAITING_ADDRESS: { label: "Awaiting Address", tone: "warning" },
  PENDING_APPROVAL: { label: "Pending Approval", tone: "warning" },
  AWAITING_FUNDS: { label: "Awaiting Funds", tone: "warning" },
  REJECTED: { label: "Rejected", tone: "danger" },
  // Webhook
  SENDING: { label: "Sending", tone: "info" },
  RETRY_SCHEDULED: { label: "Retry Scheduled", tone: "warning" },
  SUCCEEDED: { label: "Succeeded", tone: "success" },
  EXHAUSTED: { label: "Exhausted (5/5)", tone: "danger" },
  // Transfer
  DETECTED: { label: "Detected", tone: "info" },
  CONFIRMED: { label: "40/40 Confirmed", tone: "success" },
  REORG_DROPPED: { label: "Reorg Dropped", tone: "danger" },
  // User / Merchant
  ACTIVE: { label: "Active", tone: "success" },
  LOCKED: { label: "Locked", tone: "danger" },
  SUSPENDED: { label: "Suspended", tone: "danger" },
};

const TONE_CLASSES: Record<BadgeTone, string> = {
  success: "bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]",
  warning: "bg-[#FEF3C7] text-[#B45309] border-[#FCD34D]",
  danger: "bg-[#FEE2E2] text-[#B91C1C] border-[#FCA5A5]",
  info: "bg-sky-50 text-sky-700 border-sky-200",
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
};

export function StatusBadge({ status, prefix }: { status: string; prefix?: string }) {
  const meta = STATUS_MAP[status] || { label: status, tone: "neutral" as BadgeTone };
  const Icon =
    meta.tone === "success"
      ? CheckCircle2
      : meta.tone === "warning"
        ? Clock
        : meta.tone === "danger"
          ? XCircle
          : Info;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${TONE_CLASSES[meta.tone]}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {prefix ? `${prefix}: ${meta.label}` : meta.label}
    </span>
  );
}

export function MoneyDisplay({
  amount,
  unit = process.env.NEXT_PUBLIC_TOKEN_SYMBOL || "tUSDP",
  className = "",
}: {
  amount: string | number;
  unit?: string;
  className?: string;
}) {
  const numStr = String(amount ?? "0");
  // Trim trailing zeros after decimal point for readability while preserving full precision
  const formatted = numStr.includes(".") ? numStr.replace(/\.?0+$/, "") || "0" : numStr;
  return (
    <span className={`tabular-nums font-semibold tracking-tight ${className}`}>
      {formatted} <span className="text-xs font-medium text-slate-500">{unit}</span>
    </span>
  );
}

export function AddressField({
  address,
  explorerBaseUrl,
  type = "address",
  locked = false,
  full = false,
}: {
  address?: string | null;
  explorerBaseUrl?: string;
  type?: "address" | "tx";
  locked?: boolean;
  full?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  if (!address) return <span className="text-xs text-slate-400">—</span>;

  const display = full || address.length <= 16 ? address : `${address.slice(0, 8)}…${address.slice(-6)}`;

  function handleCopy() {
    navigator.clipboard.writeText(address || "");
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-xs text-slate-800">
      {locked && <Lock className="h-3 w-3 text-amber-600" aria-label="Locked" />}
      <span title={address}>{display}</span>
      <button
        type="button"
        onClick={handleCopy}
        title="Copy full address"
        className="rounded p-0.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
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

export function Countdown({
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
          Window closed — Waiting for 40 confirmations on timely transfer
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
        <AlertTriangle className="h-3.5 w-3.5" />
        Expired (evaluated by block timestamp)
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

export function AsyncButton({
  loading,
  children,
  variant = "primary",
  className = "",
  disabled,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  loading?: boolean;
  variant?: "primary" | "secondary" | "danger" | "warning";
}) {
  const styles = {
    primary: "bg-[#0F766E] text-white hover:bg-[#115E59] focus:ring-[#0F766E]",
    secondary: "bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 focus:ring-slate-400",
    danger: "bg-[#B91C1C] text-white hover:bg-red-800 focus:ring-red-600",
    warning: "bg-[#B45309] text-white hover:bg-amber-800 focus:ring-amber-600",
  };
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={`inline-flex min-h-[38px] items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export function TestnetNotice() {
  return null;
}

export function ConfirmDialog({
  open,
  title,
  description,
  details,
  confirmLabel = "Confirm",
  tone = "primary",
  loading = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  details?: Array<{ label: string; value: string }>;
  confirmLabel?: string;
  tone?: "primary" | "danger" | "warning";
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
          <button onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-2 text-sm text-slate-600">{description}</p>
        {details && details.length > 0 && (
          <div className="mt-4 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
            {details.map((d) => (
              <div key={d.label} className="flex justify-between gap-3">
                <span className="text-slate-500">{d.label}:</span>
                <span className="font-mono font-semibold text-slate-900 text-right break-all">{d.value}</span>
              </div>
            ))}
          </div>
        )}
        <div className="mt-6 flex justify-end gap-2.5">
          <AsyncButton variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </AsyncButton>
          <AsyncButton variant={tone} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </AsyncButton>
        </div>
      </div>
    </div>
  );
}

export function DetailDrawer({
  open,
  title,
  subtitle,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

