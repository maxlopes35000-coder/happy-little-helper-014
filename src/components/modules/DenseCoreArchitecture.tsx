import { Building2, LockKeyhole, Network, ShieldCheck, UserRound } from "lucide-react";
import type { ProjectContext } from "@/lib/ninja-data";

export function DenseCoreArchitecture({ project }: { project: ProjectContext | null | undefined }) {
  const nodes = [
    ["ORGANIZAÇÃO", project?.organizationName ?? "—", <Building2 size={15}/>],
    ["WORKSPACE", project?.workspaceName ?? "—", <Network size={15}/>],
    ["PROJETO", project?.projectName ?? "—", <UserRound size={15}/>],
    ["SEGURANÇA", "RLS + papéis", <LockKeyhole size={15}/>],
  ];

  return <section className="mt-6 grid gap-3 xl:grid-cols-[1.25fr_.75fr]">
    <article className="ninja-cyber-panel rounded-xl p-5">
      <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">NINJA CORE</p><h2 className="mt-1 text-sm font-semibold text-white">Arquitetura de comando</h2></div><Network size={17} className="text-red-300"/></div>
      <div className="mt-6 grid gap-2 sm:grid-cols-4">{nodes.map(([label, value, icon]) => <div key={label as string} className="rounded-lg border border-white/7 bg-black/20 p-4"><div className="flex items-center gap-2 text-red-300">{icon}<span className="font-mono text-[8px] text-slate-600">{label}</span></div><p className="mt-4 text-sm font-medium text-white">{value}</p><p className="mt-1 text-[8px] text-slate-700">CONTEXTO ATUAL</p></div>)}</div>
      <div className="mt-5 flex items-center gap-2 rounded-lg border border-red-400/10 bg-red-500/[.025] p-3 font-mono text-[8px] text-slate-600"><span className="h-1.5 w-1.5 rounded-full bg-red-400 shadow-[0_0_8px_rgba(255,0,51,.6)]"/> CONTEXTO ISOLADO POR PROJETO</div>
    </article>
    <article className="ninja-cyber-panel rounded-xl p-5">
      <div className="flex items-center gap-2"><ShieldCheck size={17} className="text-red-300"/><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">NINJA SHIELD</p><h2 className="text-sm font-semibold text-white">Camadas de proteção</h2></div></div>
      <div className="mt-5 space-y-2">{["Autenticação de sessão","RLS por projeto/organização","Confirmação de ações externas","Auditoria de operações","Segredos server-side"].map((item) => <div key={item} className="flex items-center gap-2 rounded-lg border border-white/7 bg-black/20 p-3 text-[9px] text-slate-400"><span className="text-red-300">●</span>{item}</div>)}</div>
    </article>
  </section>;
}
