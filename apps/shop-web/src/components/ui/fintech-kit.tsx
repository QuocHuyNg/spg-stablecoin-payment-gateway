"use client";

import React from "react";
import { CheckCircle2, Clock, Info, Loader2, ShieldAlert, XCircle } from "lucide-react";

type BadgeTone = "success" | "warning" | "danger" | "info" | "neutral";

const STATUS_MAP: Record<string, { label: string; tone: BadgeTone }> = {
  PENDING_PAYMENT: { label: "Pending Payment", tone: "warning" },
  AWAITING_FULFILLMENT: { label: "Awaiting Fulfillment", tone: "success" },
  PREPARING: { label: "Preparing", tone: "info" },
  DELIVERED: { label: "Delivered", tone: "success" },
  CANCEL_REQUESTED: { label: "Cancel Requested", tone: "warning" },
  CANCELLED: { label: "Cancelled", tone: "danger" },
  EXPIRED: { label: "Expired", tone: "danger" },
  UNDERPAID: { label: "Underpaid", tone: "warning" },
  CONFIRMING: { label: "Confirming", tone: "warning" },
  PAID: { label: "Paid", tone: "success" },
  NEEDS_RECONCILIATION: { label: "Needs Reconciliation", tone: "danger" },
  AWAITING_ADDRESS: { label: "Awaiting Address", tone: "warning" },
  PENDING_APPROVAL: { label: "Pending Approval", tone: "warning" },
  AWAITING_FUNDS: { label: "Awaiting Funds", tone: "warning" },
  AWAITING_GAS: { label: "Awaiting ETH Gas", tone: "warning" },
  TX_SENT: { label: "Tx Sent", tone: "info" },
  COMPLETED: { label: "Completed", tone: "success" },
  REJECTED: { label: "Rejected", tone: "danger" },
};

const TONE_CLASSES: Record<BadgeTone, string> = {
  success: "bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]",
  warning: "bg-[#FEF3C7] text-[#B45309] border-[#FCD34D]",
  danger: "bg-[#FEE2E2] text-[#B91C1C] border-[#FCA5A5]",
  info: "bg-sky-50 text-sky-700 border-sky-200",
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
};

export function StatusBadge({ status }: { status: string }) {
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
    <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold ${TONE_CLASSES[meta.tone]}`}>
      <Icon className="h-3.5 w-3.5" />
      {meta.label}
    </span>
  );
}

export function TestnetNotice() {
  return null;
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
  variant?: "primary" | "secondary" | "warning" | "danger";
}) {
  const styles = {
    primary: "bg-[#0F766E] text-white hover:bg-[#115E59]",
    secondary: "bg-white text-slate-800 border border-slate-300 hover:bg-slate-50",
    warning: "bg-[#B45309] text-white hover:bg-amber-800",
    danger: "bg-[#B91C1C] text-white hover:bg-red-800",
  };
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={`inline-flex min-h-[38px] items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition disabled:opacity-50 ${styles[variant]} ${className}`}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

