import { createFileRoute, Link } from "@tanstack/react-router";
import { Cloud, Github, KeyRound, Link2, PlugZap, Plus, Sparkles, Webhook } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useState } from "react";

export const Route = createFileRoute("/plugins")({ component: PluginsPage });

const connectors = [
  ["GitHub / Code", "Código, versionamento e CI", "Conectado", Github],
  ["Cloud / Supabase", "Banco, autenticação, RLS e migrations", "Conectado", Cloud],
  ["Google / Meta / Ads", "Aquisição e dados de mídia", "OAuth necessário", PlugZap],
  ["OpenAI / Anthropic", "Motor de raciocínio do NINJA AI", "Credencial necessária", Sparkles],
  ["Webhooks / Custom API", "Conecte serviços externos por endpoint oficial", "Configuração necessária", Webhook],
] as const;

function PluginsPage() {
  const [customOpen, setCustomOpen] = useState(false);
  const [endpoint, setEndpoint] = useState("");
  const [message, setMessage] = useState("");

  const prepareConnection = () => {
    try {
      const url = new URL(endpoint);
      if (url.protocol !== "https:") throw new Error();
      setMessage("Endpoint válido. A conexão ainda NÃO está ativa: será necessário salvar a credencial no servidor e executar o handshake real.");
    } catch {
      setMessage("Use um endpoint HTTPS válido. Nenhuma conexão foi ativada.");
    }
  };

  return <AppShell><main className="ninja-system-init mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
    <PageHeader eyebrow="NINJA PLUGINS / CONNECTORS" title="Central de Conectores" description="Conecte serviços oficiais ao NINJA PROMAX. Cada integração possui estado próprio e só vira ATIVA depois de autenticação, validação e sincronização reais."/>
    <section className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
      {connectors.map(([name,detail,status,Icon]) => <article key={name} className="rounded-2xl border border-white/10 bg-black/25 p-5 transition hover:border-cyan-300/20">
        <div className="flex items-start justify-between gap-3"><Icon className="text-cyan-300" size={21}/><span className={status==="Conectado"?"text-[#39FF14]":"text-amber-300"}>{status}</span></div>
        <h2 className="mt-4 font-semibold text-white">{name}</h2><p className="mt-2 text-sm text-slate-400">{detail}</p>
      </article>)}
    </section>

    <section className="mt-6 rounded-2xl border border-cyan-300/15 bg-cyan-300/[.025] p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div><p className="text-[10px] tracking-[.2em] text-cyan-300">OPEN CONNECTOR SLOT</p><h2 className="mt-1 text-xl font-semibold text-white">Adicionar outro serviço</h2><p className="mt-2 max-w-2xl text-sm text-slate-400">Para qualquer ferramenta que ofereça OAuth, API oficial ou webhook, o NINJA pode manter um conector separado. Credenciais ficam no servidor; tokens nunca são colocados na URL ou no frontend.</p></div>
        <button type="button" onClick={() => setCustomOpen(v => !v)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-300/25 bg-cyan-300/[.06] px-4 py-3 text-sm text-cyan-100"><Plus size={17}/>{customOpen ? "Fechar" : "Configurar conector"}</button>
      </div>
      {customOpen ? <div className="mt-5 grid gap-3 rounded-xl border border-white/10 bg-black/20 p-4 md:grid-cols-[1fr_auto]">
        <div><label htmlFor="connector-endpoint" className="text-xs text-slate-400">Endpoint HTTPS / webhook do serviço</label><input id="connector-endpoint" value={endpoint} onChange={e => setEndpoint(e.target.value)} placeholder="https://api.exemplo.com/..." className="mt-2 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-3 text-sm text-white outline-none focus:border-cyan-300/40"/></div>
        <button type="button" onClick={prepareConnection} className="self-end rounded-lg border border-red-400/25 px-4 py-3 text-sm text-red-100 hover:bg-red-500/10">Validar endpoint</button>
        {message ? <p className="md:col-span-2 text-xs text-slate-400" role="status">{message}</p> : null}
      </div> : null}
    </section>

    <section className="mt-6 grid gap-4 lg:grid-cols-3">
      <article className="rounded-2xl border border-white/10 bg-black/20 p-5"><Link2 className="text-cyan-300"/><h3 className="mt-3 font-semibold text-white">OAuth</h3><p className="mt-2 text-sm text-slate-400">Login oficial do provedor, callback, refresh e revogação.</p></article>
      <article className="rounded-2xl border border-white/10 bg-black/20 p-5"><Webhook className="text-[#39FF14]"/><h3 className="mt-3 font-semibold text-white">Webhooks</h3><p className="mt-2 text-sm text-slate-400">Assinatura, idempotência, logs e estados de entrega.</p></article>
      <article className="rounded-2xl border border-white/10 bg-black/20 p-5"><KeyRound className="text-[#FF0055]"/><h3 className="mt-3 font-semibold text-white">Secrets</h3><p className="mt-2 text-sm text-slate-400">Chaves ficam no servidor/secret management e nunca são exibidas integralmente.</p></article>
    </section>

    <div className="mt-6 flex flex-wrap gap-3"><Link to="/integrations" className="rounded-xl border border-cyan-300/20 bg-cyan-300/[.05] px-4 py-3 text-sm text-cyan-100">Abrir Centro de Integrações / OAuth</Link><Link to="/core" className="rounded-xl border border-white/10 px-4 py-3 text-sm text-slate-300">Abrir NINJA Core / RBAC</Link></div>
  </main></AppShell>;
}
