import { createFileRoute } from "@tanstack/react-router";
import {
  Activity, Bell, Bot, Boxes, ChevronRight, CircleDollarSign, Database,
  Globe2, LayoutDashboard, Menu, Radar, Search, Settings, ShieldCheck,
  Target, TrendingUp, Users, Zap
} from "lucide-react";

export const Route = createFileRoute("/")({ component: Index });

const nav = [
  { label: "Command Center", icon: LayoutDashboard, active: true },
  { label: "NINJA Track", icon: Activity },
  { label: "Campaigns", icon: Target },
  { label: "Commerce", icon: CircleDollarSign },
  { label: "CRM & Funnels", icon: Users },
  { label: "Intelligence", icon: Bot },
  { label: "Market Radar", icon: Radar },
  { label: "Data & API", icon: Database },
];

function Metric({ label, value, change }: { label: string; value: string; change: string }) {
  return <div className="rounded-2xl border border-white/8 bg-white/[0.035] p-5 backdrop-blur">
    <p className="text-xs font-medium uppercase tracking-[0.16em] text-slate-500">{label}</p>
    <div className="mt-3 flex items-end justify-between gap-3">
      <strong className="text-2xl font-semibold tracking-tight text-white">{value}</strong>
      <span className="rounded-full bg-emerald-400/10 px-2.5 py-1 text-xs font-medium text-emerald-300">{change}</span>
    </div>
  </div>;
}

function Index() {
  return (
    <main className="min-h-screen bg-[#070b12] text-slate-100">
      <div className="fixed inset-0 pointer-events-none opacity-50 [background:radial-gradient(circle_at_75%_5%,rgba(37,99,235,.16),transparent_28%),radial-gradient(circle_at_15%_80%,rgba(16,185,129,.08),transparent_25%)]" />
      <div className="relative flex min-h-screen">
        <aside className="hidden w-72 shrink-0 border-r border-white/8 bg-[#090e17]/90 p-5 lg:flex lg:flex-col">
          <div className="flex items-center gap-3 px-2 py-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 font-black text-slate-950">N</div>
            <div><h1 className="font-semibold tracking-wide text-white">NINJA PROMAX</h1><p className="text-[10px] uppercase tracking-[.22em] text-blue-300">Business OS</p></div>
          </div>
          <nav className="mt-8 space-y-1">
            {nav.map(({label, icon: Icon, active}) => <button key={label} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${active ? "bg-blue-500/15 text-white ring-1 ring-blue-400/20" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}>
              <Icon size={18} /> {label}
            </button>)}
          </nav>
          <div className="mt-auto rounded-2xl border border-blue-400/15 bg-blue-500/5 p-4">
            <ShieldCheck className="text-blue-300" size={22} />
            <p className="mt-3 text-sm font-medium text-white">Core status</p>
            <p className="mt-1 text-xs leading-5 text-slate-400">Base architecture initialized. External integrations remain isolated.</p>
            <div className="mt-4 flex items-center gap-2 text-xs text-emerald-300"><span className="h-2 w-2 rounded-full bg-emerald-400" /> Core ready</div>
          </div>
          <button className="mt-4 flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 hover:bg-white/5"><Settings size={18}/> Settings</button>
        </aside>

        <section className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-20 items-center justify-between border-b border-white/8 px-5 sm:px-8">
            <div className="flex items-center gap-4">
              <button className="lg:hidden"><Menu /></button>
              <div className="hidden sm:flex items-center gap-2 rounded-xl border border-white/8 bg-white/[0.025] px-3 py-2 text-sm text-slate-500"><Search size={16}/> Search platform...</div>
            </div>
            <div className="flex items-center gap-3">
              <button className="rounded-xl border border-white/8 p-2.5 text-slate-400 hover:text-white"><Bell size={18}/></button>
              <div className="flex items-center gap-3 rounded-xl border border-white/8 bg-white/[0.025] px-3 py-2">
                <div className="h-7 w-7 rounded-full bg-gradient-to-br from-cyan-400 to-blue-600" />
                <div className="hidden sm:block"><p className="text-xs font-medium text-white">Operator</p><p className="text-[10px] text-slate-500">Administrator</p></div>
              </div>
            </div>
          </header>

          <div className="mx-auto w-full max-w-[1600px] flex-1 p-5 sm:p-8">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div><div className="mb-3 flex items-center gap-2 text-xs text-blue-300"><Zap size={14}/> NINJA CORE <ChevronRight size={13}/> LIVE COMMAND</div>
                <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Command Center</h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Unified operational view for campaigns, tracking, commerce, intelligence and platform infrastructure.</p>
              </div>
              <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/20"><Boxes size={17}/> Open workspace</button>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Metric label="Tracked sessions" value="—" change="Awaiting data" />
              <Metric label="Conversions" value="—" change="No source connected" />
              <Metric label="Revenue" value="—" change="Verified only" />
              <Metric label="Net profit" value="—" change="Calculation ready" />
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
              <div className="rounded-2xl border border-white/8 bg-white/[0.025] p-6">
                <div className="flex items-center justify-between"><div><h3 className="font-semibold text-white">Performance overview</h3><p className="mt-1 text-xs text-slate-500">Real metrics appear after tracking and sources are configured.</p></div><TrendingUp className="text-blue-300" size={20}/></div>
                <div className="mt-10 flex h-56 items-end gap-2">
                  {[18,28,22,38,30,48,42,58,51,68,61,78].map((h,i)=><div key={i} className="flex-1 rounded-t-lg bg-gradient-to-t from-blue-500/25 to-cyan-300/60" style={{height:`${h}%`}} />)}
                </div>
                <div className="mt-4 flex justify-between text-[11px] text-slate-600"><span>Data source</span><span>Event stream</span><span>Attribution</span><span>Profit</span></div>
              </div>

              <div className="rounded-2xl border border-white/8 bg-white/[0.025] p-6">
                <div className="flex items-center justify-between"><div><h3 className="font-semibold text-white">Platform readiness</h3><p className="mt-1 text-xs text-slate-500">Initial implementation state</p></div><Globe2 className="text-cyan-300" size={20}/></div>
                <div className="mt-6 space-y-4">
                  {[["NINJA CORE","Initialized"],["NINJA TRACK","Architecture pending"],["NINJA DATA","Architecture pending"],["Distribution Engine","Planned"]].map(([name,status],i)=><div key={name} className="flex items-center justify-between border-b border-white/6 pb-4 last:border-0"><div><p className="text-sm text-slate-200">{name}</p><p className="mt-1 text-xs text-slate-500">{status}</p></div><span className={`h-2.5 w-2.5 rounded-full ${i===0?"bg-emerald-400":"bg-amber-400"}`} /></div>)}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}