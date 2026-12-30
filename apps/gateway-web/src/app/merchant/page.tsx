"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  Building2,
  Download,
  Eye,
  FileSpreadsheet,
  KeyRound,
  LayoutDashboard,
  LogOut,
  PackageCheck,
  RefreshCw,
  RotateCcw,
  Scale,
  Search,
  Send,
  Users,
  Webhook,
} from "lucide-react";
import {
  AddressField,
  AsyncButton,
  ConfirmDialog,
  DetailDrawer,
  MoneyDisplay,
  StatusBadge,
} from "../../components/ui/fintech-kit";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const EXPLORER = process.env.NEXT_PUBLIC_EXPLORER_URL || "https://sepolia.etherscan.io";
const TOKEN_SYMBOL = process.env.NEXT_PUBLIC_TOKEN_SYMBOL || "tUSDP";

type MerchantTab = "overview" | "reconcile" | "refunds" | "reports" | "staff-orders";

function exportCsvFile(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const csv = [
    headers.join(","),
    ...rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function MerchantDashboardPage() {
  const [token, setToken] = useState("");
  const [user, setUser] = useState<any>(null);
  const [email, setEmail] = useState("owner@shop-a.vn");
  const [password, setPassword] = useState("Owner@123");
  const [tab, setTab] = useState<MerchantTab>("overview");
  const [subTab05, setSubTab05] = useState<"recon" | "sweep" | "webhook">("recon");
  const [subTab06, setSubTab06] = useState<"refunds" | "staff">("refunds");

  const [summary, setSummary] = useState<any>(null);
  const [staff, setStaff] = useState<any[]>([]);
  const [ledgerReport, setLedgerReport] = useState<any>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [auditFilter, setAuditFilter] = useState("");

  const [invoiceFilter, setInvoiceFilter] = useState("ALL");
  const [invoiceSearch, setInvoiceSearch] = useState("");
  const [sweepFilter, setSweepFilter] = useState("ALL");
  const [refundFilter, setRefundFilter] = useState("ALL");
  const [staffOrderSearch, setStaffOrderSearch] = useState("");
  const [staffOrderFilter, setStaffOrderFilter] = useState("ALL");

  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [selectedWebhook, setSelectedWebhook] = useState<any>(null);
  const [sweepThresholdInput, setSweepThresholdInput] = useState("0");
  const [webhookUrlInput, setWebhookUrlInput] = useState("");
  const [newStaffEmail, setNewStaffEmail] = useState("");
  const [newStaffPassword, setNewStaffPassword] = useState("Staff@123");
  const [sandboxResult, setSandboxResult] = useState<any>(null);
  const [rotatedSecret, setRotatedSecret] = useState<any>(null);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Restore session across reload
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("spg_merchant_session");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.token && parsed?.user) {
          setToken(parsed.token);
          setUser(parsed.user);
          setTab(parsed.user.role === "MERCHANT_OWNER" ? "overview" : "staff-orders");
        }
      }
    } catch {}
  }, []);

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    details?: Array<{ label: string; value: string }>;
    tone?: "primary" | "danger" | "warning";
    confirmLabel?: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const isOwner = user?.role === "MERCHANT_OWNER";

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch(`${API_URL}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg({ type: "err", text: data.message || "Login failed" });
      return;
    }
    if (!["MERCHANT_OWNER", "MERCHANT_STAFF"].includes(data.user?.role)) {
      setMsg({ type: "err", text: "This account does not belong to Merchant Operations." });
      return;
    }
    setToken(data.accessToken);
    setUser(data.user);
    setTab(data.user.role === "MERCHANT_OWNER" ? "overview" : "staff-orders");
    try {
      sessionStorage.setItem("spg_merchant_session", JSON.stringify({ token: data.accessToken, user: data.user }));
    } catch {}
  }

  async function loadAll(jwt = token, role = user?.role) {
    if (!jwt) return;
    const headers = { Authorization: `Bearer ${jwt}` };
    const sumRes = await fetch(`${API_URL}/api/v1/merchant/dashboard/summary`, { headers });
    if (sumRes.ok) {
      const s = await sumRes.json();
      setSummary(s);
      setSweepThresholdInput(s.merchant?.sweepThreshold || "0");
      setWebhookUrlInput(s.merchant?.webhookUrl || "");
    } else {
      setMsg({ type: "err", text: `Failed to load dashboard data (HTTP ${sumRes.status}).` });
    }
    if (role === "MERCHANT_OWNER") {
      const [stRes, repRes, audRes] = await Promise.all([
        fetch(`${API_URL}/api/v1/merchant/staff`, { headers }),
        fetch(`${API_URL}/api/v1/merchant/reports/reconciliation`, { headers }),
        fetch(`${API_URL}/api/v1/merchant/audit-logs`, { headers }),
      ]);
      if (stRes.ok) setStaff(await stRes.json());
      if (repRes.ok) setLedgerReport(await repRes.json());
      if (audRes.ok) setAuditLogs(await audRes.json());
    }
  }

  useEffect(() => {
    if (token) loadAll(token, user?.role);
  }, [token]);

  async function callApi(url: string, method = "POST", body?: unknown, idempotencyKey?: string) {
    setBusy(true);
    setMsg(null);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      };
      if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;

      const res = await fetch(`${API_URL}${url}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });
      const text = await res.text();
      let data: any = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = { message: text || `HTTP ${res.status}` };
      }
      if (!res.ok) {
        setMsg({ type: "err", text: data.message || `Operation failed (HTTP ${res.status})` });
        return null;
      }
      setMsg({ type: "ok", text: "Operation completed and data refreshed." });
      await loadAll();
      return data;
    } catch (err: any) {
      setMsg({ type: "err", text: err?.message || "API connection error" });
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function forceAllPendingSweeps() {
    const pending = (summary?.sweeps || []).filter((sw: any) => sw.status === "PENDING");
    if (pending.length === 0) return;
    setBusy(true);
    setMsg(null);
    try {
      for (const sw of pending) {
        await fetch(`${API_URL}/api/v1/merchant/sweeps/${sw.id}/force`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
      }
      setMsg({ type: "ok", text: `Queued ${pending.length} pending sweep task(s) for immediate execution.` });
      await loadAll();
    } finally {
      setBusy(false);
    }
  }

  async function downloadCsv() {
    const res = await fetch(`${API_URL}/api/v1/merchant/reports/reconciliation?format=csv`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `spg-reconciliation-${summary?.merchant?.merchantCode || "shop"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!token) {
    return (
      <div className="relative min-h-screen overflow-hidden bg-[#0B1120] text-white flex flex-col">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(15,118,110,0.22),_transparent_58%)]"
        />
        <div className="relative z-10 flex flex-1 items-center justify-center p-6">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/90 p-8 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F766E] text-white shadow-sm ring-1 ring-teal-400/25">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white">Merchant Operations</h1>
                <p className="text-xs text-slate-400">Sign in as Shop Owner or Shop Staff</p>
              </div>
            </div>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300">Account Email</label>
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 py-2.5 text-sm text-white focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300">Password</label>
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type="password"
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 py-2.5 text-sm text-white focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>
              <AsyncButton type="submit" className="w-full py-2.5 cursor-pointer">
                Sign In to Merchant Portal
              </AsyncButton>
            </form>
            <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 text-xs text-slate-400 space-y-1">
              <div>Shop A Owner: <code className="font-mono text-teal-300">owner@shop-a.vn / Owner@123</code></div>
              <div>Shop A Staff: <code className="font-mono text-slate-300">staff@shop-a.vn / Staff@123</code></div>
            </div>
            {msg && <p className="mt-3 text-xs font-semibold text-red-400">{msg.text}</p>}
          </div>
        </div>
      </div>
    );
  }

  const m = summary?.metrics;
  const invoices = (summary?.invoices || []).filter((inv: any) => {
    const matchStatus =
      invoiceFilter === "ALL" ||
      (invoiceFilter === "AWAITING_SWEEP"
        ? inv.sweepTask && inv.sweepTask.status !== "COMPLETED"
        : inv.status === invoiceFilter);
    const q = invoiceSearch.trim().toLowerCase();
    const matchQ =
      !q ||
      (inv.invoiceCode || "").toLowerCase().includes(q) ||
      (inv.order?.merchantOrderCode || "").toLowerCase().includes(q) ||
      (inv.depositAddress || "").toLowerCase().includes(q);
    return matchStatus && matchQ;
  });

  const sweepsList = (summary?.sweeps || []).filter(
    (sw: any) => sweepFilter === "ALL" || sw.status === sweepFilter
  );

  const refundsList = (summary?.refunds || []).filter((rf: any) => {
    if (refundFilter === "ALL") return true;
    if (refundFilter === "EXECUTING") return ["AWAITING_FUNDS", "AWAITING_GAS", "TX_SENT"].includes(rf.status);
    return rf.status === refundFilter;
  });

  const staffOrders = (summary?.invoices || []).filter((inv: any) => {
    const matchSt = staffOrderFilter === "ALL" || inv.order?.status === staffOrderFilter;
    const q = staffOrderSearch.trim().toLowerCase();
    const matchQ =
      !q ||
      (inv.invoiceCode || "").toLowerCase().includes(q) ||
      (inv.order?.merchantOrderCode || "").toLowerCase().includes(q);
    return matchSt && matchQ;
  });

  const navItems: Array<{ id: MerchantTab; label: string; icon: any; ownerOnly?: boolean }> = isOwner
    ? [
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "reconcile", label: "Reconcile, Sweep & Webhook", icon: Scale },
        { id: "refunds", label: "Refunds & Staff", icon: Users },
        { id: "reports", label: "Ledger, Security & Audit", icon: FileSpreadsheet },
        { id: "staff-orders", label: "Order Fulfillment", icon: PackageCheck },
      ]
    : [{ id: "staff-orders", label: "Order & Invoice Lookup", icon: PackageCheck }];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <div className="flex flex-1">
        {/* Unified Sidebar (256px desktop) */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-800 bg-[#0B1120] text-slate-200 lg:flex">
          <div className="flex h-16 items-center gap-3 border-b border-slate-800/80 px-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F766E] text-white shadow-sm ring-1 ring-teal-400/25">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold tracking-tight text-white">{summary?.merchant?.merchantCode || "SHOP"}</div>
              <div className="truncate text-[11px] font-medium text-teal-400">{isOwner ? "Merchant Owner" : "Shop Staff"}</div>
            </div>
          </div>

          <div className="px-4 pt-4 pb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Merchant Operations
          </div>
          <nav className="flex-1 space-y-1 px-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                    active ? "bg-[#0F766E] text-white shadow-xs" : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="border-t border-slate-800/80 p-4 text-xs">
            <div className="truncate text-slate-400">{user?.email}</div>
            <button
              onClick={() => {
                setToken("");
                setUser(null);
                try {
                  sessionStorage.removeItem("spg_merchant_session");
                } catch {}
              }}
              className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-slate-400 transition-colors hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex flex-1 flex-col min-w-0">
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/95 px-6 backdrop-blur-xs">
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900">{summary?.merchant?.name || "Merchant Dashboard"}</h1>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>Fixed Treasury Wallet:</span>
                <AddressField address={summary?.merchant?.treasuryWalletAddress} explorerBaseUrl={EXPLORER} locked />
              </div>
            </div>
            <button
              onClick={() => loadAll()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
          </header>

          {/* Mobile Tabs */}
          <div className="flex gap-2 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 lg:hidden">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold ${
                  tab === item.id ? "bg-[#0F766E] text-white" : "bg-slate-100 text-slate-700"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <main className="flex-1 p-6 space-y-6">
            {msg && (
              <div
                className={`rounded-lg border px-4 py-2.5 text-xs font-semibold ${
                  msg.type === "ok"
                    ? "border-teal-200 bg-teal-50 text-[#0F766E]"
                    : "border-red-200 bg-red-50 text-red-700"
                }`}
              >
                {msg.text}
              </div>
            )}

            {/* TAB 1: UI-04 Overview (Owner Only) */}
            {tab === "overview" && isOwner && m && (
              <>
                {/* Row 1: Primary Revenue & Treasury KPIs (4 cards, unified Slate + Teal palette) */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    {
                      label: "Sales Revenue",
                      val: m.salesRevenue,
                      unit: TOKEN_SYMBOL,
                      sub: "Excludes overpayments",
                      filter: "PAID",
                      highlight: true,
                    },
                    {
                      label: "Total Received",
                      val: m.totalReceived,
                      unit: TOKEN_SYMBOL,
                      sub: "Includes overpaid & pending",
                      filter: "ALL",
                    },
                    {
                      label: "Swept to Treasury",
                      val: m.sweptTotal,
                      unit: TOKEN_SYMBOL,
                      sub: "Completed on-chain sweeps",
                      filter: "PAID",
                    },
                    {
                      label: "Awaiting Sweep / Gas",
                      val: m.awaitingSweepTotal,
                      unit: TOKEN_SYMBOL,
                      sub: "Does not block fulfillment",
                      filter: "AWAITING_SWEEP",
                      attention: Number(m.awaitingSweepTotal) > 0,
                    },
                  ].map((k: any) => (
                    <button
                      key={k.label}
                      onClick={() => setInvoiceFilter(k.filter)}
                      className={`group cursor-pointer rounded-2xl border bg-white p-5 text-left transition-all duration-200 hover:border-teal-500/40 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 ${
                        k.highlight
                          ? "border-teal-600/30 ring-1 ring-teal-600/10"
                          : "border-slate-200/90"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          {k.label}
                        </span>
                        <span
                          className={`h-2 w-2 rounded-full ${
                            k.highlight
                              ? "bg-[#0F766E]"
                              : k.attention
                                ? "bg-amber-500"
                                : "bg-slate-200 group-hover:bg-teal-400"
                          }`}
                        />
                      </div>
                      <div className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
                        <MoneyDisplay amount={k.val} unit={k.unit} />
                      </div>
                      <div className="mt-1.5 text-xs text-slate-500">{k.sub}</div>
                    </button>
                  ))}
                </div>

                {/* Row 2: Liabilities, Action Queue & Network Fees (3 balanced cards) */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {[
                    {
                      label: "Refund Liability",
                      val: m.refundLiability,
                      unit: TOKEN_SYMBOL,
                      sub: "Separated from sales revenue",
                      filter: "ALL",
                      attention: Number(m.refundLiability) > 0,
                    },
                    {
                      label: "Reconcile / Pending Refunds",
                      val: `${m.needsReconciliationCount} / ${m.pendingRefundsCount}`,
                      unit: "req",
                      sub: "Click to filter reconciliation",
                      filter: "NEEDS_RECONCILIATION",
                      attention: m.needsReconciliationCount > 0 || m.pendingRefundsCount > 0,
                    },
                    {
                      label: "Total ETH Network Fees",
                      val: Number(m.totalGasEth || 0).toFixed(5),
                      rawTitle: `${m.totalGasEth} ETH`,
                      unit: "ETH",
                      sub: "Accounted per Shop",
                      filter: "ALL",
                    },
                  ].map((k: any) => (
                    <button
                      key={k.label}
                      title={k.rawTitle}
                      onClick={() => setInvoiceFilter(k.filter)}
                      className={`group cursor-pointer rounded-2xl border bg-white p-5 text-left transition-all duration-200 hover:border-teal-500/40 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 ${
                        k.attention ? "border-amber-300/90" : "border-slate-200/90"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          {k.label}
                        </span>
                        <span
                          className={`h-2 w-2 rounded-full ${
                            k.attention ? "bg-amber-500" : "bg-slate-200 group-hover:bg-teal-400"
                          }`}
                        />
                      </div>
                      <div className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
                        <MoneyDisplay amount={k.val} unit={k.unit} />
                      </div>
                      <div className="mt-1.5 text-xs text-slate-500">{k.sub}</div>
                    </button>
                  ))}
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <h2 className="text-sm font-bold text-slate-900">Invoices</h2>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                        <input
                          value={invoiceSearch}
                          onChange={(e) => setInvoiceSearch(e.target.value)}
                          placeholder="Search invoice, order, 0x..."
                          className="rounded-md border border-slate-200 py-1.5 pl-8 pr-3 text-xs"
                        />
                      </div>
                      {["ALL", "PAID", "NEEDS_RECONCILIATION", "AWAITING_SWEEP"].map((f) => (
                        <button
                          key={f}
                          onClick={() => setInvoiceFilter(f)}
                          className={`rounded-md px-2.5 py-1.5 font-semibold ${
                            invoiceFilter === f ? "bg-[#0F766E] text-white" : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {f === "ALL" ? "All" : f === "PAID" ? "Paid" : f === "AWAITING_SWEEP" ? "Awaiting Sweep" : "Needs Reconcile"}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                          <th className="px-3 py-2.5">Invoice / Order</th>
                          <th className="px-3 py-2.5 text-right">Received / Expected</th>
                          <th className="px-3 py-2.5">Payment</th>
                          <th className="px-3 py-2.5">Sweep</th>
                          <th className="px-3 py-2.5 text-right">Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {invoices.map((inv: any) => (
                          <tr key={inv.id} className="hover:bg-slate-50/70">
                            <td className="px-3 py-3 font-mono font-bold text-slate-900">
                              {inv.invoiceCode}
                              <div className="text-[11px] font-normal text-slate-400">{inv.order?.merchantOrderCode}</div>
                            </td>
                            <td className="px-3 py-3 text-right">
                              <MoneyDisplay amount={inv.amountReceivedTotal} unit="/" />{" "}
                              <MoneyDisplay amount={inv.amountExpected} unit={TOKEN_SYMBOL} />
                            </td>
                            <td className="px-3 py-3"><StatusBadge status={inv.status} /></td>
                            <td className="px-3 py-3">
                              {inv.sweepHoldFlag ? (
                                <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                                  Sweep Held (Cancel Req)
                                </span>
                              ) : inv.sweepTask ? (
                                <StatusBadge status={inv.sweepTask.status} />
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                            <td className="px-3 py-3 text-right">
                              <button
                                onClick={() => setSelectedInvoice(inv)}
                                className="rounded-md border border-slate-200 px-2.5 py-1 font-semibold text-[#0F766E] hover:bg-teal-50"
                              >
                                View Drawer
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* TAB 2: UI-05 Reconciliation, Sweep Threshold & Webhook Sandbox */}
            {tab === "reconcile" && isOwner && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {[
                    ["recon", "Invoice Reconciliation"],
                    ["sweep", "Sweep & Threshold"],
                    ["webhook", "Webhook & Sandbox Tester"],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => setSubTab05(id as any)}
                      className={`rounded-lg px-4 py-2 text-xs font-bold ${
                        subTab05 === id ? "bg-[#0F766E] text-white" : "border border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {subTab05 === "recon" && (
                  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                          <th className="px-3 py-2.5">Invoice Code</th>
                          <th className="px-3 py-2.5 text-right">Received / Expected</th>
                          <th className="px-3 py-2.5">Extensions</th>
                          <th className="px-3 py-2.5">Status</th>
                          <th className="px-3 py-2.5 text-right">Owner Decision</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(summary?.invoices || [])
                          .filter((i: any) => i.status === "NEEDS_RECONCILIATION")
                          .map((inv: any) => (
                            <tr key={inv.id}>
                              <td className="px-3 py-3 font-mono font-bold">{inv.invoiceCode}</td>
                              <td className="px-3 py-3 text-right">
                                <MoneyDisplay amount={inv.amountReceivedTotal} unit="/" /> <MoneyDisplay amount={inv.amountExpected} unit={TOKEN_SYMBOL} />
                              </td>
                              <td className="px-3 py-3 font-mono">{inv.extensionCount} / 1</td>
                              <td className="px-3 py-3"><StatusBadge status={inv.status} /></td>
                              <td className="px-3 py-3 text-right space-x-1.5">
                                {inv.extensionCount === 0 && (
                                  <AsyncButton
                                    className="text-xs px-2.5 py-1 min-h-0"
                                    onClick={() =>
                                      setConfirmState({
                                        open: true,
                                        title: "Confirm +15m Extension (Max 1 Time)",
                                        description: "The new deadline will be set to +15 minutes from approval.",
                                        details: [{ label: "Invoice", value: inv.invoiceCode }],
                                        onConfirm: async () => {
                                          await callApi(`/api/v1/merchant/invoices/${inv.id}/extend`, "POST", {}, `ext-${inv.id}`);
                                          setConfirmState(null);
                                        },
                                      })
                                    }
                                  >
                                    Extend +15m
                                  </AsyncButton>
                                )}
                                <AsyncButton
                                  variant="primary"
                                  className="text-xs px-2.5 py-1 min-h-0"
                                  onClick={() =>
                                    setConfirmState({
                                      open: true,
                                      title: "Accept Late Payment",
                                      description: "The transfer will be recognized once it reaches 40 confirmations and queued for sweeping.",
                                      details: [{ label: "Invoice", value: inv.invoiceCode }],
                                      onConfirm: async () => {
                                        await callApi(`/api/v1/merchant/invoices/${inv.id}/reconcile-late`, "POST", { decision: "ACCEPT" }, `acc-${inv.id}`);
                                        setConfirmState(null);
                                      },
                                    })
                                  }
                                >
                                  Accept
                                </AsyncButton>
                                <AsyncButton
                                  variant="danger"
                                  className="text-xs px-2.5 py-1 min-h-0"
                                  onClick={() =>
                                    setConfirmState({
                                      open: true,
                                      title: "Reject & Create Refund Request",
                                      description: "All funds held in the Invoice Wallet will be queued for refund back to the customer.",
                                      tone: "danger",
                                      details: [{ label: "Refund Amount", value: `${inv.amountReceivedTotal} ${TOKEN_SYMBOL}` }],
                                      onConfirm: async () => {
                                        await callApi(`/api/v1/merchant/invoices/${inv.id}/reconcile-late`, "POST", { decision: "REJECT" }, `rej-${inv.id}`);
                                        setConfirmState(null);
                                      },
                                    })
                                  }
                                >
                                  Reject & Refund
                                </AsyncButton>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {subTab05 === "sweep" && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                      <h3 className="text-sm font-bold text-slate-900">Auto-Sweep Threshold Configuration</h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Set to <strong>0</strong> to sweep immediately after payment. Set higher (e.g., 50) to auto-sweep only when the invoice balance reaches the threshold, saving ETH gas.
                      </p>
                      <div className="mt-3 flex max-w-md gap-2">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={sweepThresholdInput}
                          onChange={(e) => setSweepThresholdInput(e.target.value)}
                          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                        />
                        <AsyncButton
                          loading={busy}
                          onClick={() => callApi("/api/v1/merchant/config/sweep-threshold", "PATCH", { sweepThreshold: sweepThresholdInput })}
                        >
                          Save Threshold
                        </AsyncButton>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 overflow-x-auto">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5 text-xs">
                          {["ALL", "PENDING", "AWAITING_GAS", "COMPLETED", "FAILED_MANUAL"].map((f) => (
                            <button
                              key={f}
                              onClick={() => setSweepFilter(f)}
                              className={`rounded-md px-2.5 py-1 font-semibold ${
                                sweepFilter === f ? "bg-[#0F766E] text-white" : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {f === "ALL" ? "All" : f}
                            </button>
                          ))}
                        </div>
                        <AsyncButton
                          variant="secondary"
                          loading={busy}
                          disabled={(summary?.sweeps || []).filter((s: any) => s.status === "PENDING").length === 0}
                          onClick={forceAllPendingSweeps}
                          className="text-xs"
                        >
                          Force Sweep All Pending
                        </AsyncButton>
                      </div>

                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                            <th className="px-3 py-2.5">Source Wallet (Invoice)</th>
                            <th className="px-3 py-2.5 text-right">Sweep Amount</th>
                            <th className="px-3 py-2.5">Status</th>
                            <th className="px-3 py-2.5">Sweep TxHash</th>
                            <th className="px-3 py-2.5 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {sweepsList.map((sw: any) => (
                            <tr key={sw.id}>
                              <td className="px-3 py-3"><AddressField address={sw.sourceAddress} explorerBaseUrl={EXPLORER} /></td>
                              <td className="px-3 py-3 text-right"><MoneyDisplay amount={sw.amountToSweep} unit={TOKEN_SYMBOL} /></td>
                              <td className="px-3 py-3"><StatusBadge status={sw.status} /></td>
                              <td className="px-3 py-3"><AddressField address={sw.sweepTxHash} explorerBaseUrl={EXPLORER} type="tx" /></td>
                              <td className="px-3 py-3 text-right">
                                {sw.status === "PENDING" && (
                                  <AsyncButton
                                    variant="secondary"
                                    className="text-xs px-2.5 py-1 min-h-0"
                                    onClick={() => callApi(`/api/v1/merchant/sweeps/${sw.id}/force`, "POST")}
                                  >
                                    Force Sweep
                                  </AsyncButton>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {subTab05 === "webhook" && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                            <Webhook className="h-4 w-4 text-[#0F766E]" />
                            Webhook Endpoint & Sandbox Tester
                          </h3>
                          <p className="mt-0.5 text-xs text-slate-500">
                            Current Endpoint: <code className="font-mono">{summary?.merchant?.webhookUrl}</code>
                          </p>
                        </div>
                        <AsyncButton
                          loading={busy}
                          onClick={async () => {
                            const r = await callApi("/api/v1/merchant/webhooks/test", "POST");
                            if (r) setSandboxResult(r);
                          }}
                        >
                          <Send className="h-3.5 w-3.5" /> Send Test HMAC Webhook
                        </AsyncButton>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                        <input
                          value={webhookUrlInput}
                          onChange={(e) => setWebhookUrlInput(e.target.value)}
                          placeholder="https://your-shop.com/api/webhooks/spg"
                          className="flex-1 min-w-[260px] rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                        />
                        <AsyncButton
                          variant="secondary"
                          loading={busy}
                          onClick={() => callApi("/api/v1/merchant/config/webhook-url", "PATCH", { webhookUrl: webhookUrlInput })}
                          className="text-xs"
                        >
                          Update Webhook URL
                        </AsyncButton>
                      </div>

                      {sandboxResult && (
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs">
                          <div>Status: <strong>HTTP {sandboxResult.httpStatus}</strong> ({sandboxResult.ok ? "OK" : "FAILED"}) • Latency: <strong>{sandboxResult.latencyMs}ms</strong></div>
                          <div>Event ID: {sandboxResult.eventId} • Signature: {sandboxResult.signaturePreview}</div>
                          {sandboxResult.responseBody && <div className="mt-1 text-slate-600">Body: {sandboxResult.responseBody}</div>}
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs overflow-x-auto">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                            <th className="px-3 py-2.5">Event ID</th>
                            <th className="px-3 py-2.5">Type</th>
                            <th className="px-3 py-2.5">Attempts</th>
                            <th className="px-3 py-2.5">Status</th>
                            <th className="px-3 py-2.5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {(summary?.webhooks || []).map((wh: any) => (
                            <tr key={wh.id}>
                              <td className="px-3 py-3 font-mono">{wh.eventId}</td>
                              <td className="px-3 py-3">{wh.eventType}</td>
                              <td className="px-3 py-3 font-mono">{wh.attemptCount} / 5</td>
                              <td className="px-3 py-3"><StatusBadge status={wh.status} /></td>
                              <td className="px-3 py-3 text-right space-x-1.5">
                                <button
                                  onClick={() => setSelectedWebhook(wh)}
                                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                  <Eye className="h-3 w-3" /> Payload
                                </button>
                                {wh.status === "EXHAUSTED" && (
                                  <AsyncButton
                                    variant="secondary"
                                    className="text-xs px-2.5 py-1 min-h-0"
                                    onClick={() => callApi(`/api/v1/webhooks/${wh.id}/replay`, "POST")}
                                  >
                                    Replay
                                  </AsyncButton>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: UI-06 Refunds & Staff */}
            {tab === "refunds" && isOwner && (
              <div className="space-y-4">
                <div className="flex gap-2">
                  <button
                    onClick={() => setSubTab06("refunds")}
                    className={`rounded-lg px-4 py-2 text-xs font-bold ${subTab06 === "refunds" ? "bg-[#0F766E] text-white" : "border border-slate-200 bg-white text-slate-700"}`}
                  >
                    Refund Approvals
                  </button>
                  <button
                    onClick={() => setSubTab06("staff")}
                    className={`rounded-lg px-4 py-2 text-xs font-bold ${subTab06 === "staff" ? "bg-[#0F766E] text-white" : "border border-slate-200 bg-white text-slate-700"}`}
                  >
                    Shop Staff Management
                  </button>
                </div>

                {subTab06 === "refunds" ? (
                  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 overflow-x-auto">
                    <div className="flex flex-wrap gap-1.5 text-xs">
                      {[
                        ["ALL", "All"],
                        ["AWAITING_ADDRESS", "Awaiting Address"],
                        ["PENDING_APPROVAL", "Pending Approval"],
                        ["EXECUTING", "Executing"],
                        ["COMPLETED", "Completed"],
                        ["REJECTED", "Rejected"],
                      ].map(([id, label]) => (
                        <button
                          key={id}
                          onClick={() => setRefundFilter(id)}
                          className={`rounded-md px-2.5 py-1 font-semibold ${
                            refundFilter === id ? "bg-[#0F766E] text-white" : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                          <th className="px-3 py-2.5">Refund Code & Reason</th>
                          <th className="px-3 py-2.5">Source Wallet</th>
                          <th className="px-3 py-2.5 text-right">Refund Amount</th>
                          <th className="px-3 py-2.5">Recipient Wallet</th>
                          <th className="px-3 py-2.5">Status</th>
                          <th className="px-3 py-2.5">Refund TxHash</th>
                          <th className="px-3 py-2.5 text-right">Approval</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {refundsList.map((rf: any) => (
                          <tr key={rf.id}>
                            <td className="px-3 py-3">
                              <div className="font-mono font-bold">{rf.refundCode}</div>
                              <div className="text-[11px] text-slate-500">{rf.reasonType}</div>
                            </td>
                            <td className="px-3 py-3 font-semibold">
                              {rf.sourceWalletType === "INVOICE_WALLET" ? "Invoice Wallet" : "Shop Refund Wallet"}
                            </td>
                            <td className="px-3 py-3 text-right"><MoneyDisplay amount={rf.amountRefund} unit={TOKEN_SYMBOL} /></td>
                            <td className="px-3 py-3">
                              <AddressField address={rf.recipientAddress} explorerBaseUrl={EXPLORER} locked={rf.addressLocked} />
                            </td>
                            <td className="px-3 py-3"><StatusBadge status={rf.status} /></td>
                            <td className="px-3 py-3">
                              <AddressField address={rf.refundTxHash} explorerBaseUrl={EXPLORER} type="tx" />
                            </td>
                            <td className="px-3 py-3 text-right space-x-1.5">
                              {rf.status === "PENDING_APPROVAL" && (
                                <AsyncButton
                                  className="text-xs px-3 py-1 min-h-0"
                                  onClick={() =>
                                    setConfirmState({
                                      open: true,
                                      title: "Confirm Refund Approval",
                                      description: "Once approved, the recipient address is permanently locked and exactly one refund transaction will be sent.",
                                      details: [
                                        { label: "Refund Code", value: rf.refundCode },
                                        { label: "Amount", value: `${rf.amountRefund} ${TOKEN_SYMBOL}` },
                                        { label: "Source Wallet", value: rf.sourceWalletType },
                                        { label: "Recipient", value: rf.recipientAddress || "" },
                                      ],
                                      confirmLabel: "Approve & Send Refund",
                                      onConfirm: async () => {
                                        await callApi(`/api/v1/merchant/refunds/${rf.id}/approve`, "POST", {}, `approve-rf-${rf.id}`);
                                        setConfirmState(null);
                                      },
                                    })
                                  }
                                >
                                  Approve
                                </AsyncButton>
                              )}
                              {["AWAITING_ADDRESS", "PENDING_APPROVAL"].includes(rf.status) && (
                                <AsyncButton
                                  variant="danger"
                                  className="text-xs px-2.5 py-1 min-h-0"
                                  onClick={() =>
                                    setConfirmState({
                                      open: true,
                                      title: "Reject Refund Request",
                                      description: "The refund request will be marked Rejected and any sweep hold flag will be released.",
                                      tone: "danger",
                                      details: [
                                        { label: "Refund Code", value: rf.refundCode },
                                        { label: "Reason", value: rf.reasonType },
                                      ],
                                      confirmLabel: "Confirm Reject",
                                      onConfirm: async () => {
                                        await callApi(`/api/v1/merchant/refunds/${rf.id}/reject`, "POST", {});
                                        setConfirmState(null);
                                      },
                                    })
                                  }
                                >
                                  Reject
                                </AsyncButton>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                    <div className="flex flex-wrap max-w-2xl gap-2">
                      <input
                        value={newStaffEmail}
                        onChange={(e) => setNewStaffEmail(e.target.value)}
                        placeholder="New staff email (e.g. staff2@shop-a.vn)"
                        className="flex-1 min-w-[200px] rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        type="password"
                        value={newStaffPassword}
                        onChange={(e) => setNewStaffPassword(e.target.value)}
                        placeholder="Initial password"
                        className="w-44 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <AsyncButton
                        loading={busy}
                        onClick={async () => {
                          if (!newStaffEmail.trim() || newStaffPassword.length < 6) return;
                          await callApi("/api/v1/merchant/staff", "POST", {
                            email: newStaffEmail.trim(),
                            password: newStaffPassword,
                          });
                          setNewStaffEmail("");
                        }}
                      >
                        + Create Staff
                      </AsyncButton>
                    </div>
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                          <th className="px-3 py-2.5">Email</th>
                          <th className="px-3 py-2.5">Role</th>
                          <th className="px-3 py-2.5">Status</th>
                          <th className="px-3 py-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {staff.map((s) => (
                          <tr key={s.id}>
                            <td className="px-3 py-3 font-semibold">{s.email}</td>
                            <td className="px-3 py-3">Shop Staff (Order lookup, Fulfillment, Propose refunds)</td>
                            <td className="px-3 py-3"><StatusBadge status={s.status} /></td>
                            <td className="px-3 py-3 text-right">
                              <AsyncButton
                                variant={s.status === "ACTIVE" ? "danger" : "secondary"}
                                className="text-xs px-2.5 py-1 min-h-0"
                                onClick={() =>
                                  setConfirmState({
                                    open: true,
                                    title: s.status === "ACTIVE" ? "Lock Staff Account" : "Unlock Staff Account",
                                    description: `Account ${s.email} will be ${s.status === "ACTIVE" ? "revoked immediately" : "reactivated"}.`,
                                    tone: s.status === "ACTIVE" ? "danger" : "primary",
                                    onConfirm: async () => {
                                      await callApi(`/api/v1/merchant/staff/${s.id}/status`, "PATCH", {
                                        status: s.status === "ACTIVE" ? "LOCKED" : "ACTIVE",
                                      });
                                      setConfirmState(null);
                                    },
                                  })
                                }
                              >
                                {s.status === "ACTIVE" ? "Lock Account" : "Unlock"}
                              </AsyncButton>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: On-Chain Ledger Reconciliation + CSV, Secret Rotation, Audit Trail */}
            {tab === "reports" && isOwner && (
              <div className="space-y-6">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">On-Chain vs Off-Chain Ledger Reconciliation</h3>
                      <p className="text-xs text-slate-500">Compare live Sepolia token balances against PostgreSQL ledger totals.</p>
                    </div>
                    <div className="flex gap-2">
                      <AsyncButton variant="secondary" onClick={() => loadAll()} className="text-xs">
                        <RefreshCw className="h-3.5 w-3.5" /> Refresh On-Chain Check
                      </AsyncButton>
                      <AsyncButton variant="secondary" onClick={downloadCsv} className="text-xs">
                        <Download className="h-3.5 w-3.5" /> Export CSV
                      </AsyncButton>
                    </div>
                  </div>
                  {ledgerReport && (
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3 text-xs">
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                        <div className="text-slate-500">Off-Chain Ledger (PostgreSQL)</div>
                        <div className="mt-2 space-y-1">
                          <div>Sales Revenue: <MoneyDisplay amount={ledgerReport.offchainLedger.salesRevenue} unit={ledgerReport.tokenSymbol} /></div>
                          <div>Swept Completed: <MoneyDisplay amount={ledgerReport.offchainLedger.sweptCompleted} unit={ledgerReport.tokenSymbol} /></div>
                          <div>Overpaid Liability: <MoneyDisplay amount={ledgerReport.offchainLedger.overpaidLiability} unit={ledgerReport.tokenSymbol} /></div>
                        </div>
                      </div>
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                        <div className="text-slate-500">Live On-Chain Balances (Sepolia)</div>
                        <div className="mt-2 space-y-1">
                          <div>Treasury Wallet: <MoneyDisplay amount={ledgerReport.onchainBalances.treasuryWalletBalance} unit={ledgerReport.tokenSymbol} /></div>
                          <div>Refund Wallet: <MoneyDisplay amount={ledgerReport.onchainBalances.refundWalletBalance} unit={ledgerReport.tokenSymbol} /></div>
                        </div>
                      </div>
                      <div className="rounded-lg border border-teal-200 bg-teal-50/60 p-3.5">
                        <div className="text-slate-600">Treasury Delta (On-Chain − Swept)</div>
                        <div className="mt-2 text-lg font-bold text-[#0F766E]">
                          <MoneyDisplay amount={ledgerReport.treasuryDelta} unit={ledgerReport.tokenSymbol} />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Secret Rotation */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                        <KeyRound className="h-4 w-4 text-[#0F766E]" /> Secret Rotation
                      </h3>
                      <p className="text-xs text-slate-500">API Key ID: <code className="font-mono">{summary?.merchant?.apiKeyId}</code></p>
                    </div>
                    <div className="flex gap-2">
                      <AsyncButton
                        variant="secondary"
                        className="text-xs"
                        onClick={async () => {
                          const r = await callApi("/api/v1/merchant/config/rotate-secrets", "POST", { target: "API_SECRET" });
                          if (r) setRotatedSecret(r);
                        }}
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Rotate API Secret
                      </AsyncButton>
                      <AsyncButton
                        variant="secondary"
                        className="text-xs"
                        onClick={async () => {
                          const r = await callApi("/api/v1/merchant/config/rotate-secrets", "POST", { target: "WEBHOOK_SECRET" });
                          if (r) setRotatedSecret(r);
                        }}
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Rotate Webhook Secret
                      </AsyncButton>
                    </div>
                  </div>
                  {rotatedSecret && (
                    <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                      <div className="font-bold">New {rotatedSecret.target} (shown once only):</div>
                      <div className="mt-1 font-mono font-bold break-all">{rotatedSecret.newSecretOneTime}</div>
                      <div className="mt-1 text-[11px]">{rotatedSecret.notice}</div>
                    </div>
                  )}
                </div>

                {/* Audit Trail */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <Activity className="h-4 w-4 text-[#0F766E]" /> Audit Trail
                    </h3>
                    <div className="flex items-center gap-2">
                      <input
                        value={auditFilter}
                        onChange={(e) => setAuditFilter(e.target.value)}
                        placeholder="Filter by actionCode..."
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                      />
                      <AsyncButton
                        variant="secondary"
                        className="text-xs"
                        onClick={() =>
                          exportCsvFile(
                            `spg-merchant-audit-${summary?.merchant?.merchantCode || "shop"}.csv`,
                            ["Timestamp", "Actor", "Action", "EntityType", "EntityId"],
                            auditLogs.map((a) => [a.createdAt, a.actor?.email || "System", a.actionCode, a.entityType, a.entityId])
                          )
                        }
                      >
                        <Download className="h-3.5 w-3.5" /> Export Audit CSV
                      </AsyncButton>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                          <th className="px-3 py-2">Timestamp</th>
                          <th className="px-3 py-2">Actor</th>
                          <th className="px-3 py-2">Action</th>
                          <th className="px-3 py-2">Target</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {auditLogs
                          .filter((a) => !auditFilter || a.actionCode.toLowerCase().includes(auditFilter.toLowerCase()))
                          .map((a) => (
                            <tr key={a.id}>
                              <td className="px-3 py-2 font-mono text-slate-500">{new Date(a.createdAt).toLocaleString("en-US")}</td>
                              <td className="px-3 py-2">{a.actor?.email || "System"}</td>
                              <td className="px-3 py-2 font-mono font-bold text-[#0F766E]">{a.actionCode}</td>
                              <td className="px-3 py-2 font-mono text-slate-600">{a.entityType} ({a.entityId.slice(0, 8)}…)</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: Staff & Owner Order Fulfillment */}
            {tab === "staff-orders" && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4 overflow-x-auto">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900">Order Lookup, Fulfillment & Refund Proposals</h2>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                      <input
                        value={staffOrderSearch}
                        onChange={(e) => setStaffOrderSearch(e.target.value)}
                        placeholder="Search order or invoice..."
                        className="rounded-md border border-slate-200 py-1.5 pl-8 pr-3 text-xs"
                      />
                    </div>
                    <select
                      value={staffOrderFilter}
                      onChange={(e) => setStaffOrderFilter(e.target.value)}
                      className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    >
                      <option value="ALL">All Order Statuses</option>
                      <option value="AWAITING_FULFILLMENT">Awaiting Fulfillment</option>
                      <option value="PREPARING">Preparing</option>
                      <option value="DELIVERED">Delivered</option>
                      <option value="CANCEL_REQUESTED">Cancel Requested</option>
                    </select>
                  </div>
                </div>
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                      <th className="px-3 py-2.5">Order / Invoice</th>
                      <th className="px-3 py-2.5 text-right">Amount</th>
                      <th className="px-3 py-2.5">Payment Status</th>
                      <th className="px-3 py-2.5">Order Status</th>
                      <th className="px-3 py-2.5 text-right">Operations</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {staffOrders.map((inv: any) => (
                      <tr key={inv.id}>
                        <td className="px-3 py-3 font-mono font-bold">
                          {inv.order?.merchantOrderCode}
                          <div className="text-[11px] font-normal text-slate-400">{inv.invoiceCode}</div>
                        </td>
                        <td className="px-3 py-3 text-right"><MoneyDisplay amount={inv.amountExpected} unit={TOKEN_SYMBOL} /></td>
                        <td className="px-3 py-3"><StatusBadge status={inv.status} /></td>
                        <td className="px-3 py-3"><StatusBadge status={inv.order?.status} /></td>
                        <td className="px-3 py-3 text-right space-x-1.5">
                          <button
                            onClick={() => setSelectedInvoice(inv)}
                            className="rounded-md border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Details
                          </button>
                          {inv.order?.status === "AWAITING_FULFILLMENT" && (
                            <AsyncButton
                              className="text-xs px-2.5 py-1 min-h-0"
                              onClick={() => callApi(`/api/v1/merchant/orders/${inv.orderId}/fulfillment`, "PATCH", { status: "PREPARING" })}
                            >
                              Start Preparing
                            </AsyncButton>
                          )}
                          {inv.order?.status === "PREPARING" && (
                            <AsyncButton
                              className="text-xs px-2.5 py-1 min-h-0"
                              onClick={() => callApi(`/api/v1/merchant/orders/${inv.orderId}/fulfillment`, "PATCH", { status: "DELIVERED" })}
                            >
                              Mark Delivered
                            </AsyncButton>
                          )}
                          {Number(inv.amountReceivedTotal) > 0 && (
                            <AsyncButton
                              variant="secondary"
                              className="text-xs px-2.5 py-1 min-h-0"
                              onClick={() =>
                                setConfirmState({
                                  open: true,
                                  title: "Propose Refund for Owner Approval",
                                  description: "A refund request will be created for Shop Owner approval. Only the Shop Owner can approve payouts.",
                                  details: [
                                    { label: "Invoice", value: inv.invoiceCode },
                                    { label: "Proposed Amount", value: `${inv.amountReceivedTotal} ${TOKEN_SYMBOL}` },
                                    { label: "Reason", value: "ORDER_CANCELLED" },
                                  ],
                                  confirmLabel: "Submit to Owner",
                                  onConfirm: async () => {
                                    await callApi("/api/v1/merchant/refunds", "POST", {
                                      invoiceId: inv.id,
                                      reasonType: "ORDER_CANCELLED",
                                      amountRefund: inv.amountReceivedTotal,
                                    });
                                    setConfirmState(null);
                                  },
                                })
                              }
                            >
                              Propose Refund
                            </AsyncButton>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Invoice Detail Drawer */}
      <DetailDrawer
        open={Boolean(selectedInvoice)}
        title={`Invoice Details ${selectedInvoice?.invoiceCode || ""}`}
        subtitle={`Order: ${selectedInvoice?.order?.merchantOrderCode || ""}`}
        onClose={() => setSelectedInvoice(null)}
      >
        {selectedInvoice && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={selectedInvoice.status} prefix="Payment" />
              {selectedInvoice.sweepTask && <StatusBadge status={selectedInvoice.sweepTask.status} prefix="Sweep" />}
            </div>
            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex justify-between"><span>Expected:</span><MoneyDisplay amount={selectedInvoice.amountExpected} unit={TOKEN_SYMBOL} /></div>
              <div className="flex justify-between"><span>Received:</span><MoneyDisplay amount={selectedInvoice.amountReceivedTotal} unit={TOKEN_SYMBOL} /></div>
              <div className="flex justify-between"><span>Overpaid Liability:</span><MoneyDisplay amount={selectedInvoice.amountOverpaidLiability} unit={TOKEN_SYMBOL} /></div>
              <div className="flex justify-between"><span>Extensions Used:</span><span className="font-mono font-bold">{selectedInvoice.extensionCount} / 1</span></div>
            </div>
            <div>
              <div className="mb-1 font-semibold text-slate-600">Invoice Deposit Wallet (HD BIP44):</div>
              <AddressField address={selectedInvoice.depositAddress} explorerBaseUrl={EXPLORER} full />
            </div>

            {isOwner && (
              <div className="flex flex-wrap gap-2 pt-2">
                {selectedInvoice.status === "NEEDS_RECONCILIATION" && (
                  <AsyncButton
                    onClick={() => {
                      setSelectedInvoice(null);
                      setTab("reconcile");
                      setSubTab05("recon");
                    }}
                    className="text-xs"
                  >
                    Go to Reconciliation
                  </AsyncButton>
                )}
                {selectedInvoice.sweepTask?.status === "PENDING" && (
                  <AsyncButton
                    variant="secondary"
                    loading={busy}
                    onClick={async () => {
                      await callApi(`/api/v1/merchant/sweeps/${selectedInvoice.sweepTask.id}/force`, "POST");
                      setSelectedInvoice(null);
                    }}
                    className="text-xs"
                  >
                    Force Sweep Now
                  </AsyncButton>
                )}
              </div>
            )}
          </div>
        )}
      </DetailDrawer>

      {/* Webhook Payload Drawer */}
      <DetailDrawer
        open={Boolean(selectedWebhook)}
        title={`Webhook Delivery ${selectedWebhook?.eventId || ""}`}
        subtitle={selectedWebhook?.eventType || ""}
        onClose={() => setSelectedWebhook(null)}
      >
        {selectedWebhook && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <StatusBadge status={selectedWebhook.status} />
              <span className="font-mono text-slate-500">Attempts: {selectedWebhook.attemptCount} / 5</span>
            </div>
            {selectedWebhook.lastError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 font-mono text-red-700 break-all">
                Last Error: {selectedWebhook.lastError}
              </div>
            )}
            <div>
              <div className="mb-1 font-bold text-slate-700">Payload JSON:</div>
              <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-950 p-3 font-mono text-[11px] text-emerald-300">
                {JSON.stringify(selectedWebhook.payloadJson || {}, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </DetailDrawer>

      {confirmState && (
        <ConfirmDialog
          open={confirmState.open}
          title={confirmState.title}
          description={confirmState.description}
          details={confirmState.details}
          tone={confirmState.tone}
          confirmLabel={confirmState.confirmLabel}
          loading={busy}
          onConfirm={confirmState.onConfirm}
          onClose={() => setConfirmState(null)}
        />
      )}
    </div>
  );
}
