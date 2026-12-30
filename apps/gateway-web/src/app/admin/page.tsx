"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  Blocks,
  CheckCircle2,
  Download,
  Fuel,
  LayoutDashboard,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Store,
  Webhook,
} from "lucide-react";
import {
  AddressField,
  AsyncButton,
  DetailDrawer,
  MoneyDisplay,
  StatusBadge,
} from "../../components/ui/fintech-kit";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const EXPLORER = process.env.NEXT_PUBLIC_EXPLORER_URL || "https://sepolia.etherscan.io";
const TOKEN_SYMBOL = process.env.NEXT_PUBLIC_TOKEN_SYMBOL || "tUSDP";

type AdminTab = "overview" | "merchants" | "tasks" | "audit";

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

export default function AdminConsolePage() {
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("admin@spg-gateway.io");
  const [password, setPassword] = useState("Admin@123");
  const [tab, setTab] = useState<AdminTab>("overview");
  const [taskSubTab, setTaskSubTab] = useState<"webhooks" | "sweeps" | "refunds">("webhooks");
  const [taskOnlyAlert, setTaskOnlyAlert] = useState(false);

  const [merchants, setMerchants] = useState<any[]>([]);
  const [webhookEdits, setWebhookEdits] = useState<Record<string, string>>({});
  const [ops, setOps] = useState<any>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [auditSearch, setAuditSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [createdResult, setCreatedResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("spg_admin_token");
      if (saved) setToken(saved);
    } catch {}
  }, []);

  const [form, setForm] = useState({
    merchantCode: "",
    name: "",
    ownerEmail: "",
    ownerPassword: "Owner@123",
    webhookUrl: "http://shop-a:3001/api/webhooks/spg",
    treasuryWalletAddress: "",
  });

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch(`${API_URL}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok || data.user?.role !== "GATEWAY_ADMIN") {
      setMsg({ type: "err", text: data.message || "This account does not have Gateway Admin permissions." });
      return;
    }
    setToken(data.accessToken);
    try {
      sessionStorage.setItem("spg_admin_token", data.accessToken);
    } catch {}
  }

  async function loadData(jwt = token) {
    if (!jwt) return;
    const headers = { Authorization: `Bearer ${jwt}` };
    const [mRes, oRes, aRes] = await Promise.all([
      fetch(`${API_URL}/api/v1/admin/merchants`, { headers }),
      fetch(`${API_URL}/api/v1/admin/operations`, { headers }),
      fetch(`${API_URL}/api/v1/admin/audit-logs`, { headers }),
    ]);
    if (mRes.ok) {
      const mList = await mRes.json();
      setMerchants(mList);
      setWebhookEdits((prev) => {
        const next = { ...prev };
        for (const m of mList) {
          if (next[m.id] === undefined) next[m.id] = m.config?.webhookUrl || "";
        }
        return next;
      });
    }
    if (oRes.ok) setOps(await oRes.json());
    if (aRes.ok) setAuditLogs(await aRes.json());
  }

  useEffect(() => {
    if (!token) return;
    loadData(token);
    const t = setInterval(() => loadData(token), 12000);
    return () => clearInterval(t);
  }, [token]);

  async function createMerchant(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`${API_URL}/api/v1/admin/merchants`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ type: "err", text: data.message || "Unable to create merchant" });
        return;
      }
      setCreatedResult(data);
      setMsg({ type: "ok", text: `Created ${data.merchant.merchantCode} and locked fixed Treasury wallet.` });
      await loadData();
    } finally {
      setBusy(false);
    }
  }

  async function toggleMerchantStatus(merchant: any) {
    const nextStatus = merchant.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    setBusy(true);
    try {
      const res = await fetch(`${API_URL}/api/v1/admin/merchants/${merchant.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        setMsg({ type: "err", text: "Unable to update merchant status." });
        return;
      }
      setMsg({ type: "ok", text: `Updated ${merchant.merchantCode} status to ${nextStatus}.` });
      await loadData();
    } finally {
      setBusy(false);
    }
  }

  async function saveMerchantWebhook(merchant: any) {
    const url = (webhookEdits[merchant.id] || "").trim();
    if (!url) return;
    setBusy(true);
    try {
      const res = await fetch(`${API_URL}/api/v1/admin/merchants/${merchant.id}/webhook-url`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ webhookUrl: url }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ type: "err", text: data.message || "Unable to update Webhook URL." });
        return;
      }
      setMsg({ type: "ok", text: `Updated Webhook URL for ${merchant.merchantCode}.` });
      await loadData();
    } finally {
      setBusy(false);
    }
  }

  async function replayWebhook(id: string) {
    const res = await fetch(`${API_URL}/api/v1/webhooks/${id}/replay`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    setMsg(
      res.ok
        ? { type: "ok", text: "Webhook event queued for immediate replay." }
        : { type: "err", text: "Failed to replay webhook." }
    );
    await loadData();
  }

  async function resyncWatcher() {
    setBusy(true);
    try {
      const res = await fetch(`${API_URL}/api/v1/admin/watcher/resync`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setMsg(
        res.ok
          ? { type: "ok", text: `Watcher fast-synced to block #${data.lastScannedBlock} (Head #${data.headBlock}).` }
          : { type: "err", text: data.message || "Unable to resync watcher." }
      );
      await loadData();
    } finally {
      setBusy(false);
    }
  }

  async function retryBackgroundTask(type: "sweep" | "refund", id: string) {
    const res = await fetch(`${API_URL}/api/v1/admin/tasks/${type}/${id}/retry`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    const text = await res.text();
    let data: any = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {}
    setMsg(
      res.ok
        ? { type: "ok", text: `Triggered ${type} task retry immediately.` }
        : { type: "err", text: data.message || "Unable to retry task." }
    );
    await loadData();
  }

  async function retryAllVisibleTasks() {
    setBusy(true);
    try {
      if (taskSubTab === "webhooks") {
        const list = webhooks.filter((w) => w.status !== "SUCCEEDED");
        for (const w of list) {
          await fetch(`${API_URL}/api/v1/webhooks/${w.id}/replay`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
          });
        }
        setMsg({ type: "ok", text: `Replayed ${list.length} pending/failed webhook(s).` });
      } else if (taskSubTab === "sweeps") {
        const list = sweeps.filter((s) => s.status !== "COMPLETED");
        for (const s of list) {
          await fetch(`${API_URL}/api/v1/admin/tasks/sweep/${s.id}/retry`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
          });
        }
        setMsg({ type: "ok", text: `Triggered ${list.length} sweep task(s).` });
      } else {
        const list = refunds.filter((r) => ["AWAITING_GAS", "AWAITING_FUNDS", "TX_SENT"].includes(r.status));
        for (const r of list) {
          await fetch(`${API_URL}/api/v1/admin/tasks/refund/${r.id}/retry`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
          });
        }
        setMsg({ type: "ok", text: `Triggered ${list.length} refund task(s).` });
      }
      await loadData();
    } finally {
      setBusy(false);
    }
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
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white">SPG Gateway Admin Console</h1>
                <p className="text-xs text-slate-400">Multi-Tenant Operations &amp; Blockchain Control</p>
              </div>
            </div>

            <form onSubmit={login} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300">Admin Email</label>
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white focus:border-[#0F766E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300">Password</label>
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type="password"
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white focus:border-[#0F766E] focus:outline-none"
                />
              </div>
              <AsyncButton type="submit" className="w-full py-2.5">
                Sign In to Admin Console
              </AsyncButton>
            </form>
            <div className="mt-4 rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-400">
              Demo Admin: <code className="font-mono text-teal-400">admin@spg-gateway.io / Admin@123</code>
            </div>
            {msg && <p className="mt-3 text-xs font-semibold text-red-400">{msg.text}</p>}
          </div>
        </div>
      </div>
    );
  }

  const obs = ops?.observability;
  const sweeps: any[] = ops?.sweepTasks || [];
  const refunds: any[] = ops?.refundTasks || [];
  const webhooks: any[] = ops?.webhookTasks || [];

  const gasBalNum = obs?.gasStationBalanceEth ? Number(obs.gasStationBalanceEth) : 0;
  const gasPct = Math.min(100, Math.round((gasBalNum / 0.2) * 100));
  const lagNum = obs?.watcherBlockLag ?? 0;
  const rpcHealthy = Boolean(obs?.latestChainBlock);

  const sweepDone = sweeps.filter((s) => s.status === "COMPLETED").length;
  const sweepWarn = sweeps.filter((s) => ["AWAITING_GAS", "FAILED_MANUAL"].includes(s.status)).length;
  const refundDone = refunds.filter((r) => r.status === "COMPLETED").length;
  const refundWarn = refunds.filter((r) => ["AWAITING_FUNDS", "AWAITING_GAS"].includes(r.status)).length;
  const whDone = webhooks.filter((w) => w.status === "SUCCEEDED").length;
  const whWarn = webhooks.filter((w) => w.status === "EXHAUSTED").length;
  const totalAlerts = sweepWarn + refundWarn + whWarn + (obs?.gasStationLowAlert ? 1 : 0);

  const filteredWebhooks = taskOnlyAlert ? webhooks.filter((w) => w.status !== "SUCCEEDED") : webhooks;
  const filteredSweeps = taskOnlyAlert ? sweeps.filter((s) => s.status !== "COMPLETED") : sweeps;
  const filteredRefunds = taskOnlyAlert
    ? refunds.filter((r) => ["AWAITING_GAS", "AWAITING_FUNDS", "TX_SENT"].includes(r.status))
    : refunds;

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-slate-50 via-sky-50/35 to-slate-100 flex flex-col">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-35"
        style={{
          backgroundImage: "radial-gradient(rgba(15, 23, 42, 0.12) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
      />
      <div className="relative z-10 flex flex-1">
        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-800 bg-[#0B1120] text-slate-200 lg:flex">
          <div className="flex h-16 items-center gap-3 border-b border-slate-800/80 px-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F766E] text-white shadow-sm ring-1 ring-teal-400/25">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-white">SPG Control</div>
              <div className="text-[11px] text-teal-400 font-medium">Gateway Admin Console</div>
            </div>
          </div>

          <div className="px-4 pt-4 pb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">
            System Operations
          </div>
          <nav className="flex-1 space-y-1 px-3">
            {[
              { id: "overview", label: "Overview & Health", icon: LayoutDashboard, badge: 0 },
              { id: "merchants", label: "Merchants & Treasuries", icon: Store, badge: merchants.length },
              { id: "tasks", label: "Background Tasks & Webhooks", icon: ArrowLeftRight, badge: sweepWarn + refundWarn + whWarn },
              { id: "audit", label: "Global Audit Trail", icon: Activity, badge: 0 },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id as AdminTab)}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                    active
                      ? "bg-[#0F766E] text-white shadow-sm"
                      : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.badge > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                        item.id === "tasks" ? "bg-amber-500 text-slate-950" : "bg-slate-800 text-slate-200"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="m-3 rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Sepolia RPC</span>
              <span className={`inline-flex items-center gap-1.5 font-semibold ${rpcHealthy ? "text-emerald-400" : "text-red-400"}`}>
                <span className={`h-2 w-2 rounded-full ${rpcHealthy ? "bg-emerald-400 animate-pulse" : "bg-red-500"}`} />
                {rpcHealthy ? "Online" : "Offline"}
              </span>
            </div>
            <Link href="/merchant" className="block text-[11px] text-teal-400 hover:underline">
              → Switch to Merchant Portal
            </Link>
          </div>

          <div className="border-t border-slate-800 p-4 text-xs">
            <button
              onClick={() => {
                setToken("");
                try {
                  sessionStorage.removeItem("spg_admin_token");
                } catch {}
              }}
              className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out Admin
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="flex flex-1 flex-col min-w-0">
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-6 backdrop-blur-xs">
            <div>
              <h1 className="text-base font-extrabold text-slate-900">
                {tab === "overview"
                  ? "Payment Gateway Operations Overview"
                  : tab === "merchants"
                    ? "Multi-Tenant Merchant Management"
                    : tab === "tasks"
                      ? "Sweep, Refund & Webhook Task Monitor"
                      : "Global Gateway Audit Trail"}
              </h1>
              <p className="text-xs text-slate-500">
                Gateway Admins oversee infrastructure & onboarding — business approvals remain isolated to Shop Owners.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <AsyncButton
                onClick={() => {
                  setCreatedResult(null);
                  setDrawerOpen(true);
                }}
                className="text-xs"
              >
                <Plus className="h-4 w-4" /> Add Merchant
              </AsyncButton>
              <button
                onClick={() => loadData()}
                title="Refresh data"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>
          </header>

          <main className="flex-1 p-6 space-y-6">
            {msg && (
              <div
                className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
                  msg.type === "ok"
                    ? "border-teal-200 bg-teal-50 text-[#0F766E]"
                    : "border-red-200 bg-red-50 text-red-700"
                }`}
              >
                {msg.text}
              </div>
            )}

            {/* VISUAL HEALTH KPI BAR (Unified Slate + Deep Teal Palette) */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {/* Gas Station Fuel Gauge Card */}
              <div
                className={`rounded-2xl border bg-white p-5 transition-all duration-200 hover:border-teal-500/40 hover:shadow-sm ${
                  obs?.gasStationLowAlert ? "border-red-300 ring-1 ring-red-200" : "border-slate-200/90"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">ETH Gas Station</span>
                  <div className={`rounded-lg p-2 ${obs?.gasStationLowAlert ? "bg-red-50 text-red-700" : "bg-teal-50 text-[#0F766E]"}`}>
                    <Fuel className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
                  {obs?.gasStationBalanceEth ? (
                    <MoneyDisplay amount={Number(obs.gasStationBalanceEth).toFixed(4)} unit="ETH" />
                  ) : (
                    <span className="text-sm text-slate-400">Loading…</span>
                  )}
                </div>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all ${
                      obs?.gasStationLowAlert ? "bg-red-600" : "bg-[#0F766E]"
                    }`}
                    style={{ width: `${Math.max(6, gasPct)}%` }}
                  />
                </div>
                <div className="mt-2.5 flex items-center justify-between text-[11px]">
                  <AddressField address={ops?.gasStation?.address} explorerBaseUrl={EXPLORER} />
                  {obs?.gasStationLowAlert && <span className="font-bold text-red-600">&lt; 0.05 ETH!</span>}
                </div>
              </div>

              {/* Watcher Block Sync Card */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-5 transition-all duration-200 hover:border-teal-500/40 hover:shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Blockchain Watcher</span>
                  <div className="rounded-lg bg-slate-100 p-2 text-slate-600">
                    <Blocks className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3 font-mono text-2xl font-bold tracking-tight text-slate-900">
                  #{ops?.checkpoint?.lastScannedBlock || "—"}
                </div>
                <div className="mt-3 flex items-center justify-between text-xs gap-2">
                  <span className="text-slate-500">Head: <strong className="font-mono">#{obs?.latestChainBlock || "—"}</strong></span>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        lagNum <= 2 ? "bg-teal-50 text-[#0F766E]" : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      Lag: {obs?.watcherBlockLag ?? "—"} block(s)
                    </span>
                    {lagNum > 50 && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={resyncWatcher}
                        className="cursor-pointer rounded-md bg-amber-600 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-amber-700 disabled:opacity-50"
                      >
                        Fast-Sync
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Webhook Success Rate Card */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-5 transition-all duration-200 hover:border-teal-500/40 hover:shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Webhook Reliability</span>
                  <div className="rounded-lg bg-slate-100 p-2 text-slate-600">
                    <Webhook className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                  {obs?.webhookSuccessRate ?? 100}%
                </div>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#0F766E]"
                    style={{ width: `${obs?.webhookSuccessRate ?? 100}%` }}
                  />
                </div>
                <div className="mt-2 text-[11px] text-slate-500">
                  {whDone} succeeded / {obs?.totalWebhooks ?? 0} events • 5-Step Retry
                </div>
              </div>

              {/* Technical Alerts Card */}
              <div className={`rounded-2xl border bg-white p-5 transition-all duration-200 hover:border-teal-500/40 hover:shadow-sm ${totalAlerts > 0 ? "border-amber-300" : "border-slate-200/90"}`}>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Technical Alerts</span>
                  <div className={`rounded-lg p-2 ${totalAlerts > 0 ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}`}>
                    {totalAlerts > 0 ? <AlertTriangle className="h-4 w-4" /> : <Server className="h-4 w-4" />}
                  </div>
                </div>
                <div className={`mt-3 text-2xl font-bold tracking-tight tabular-nums ${totalAlerts > 0 ? "text-amber-700" : "text-slate-900"}`}>
                  {totalAlerts}
                </div>
                <div className="mt-2 text-xs text-slate-500">
                  {totalAlerts === 0
                    ? "All background workers & wallets operating normally."
                    : `${sweepWarn} sweep gas • ${refundWarn} refund funds • ${whWarn} webhook`}
                </div>
              </div>
            </div>

            {/* OVERVIEW TAB */}
            {tab === "overview" && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7 space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h2 className="text-sm font-bold text-slate-900">Background Task Queues (BullMQ + PostgreSQL)</h2>
                    <button onClick={() => setTab("tasks")} className="text-xs font-semibold text-[#0F766E] hover:underline">
                      View Details →
                    </button>
                  </div>

                  {[
                    { label: "Automated Sweep Tasks", total: sweeps.length, ok: sweepDone, warn: sweepWarn, color: "bg-[#0F766E]" },
                    { label: "Refund Worker Execution", total: refunds.length, ok: refundDone, warn: refundWarn, color: "bg-sky-600" },
                    { label: "Webhook Delivery (5-Step Backoff)", total: webhooks.length, ok: whDone, warn: whWarn, color: "bg-[#15803D]" },
                  ].map((row) => {
                    const okPct = row.total > 0 ? Math.round((row.ok / row.total) * 100) : 100;
                    const warnPct = row.total > 0 ? Math.round((row.warn / row.total) * 100) : 0;
                    return (
                      <div key={row.label}>
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-slate-700">{row.label}</span>
                          <span className="font-mono text-slate-500">
                            {row.ok} completed / {row.warn} pending / {row.total} total
                          </span>
                        </div>
                        <div className="mt-2 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
                          <div className={`${row.color} h-full`} style={{ width: `${okPct}%` }} />
                          <div className="h-full bg-amber-400" style={{ width: `${warnPct}%` }} />
                        </div>
                      </div>
                    );
                  })}

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                    <div className="font-bold text-slate-800">Active Self-Healing Mechanisms:</div>
                    <ul className="mt-1.5 space-y-1">
                      <li>• <strong>RBF Speed-Up:</strong> Automatically replaces stuck sweep transactions &gt; 180s with the same Nonce and +20% priority fee.</li>
                      <li>• <strong>Auto-Retry 60s:</strong> Periodically re-evaluates `AWAITING_GAS` and `AWAITING_FUNDS` tasks.</li>
                    </ul>
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h2 className="text-sm font-bold text-slate-900">Recent Audit Activity</h2>
                    <button onClick={() => setTab("audit")} className="text-xs font-semibold text-[#0F766E] hover:underline">
                      View All →
                    </button>
                  </div>
                  <div className="mt-4 space-y-3">
                    {auditLogs.slice(0, 6).map((a) => (
                      <div key={a.id} className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-bold text-slate-900">{a.actionCode}</span>
                            <span className="text-[10px] text-slate-400">{new Date(a.createdAt).toLocaleTimeString("en-US")}</span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500 truncate">
                            {a.merchant?.merchantCode || "GATEWAY"} • {a.actor?.email || "System"}
                          </div>
                        </div>
                      </div>
                    ))}
                    {auditLogs.length === 0 && (
                      <p className="py-6 text-center text-xs text-slate-400">No audit records yet.</p>
                    )}
                  </div>
                </section>
              </div>
            )}

            {/* MERCHANTS TAB */}
            {tab === "merchants" && (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {merchants.map((m) => {
                  const isB = m.merchantCode === "SHOP-B";
                  return (
                    <div key={m.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:shadow-md">
                      <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-11 w-11 items-center justify-center rounded-xl text-white font-mono text-sm font-extrabold ${
                              isB ? "bg-[#9F1239]" : "bg-[#0F766E]"
                            }`}
                          >
                            {m.merchantCode.replace("SHOP-", "")}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-base font-bold text-slate-900">{m.name}</h3>
                              <StatusBadge status={m.status} />
                            </div>
                            <div className="font-mono text-xs text-slate-400">Code: {m.merchantCode} • API Key: {m.config?.apiKeyId}</div>
                          </div>
                        </div>
                        <AsyncButton
                          variant={m.status === "ACTIVE" ? "danger" : "secondary"}
                          loading={busy}
                          onClick={() => toggleMerchantStatus(m)}
                          className="text-xs px-3 py-1.5 min-h-0"
                        >
                          {m.status === "ACTIVE" ? "Suspend" : "Activate"}
                        </AsyncButton>
                      </div>

                      <div className="mt-4 space-y-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-500">Fixed Treasury Wallet:</span>
                          <AddressField address={m.config?.treasuryWalletAddress} explorerBaseUrl={EXPLORER} locked />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-500">Shop Refund Wallet:</span>
                          <AddressField address={m.config?.refundWalletAddress} explorerBaseUrl={EXPLORER} />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-500">Sweep Threshold:</span>
                          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono font-bold text-slate-800">
                            {m.config?.sweepThreshold || "0"} {TOKEN_SYMBOL}
                          </span>
                        </div>
                        <div className="flex gap-2 pt-1">
                          <input
                            value={webhookEdits[m.id] ?? m.config?.webhookUrl ?? ""}
                            onChange={(e) => setWebhookEdits((prev) => ({ ...prev, [m.id]: e.target.value }))}
                            className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] text-slate-700"
                          />
                          <AsyncButton
                            variant="secondary"
                            loading={busy}
                            onClick={() => saveMerchantWebhook(m)}
                            className="text-xs px-3 py-1.5 min-h-0"
                          >
                            Save Webhook
                          </AsyncButton>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* TASKS TAB */}
            {tab === "tasks" && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex gap-2">
                    {[
                      ["webhooks", `Webhooks (${webhooks.length})`],
                      ["sweeps", `Sweeps (${sweeps.length})`],
                      ["refunds", `Refunds (${refunds.length})`],
                    ].map(([id, label]) => (
                      <button
                        key={id}
                        onClick={() => setTaskSubTab(id as any)}
                        className={`rounded-lg px-4 py-2 text-xs font-bold ${
                          taskSubTab === id ? "bg-[#0F766E] text-white" : "border border-slate-200 bg-slate-50 text-slate-700"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setTaskOnlyAlert((v) => !v)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                        taskOnlyAlert ? "border-amber-300 bg-amber-50 text-amber-800" : "border-slate-200 bg-white text-slate-600"
                      }`}
                    >
                      {taskOnlyAlert ? "Showing: Needs Attention" : "Filter: Needs Attention"}
                    </button>
                    <AsyncButton variant="secondary" loading={busy} onClick={retryAllVisibleTasks} className="text-xs">
                      Retry All Pending/Failed
                    </AsyncButton>
                  </div>
                </div>

                {taskSubTab === "webhooks" && (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                          <th className="px-3 py-2.5">Event ID</th>
                          <th className="px-3 py-2.5">Shop</th>
                          <th className="px-3 py-2.5">Status</th>
                          <th className="px-3 py-2.5">Attempts</th>
                          <th className="px-3 py-2.5 text-right">Technical Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredWebhooks.map((wh) => (
                          <tr key={wh.id} className="hover:bg-slate-50/70">
                            <td className="px-3 py-3 font-mono">{wh.eventId}</td>
                            <td className="px-3 py-3 font-semibold">{wh.merchant?.merchantCode}</td>
                            <td className="px-3 py-3"><StatusBadge status={wh.status} /></td>
                            <td className="px-3 py-3 font-mono">{wh.attemptCount} / 5</td>
                            <td className="px-3 py-3 text-right">
                              {wh.status !== "SUCCEEDED" && (
                                <AsyncButton variant="secondary" className="text-xs px-2.5 py-1 min-h-0" onClick={() => replayWebhook(wh.id)}>
                                  Replay Now
                                </AsyncButton>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {taskSubTab === "sweeps" && (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                          <th className="px-3 py-2.5">Shop</th>
                          <th className="px-3 py-2.5">Source Wallet (Invoice)</th>
                          <th className="px-3 py-2.5 text-right">Amount</th>
                          <th className="px-3 py-2.5">Status</th>
                          <th className="px-3 py-2.5">TxHash</th>
                          <th className="px-3 py-2.5 text-right">Technical Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredSweeps.map((sw) => (
                          <tr key={sw.id}>
                            <td className="px-3 py-3 font-semibold">{sw.merchant?.merchantCode}</td>
                            <td className="px-3 py-3"><AddressField address={sw.sourceAddress} explorerBaseUrl={EXPLORER} /></td>
                            <td className="px-3 py-3 text-right"><MoneyDisplay amount={sw.amountToSweep} unit={TOKEN_SYMBOL} /></td>
                            <td className="px-3 py-3"><StatusBadge status={sw.status} /></td>
                            <td className="px-3 py-3"><AddressField address={sw.sweepTxHash} explorerBaseUrl={EXPLORER} type="tx" /></td>
                            <td className="px-3 py-3 text-right">
                              {sw.status !== "COMPLETED" && (
                                <AsyncButton
                                  variant="secondary"
                                  className="text-xs px-2.5 py-1 min-h-0"
                                  onClick={() => retryBackgroundTask("sweep", sw.id)}
                                >
                                  Trigger Now
                                </AsyncButton>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {taskSubTab === "refunds" && (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                          <th className="px-3 py-2.5">Refund Code</th>
                          <th className="px-3 py-2.5">Shop</th>
                          <th className="px-3 py-2.5">Source Wallet</th>
                          <th className="px-3 py-2.5 text-right">Amount</th>
                          <th className="px-3 py-2.5">Status (Monitor Only)</th>
                          <th className="px-3 py-2.5 text-right">Technical Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredRefunds.map((rf) => (
                          <tr key={rf.id}>
                            <td className="px-3 py-3 font-mono font-bold">{rf.refundCode}</td>
                            <td className="px-3 py-3 font-semibold">{rf.merchant?.merchantCode}</td>
                            <td className="px-3 py-3">{rf.sourceWalletType}</td>
                            <td className="px-3 py-3 text-right"><MoneyDisplay amount={rf.amountRefund} unit={TOKEN_SYMBOL} /></td>
                            <td className="px-3 py-3"><StatusBadge status={rf.status} /></td>
                            <td className="px-3 py-3 text-right">
                              {["AWAITING_GAS", "AWAITING_FUNDS", "TX_SENT"].includes(rf.status) && (
                                <AsyncButton
                                  variant="secondary"
                                  className="text-xs px-2.5 py-1 min-h-0"
                                  onClick={() => retryBackgroundTask("refund", rf.id)}
                                >
                                  Trigger Now
                                </AsyncButton>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* AUDIT TAB */}
            {tab === "audit" && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="relative max-w-sm flex-1">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      value={auditSearch}
                      onChange={(e) => setAuditSearch(e.target.value)}
                      placeholder="Filter by actionCode or Shop code..."
                      className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs"
                    />
                  </div>
                  <AsyncButton
                    variant="secondary"
                    className="text-xs"
                    onClick={() =>
                      exportCsvFile(
                        "spg-gateway-audit-logs.csv",
                        ["Timestamp", "Shop", "Actor", "Action", "Metadata"],
                        auditLogs.map((a) => [
                          a.createdAt,
                          a.merchant?.merchantCode || "GATEWAY",
                          a.actor?.email || "System",
                          a.actionCode,
                          JSON.stringify(a.metadataJson),
                        ])
                      )
                    }
                  >
                    <Download className="h-3.5 w-3.5" /> Export Audit CSV
                  </AsyncButton>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                        <th className="px-3 py-2.5">Timestamp</th>
                        <th className="px-3 py-2.5">Shop</th>
                        <th className="px-3 py-2.5">Actor</th>
                        <th className="px-3 py-2.5">Action</th>
                        <th className="px-3 py-2.5">Metadata</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {auditLogs
                        .filter(
                          (a) =>
                            !auditSearch ||
                            a.actionCode.toLowerCase().includes(auditSearch.toLowerCase()) ||
                            (a.merchant?.merchantCode || "").toLowerCase().includes(auditSearch.toLowerCase())
                        )
                        .map((a) => (
                          <tr key={a.id} className="hover:bg-slate-50/70">
                            <td className="px-3 py-2.5 font-mono text-slate-500">{new Date(a.createdAt).toLocaleString("en-US")}</td>
                            <td className="px-3 py-2.5 font-semibold">{a.merchant?.merchantCode || "GATEWAY"}</td>
                            <td className="px-3 py-2.5">{a.actor?.email || "System"}</td>
                            <td className="px-3 py-2.5 font-mono font-bold text-[#0F766E]">{a.actionCode}</td>
                            <td className="px-3 py-2.5 font-mono text-[11px] text-slate-500">{JSON.stringify(a.metadataJson)}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Create Merchant Drawer */}
      <DetailDrawer
        open={drawerOpen}
        title="Add New Merchant & Shop Owner"
        subtitle="Treasury wallet is permanently locked upon creation."
        onClose={() => setDrawerOpen(false)}
      >
        <form onSubmit={createMerchant} className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-slate-700">Shop Code (e.g. SHOP-C)</label>
            <input required value={form.merchantCode} onChange={(e) => setForm({ ...form, merchantCode: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono" />
          </div>
          <div>
            <label className="font-semibold text-slate-700">Store Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </div>
          <div>
            <label className="font-semibold text-slate-700">Owner Email</label>
            <input required type="email" value={form.ownerEmail} onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </div>
          <div>
            <label className="font-semibold text-slate-700">Webhook URL</label>
            <input required value={form.webhookUrl} onChange={(e) => setForm({ ...form, webhookUrl: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono" />
          </div>
          <div>
            <label className="font-semibold text-slate-700">Fixed Treasury Wallet Address</label>
            <input required value={form.treasuryWalletAddress} onChange={(e) => setForm({ ...form, treasuryWalletAddress: e.target.value })} placeholder="0x..." className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono" />
          </div>
          <AsyncButton type="submit" loading={busy} className="w-full mt-2">
            Create Merchant & Lock Treasury
          </AsyncButton>
        </form>

        {createdResult && (
          <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 space-y-1.5">
            <div className="font-bold">Integration Credentials (Shown Once Only):</div>
            <div>API Key: <code className="font-mono">{createdResult.config.apiKeyId}</code></div>
            <div>API Secret: <code className="font-mono break-all">{createdResult.config.apiSecret}</code></div>
            <div>Webhook Secret: <code className="font-mono break-all">{createdResult.config.webhookSecret}</code></div>
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}
