import { createFileRoute, Link } from "@tanstack/react-router";
import { Cloud, Code2, Github, KeyRound, PlugZap, Sparkles } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";

export const Route = createFileRoute("/plugins")({ component: PluginsPage });

const connectors = [
  ["GitHub / Code", "Código, versionamento e CI", "Disponível em Integrações", Github],
  ["Cloud / Supabase", "Banco, autenticação, RLS e migrations", "Conectado ao projeto", Cloud],
  ["Google / Meta / Ads", "Aquisição e dados de mídia", "OAuth necessário", PlugZap],
  ["NINJA AI", "Estratégia e recomendações baseadas em evidência", "Dados do projeto", Sparkles],
] as const;

function PluginsPage() {
  return <AppShell><main className="ninja-system-init mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8"><PageHeader eyebrow="NINJA PLUGINS / CONNECTORS" title="Integrações inteligentes" description="Camada de conectores do ecossistema. Um conector só aparece como ativo quando a autenticação e a sincronização reais foram verificadas."/><section className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">{connectors.map(([name,detail,status,Icon])=><article key={name} className="rounded-2xl border border-white/10 bg-black/25 p-5"><Icon className="text-cyan-300" size={21}/><h2 className="mt-4 font-semibold text-white">{name}</h2><p className="mt-2 text-sm text-slate-400">{detail}</p><p className={status.includes("Conectado")?"mt-5 text-xs text-[#39FF14]":"mt-5 text-xs text-amber-300"}>{status}</p></article>)}</section><div className="mt-6 flex flex-wrap gap-3"><Link to="/integrations" className="rounded-xl border border-cyan-300/20 bg-cyan-300/[.05] px-4 py-3 text-sm text-cyan-100">Abrir Centro de Integrações</Link><Link to="/core" className="rounded-xl border border-white/10 px-4 py-3 text-sm text-slate-300">Abrir NINJA Core</Link></div><section className="mt-6 rounded-2xl border border-[#FF0055]/15 bg-[#FF0055]/[.03] p-6"><div className="flex items-center gap-3"><KeyRound className="text-[#FF0055]"/><div><p className="font-semibold text-white">Segurança de credenciais</p><p className="mt-1 text-sm text-slate-400">Segredos permanecem no servidor/secret management; a interface nunca exibe tokens completos nem considera uma configuração parcial como conexão ativa.</p></div></div></section></main></AppShell>;
}