import { Link, useRouterState } from "@tanstack/react-router";
import { Activity, Bot, CircleDollarSign, Database, LayoutDashboard, Radar, Target, Users } from "lucide-react";

const items=[
["/","Command Center",LayoutDashboard],
["/track","NINJA Track",Activity],
["/campaigns","Campaigns",Target],
["/commerce","Commerce",CircleDollarSign],
["/crm","CRM & Funnels",Users],
["/intelligence","Intelligence",Bot],
["/radar","Market Radar",Radar],
["/data","Data & API",Database],
] as const;

export function AppShell({children}:{children:React.ReactNode}){
 const pathname=useRouterState({select:s=>s.location.pathname});
 return <div className="min-h-screen bg-[#070b12] text-slate-100"><div className="flex min-h-screen">
 <aside className="hidden w-72 shrink-0 border-r border-white/10 bg-[#090e17] p-5 lg:block">
 <div className="px-2 py-3"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 font-black text-slate-950">N</div><div><b>NINJA PROMAX</b><p className="text-[10px] tracking-[.22em] text-blue-300">BUSINESS OS</p></div></div></div>
 <nav className="mt-8 space-y-1">{items.map(([to,label,Icon])=><Link key={to} to={to} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm ${pathname===to?"bg-blue-500/15 text-white":"text-slate-400 hover:bg-white/5 hover:text-white"}`}><Icon size={18}/>{label}</Link>)}</nav>
 <div className="mt-10 rounded-2xl border border-blue-400/15 bg-blue-500/5 p-4 text-xs text-slate-400">NINJA CORE foundation<br/><span className="text-emerald-300">● Architecture active</span></div>
 </aside>
 <section className="min-w-0 flex-1">{children}</section></div></div>
}