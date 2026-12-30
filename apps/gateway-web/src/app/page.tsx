import Link from "next/link";
import { ArrowRight, Building2, CheckCircle2, Layers, ShieldCheck, Wallet } from "lucide-react";

export default function GatewayHomePage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0B1120] text-slate-100 flex flex-col">
      {/* Subtle Unified Deep Teal Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(15,118,110,0.22),_transparent_58%)]"
      />

      <header className="relative z-10 border-b border-slate-800/80 bg-[#0B1120]/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F766E] text-white shadow-sm ring-1 ring-teal-400/25">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <strong className="text-sm font-bold tracking-tight text-white">
                SPG — Stablecoin Payment Gateway
              </strong>
              <p className="text-xs text-slate-400">
                Multi-Tenant ERC-20 Payment Gateway &amp; Automated Fund Sweeping
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-700/80 bg-slate-900/90 px-3.5 py-1 font-mono text-xs text-slate-200">
            <span className="h-2 w-2 rounded-full bg-teal-400" />
            Ethereum Sepolia
          </span>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-16">
        <div className="mb-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-500/30 bg-teal-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-teal-300">
            <Layers className="h-3.5 w-3.5" /> Operations Control Plane
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Select Operations Portal
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
            Manage store revenue, on-chain reconciliation, dual-source refunds, or oversee multi-tenant gateway infrastructure.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Link
            href="/merchant"
            className="group cursor-pointer relative flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/75 p-7 transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-500/50 hover:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-500/10 text-teal-300 ring-1 ring-teal-500/25">
                  <Building2 className="h-5 w-5" />
                </div>
                <span className="rounded-md border border-slate-800 bg-slate-950/70 px-2.5 py-1 text-[11px] font-medium text-slate-400">
                  Shop Owner &amp; Staff
                </span>
              </div>
              <h2 className="mt-5 text-xl font-bold text-white transition-colors group-hover:text-teal-300">
                Merchant Operations
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Financial KPIs separating sales revenue from refund liabilities, late-payment &amp; extension reconciliation, sweep thresholds, CSV ledger reports, Webhook Sandbox, and refund approvals.
              </p>
              <ul className="mt-5 space-y-2 border-t border-slate-800/80 pt-4 text-xs text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-teal-400 shrink-0" />
                  Real-time KPIs &amp; On-Chain Ledger
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-teal-400 shrink-0" />
                  Refund Approvals &amp; Order Fulfillment
                </li>
              </ul>
            </div>
            <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-300">
              Open Merchant Dashboard
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </div>
          </Link>

          <Link
            href="/admin"
            className="group cursor-pointer relative flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/75 p-7 transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-500/50 hover:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-500/10 text-teal-300 ring-1 ring-teal-500/25">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <span className="rounded-md border border-slate-800 bg-slate-950/70 px-2.5 py-1 text-[11px] font-medium text-slate-400">
                  Platform Admin
                </span>
              </div>
              <h2 className="mt-5 text-xl font-bold text-white transition-colors group-hover:text-teal-300">
                Gateway Admin Console
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Onboard new merchants &amp; lock fixed treasury wallets, monitor ETH Gas Station balance with low-balance alerts, Watcher block lag, background task recovery, and global Audit Trail.
              </p>
              <ul className="mt-5 space-y-2 border-t border-slate-800/80 pt-4 text-xs text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-teal-400 shrink-0" />
                  ETH Gas Station &amp; Watcher Telemetry
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-teal-400 shrink-0" />
                  Multi-Tenant Onboarding &amp; Task Recovery
                </li>
              </ul>
            </div>
            <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-300">
              Open Admin Console
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </div>
          </Link>
        </div>
      </main>
    </div>
  );
}
