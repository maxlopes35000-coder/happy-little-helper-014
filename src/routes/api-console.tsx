import { createFileRoute } from "@tanstack/react-router";
import { Code2, KeyRound, Network, ShieldCheck } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";

export const Route = createFileRoute("/api-console")({ component: ApiConsolePage });

const resources = ["events","conversions","revenue","campaigns","metrics","creatives","attribution","products","orders"];
const scopes = ["events:write","metrics:read","orders:read","campaigns:read","attribution:read"];

function ApiConsolePage() {
  return <AppShell><main className="ninja-system-init mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8"><PageHeader eyebrow="NINJA API V1" title="API Command" description="Superfície pública versionada com autenticação por projeto, scopes, idempotência, rate limit, auditoria e DTOs sanitizados."/><div className="mt-6 grid gap-4 md:grid-cols-3"><Card icon={<Network/>} title="Endpoint" value="/api/v1/*"/><Card icon={<KeyRound/>} title="Auth" value="ninja_live_*"/><Card icon={<ShieldCheck/>} title="Isolation" value="PROJECT SCOPED"/></div><section className="mt-6 grid gap-6 lg:grid-cols-2"><article className="rounded-2xl border border-white/10 bg-black/25 p-6"><Code2 className="text-cyan-300"/><h2 className="mt-3 text-lg font-semibold text-white">Recursos V1</h2><div className="mt-4 flex flex-wrap gap-2">{resources.map((item)=><span key={item} className="rounded-lg border border-white/10 bg-white/[.02] px-3 py-2 font-mono text-xs text-slate-300">{item}</span>)}</div></article><article className="rounded-2xl border border-white/10 bg-black/25 p-6"><KeyRound className="text-[#39FF14]"/><h2 className="mt-3 text-lg font-semibold text-white">Scopes</h2><div className="mt-4 space-y-2">{scopes.map((item)=><div key={item} className="rounded-lg border border-white/10 bg-white/[.02] px-3 py-2 font-mono text-xs text-slate-300">{item}</div>)}</div><p className="mt-5 text-xs leading-5 text-slate-500">Chaves reais permanecem ocultas. A criação/revogação deve ocorrer por fluxo autorizado.</p></article></section></main></AppShell>;
}
function Card({icon,title,value}:{icon:React.ReactNode;title:string;value:string}){return <article className="rounded-2xl border border-white/10 bg-black/25 p-5"><div className="text-cyan-300">{icon}</div><p className="mt-3 text-[10px] tracking-[.18em] text-slate-500">{title}</p><p className="mt-2 font-mono text-sm text-white">{value}</p></article>}
