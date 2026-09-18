import { createFileRoute } from "@tanstack/react-router";
import { Building2, ShieldCheck, UserRound } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { CoreManager } from "../components/core/CoreManager";
import { PageHeader } from "../components/ui/PageHeader";

export const Route = createFileRoute("/settings")({ component: SettingsPage });

function SettingsPage() {
  return <AppShell><main className="ninja-system-init mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8"><PageHeader eyebrow="ACCOUNT / ORGANIZATION / RBAC" title="Configurações do Command Center" description="Conta, organização, workspace, projeto e controles de acesso permanecem separados por tenant."/><div className="mb-6 grid gap-4 md:grid-cols-3"><Card icon={<UserRound/>} title="Conta" text="Sessão e identidade autenticadas."/><Card icon={<Building2/>} title="Organização" text="Estrutura multi-tenant do negócio."/><Card icon={<ShieldCheck/>} title="RBAC" text="Papéis e permissões protegidos." /></div><CoreManager/></main></AppShell>;
}
function Card({icon,title,text}:{icon:React.ReactNode;title:string;text:string}){return <article className="rounded-2xl border border-white/10 bg-black/25 p-5"><div className="text-cyan-300">{icon}</div><p className="mt-3 font-semibold text-white">{title}</p><p className="mt-2 text-xs leading-5 text-slate-500">{text}</p></article>}
