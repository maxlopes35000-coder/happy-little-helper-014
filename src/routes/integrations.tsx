import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { INTEGRATION_CATEGORIES, INTEGRATIONS, type IntegrationDefinition, type IntegrationStatus } from "../config/integrations";

type ReadinessItem = IntegrationDefinition & { checkedAt: string; source: string; reason?: string };


export const Route = createFileRoute("/integrations")({ component: IntegrationsPage });

const statusLabel: Record<IntegrationStatus, string> = {
  connected: "CONECTADO",
  configured: "CONFIGURADO",
  not_connected: "NÃO CONECTADO",
  error: "ERRO",
  soon: "EM BREVE",
};

const statusClass: Record<IntegrationStatus, string> = {
  connected: "text-emerald-300 border-emerald-400/20 bg-emerald-500/10",
  configured: "text-cyan-300 border-cyan-400/20 bg-cyan-500/10",
  not_connected: "text-red-300 border-red-400/20 bg-red-500/10",
  error: "text-amber-300 border-amber-400/20 bg-amber-500/10",
  soon: "text-slate-400 border-white/10 bg-white/[.03]",
};

function IntegrationsPage() {
  const [selected, setSelected] = useState<string | null>(null);
  const [category, setCategory] = useState("all");
  const [readiness, setReadiness] = useState<ReadinessItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshReadiness = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/integrations/readiness", { credentials: "include" });
      if (!response.ok) throw new Error("Não foi possível verificar as integrações.");
      const payload = (await response.json()) as { integrations?: Array<ReadinessItem> };
      setReadiness(payload.integrations ?? []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Falha ao verificar integrações.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void refreshReadiness(); }, []);

  const visible = useMemo(
    () => category === "all" ? INTEGRATIONS : INTEGRATIONS.filter((integration) => integration.category === category),
    [category],
  );

  const effective = readiness.length ? readiness : INTEGRATIONS.map((integration) => ({ ...integration, checkedAt: "", source: "registry" }));
  const connected = effective.filter((integration) => integration.status === "connected").length;
  const configured = effective.filter((integration) => integration.status === "configured").length;

  return (
    <AppShell>
      <main className="ninja-system-init mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <PageHeader
          eyebrow="NINJA INTEGRATIONS"
          title="Central de Integrações"
          description="Um único registry para identidade, autenticação, escopos, sincronização, webhooks e origem dos dados."
        />

        <section className="mt-6 grid gap-3 sm:grid-cols-3">
          <StatusCard label="Conectadas" value={connected} detail={loading ? "Verificando providers…" : "Somente conexão realmente validada."} />
          <StatusCard label="Configuradas" value={configured} detail="Credenciais presentes, sem confirmação externa." />
          <StatusCard label="Catálogo" value={INTEGRATIONS.length} detail="Providers registrados no sistema." />
          <div className="sm:col-span-3 flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-black/20 p-3">
            <button type="button" onClick={() => void refreshReadiness()} disabled={loading} className="rounded-lg border border-red-400/30 px-3 py-2 text-xs text-red-100 disabled:opacity-50">{loading ? "Verificando…" : "Verificar agora"}</button>
            {readiness[0]?.checkedAt && <span className="text-xs text-slate-500">Última verificação: {new Date(readiness[0].checkedAt).toLocaleString("pt-BR")}</span>}
            {error && <span className="text-xs text-amber-300">{error}</span>}
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-cyan-400/20 bg-cyan-500/[.03] p-5">
          <p className="text-xs font-semibold tracking-[.18em] text-cyan-300">REGRA DE EVIDÊNCIA</p>
          <p className="mt-2 text-sm leading-6 text-slate-300">
            O Ninja só pode mostrar <strong className="text-white">CONECTADO</strong> depois de autenticação válida e uma verificação real do provider. Falha, token expirado ou ausência de credencial nunca vira conexão simulada.
          </p>
        </section>

        <div className="mt-6 flex flex-wrap gap-2">
          <FilterButton active={category === "all"} onClick={() => setCategory("all")}>Todas</FilterButton>
          {INTEGRATION_CATEGORIES.map((item) => (
            <FilterButton key={item.id} active={category === item.id} onClick={() => setCategory(item.id)}>{item.label}</FilterButton>
          ))}
        </div>

        <section className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((integration) => {
            const open = selected === integration.id;
            return <IntegrationCard key={integration.id} integration={integration} open={open} onToggle={() => setSelected(open ? null : integration.id)} />;
          })}
        </section>

        <section className="mt-6 rounded-2xl border border-amber-400/20 bg-amber-500/[.04] p-5">
          <h2 className="font-semibold text-white">Próxima camada operacional</h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            O registry agora separa provider, método de autenticação, capacidades e requisitos. A próxima camada da B3 liga cada item aos endpoints server-side de readiness, OAuth, sincronização, webhooks, logs e renovação de credenciais, sem expor segredos no navegador.
          </p>
        </section>
      </main>
    </AppShell>
  );
}

function IntegrationCard({ integration, open, onToggle }: { integration: IntegrationDefinition; open: boolean; onToggle: () => void }) {
  return (
    <article className="rounded-2xl border border-white/10 bg-black/25 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs tracking-[.14em] text-slate-600">{integration.category.toUpperCase()}</p>
          <h2 className="mt-1 font-semibold text-white">{integration.name}</h2>
        </div>
        <span className={"rounded-full border px-2 py-1 text-[10px] font-semibold tracking-wider " + statusClass[integration.status]}>{statusLabel[integration.status]}</span>
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-400">{integration.description}</p>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {integration.capabilities.map((capability) => <span key={capability} className="rounded-md border border-white/10 px-2 py-1 text-[10px] text-slate-500">{capability}</span>)}
      </div>
      <button type="button" onClick={onToggle} className="mt-5 min-h-10 rounded-lg border border-red-400/30 px-3 py-2 text-xs text-red-100 transition hover:bg-red-500/10">
        {open ? "Ocultar detalhes" : "Ver requisitos"}
      </button>
      {open && (
        <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-3">
          <p className="text-[10px] font-semibold tracking-[.15em] text-slate-500">AUTENTICAÇÃO · {integration.auth.toUpperCase()}</p>
          <ul className="mt-3 space-y-2 text-xs text-slate-400">{integration.requirements.map((item) => <li key={item}>• {item}</li>)}</ul>
        </div>
      )}
    </article>
  );
}

function StatusCard({ label, value, detail }: { label: string; value: number; detail: string }) {
  return <article className="rounded-2xl border border-white/10 bg-black/25 p-5"><p className="text-xs tracking-[.14em] text-slate-500">{label}</p><p className="mt-2 text-3xl font-semibold text-white">{value}</p><p className="mt-1 text-xs text-slate-600">{detail}</p></article>;
}

function FilterButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return <button type="button" onClick={onClick} className={active ? "rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs text-red-100" : "rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs text-slate-500"}>{children}</button>;
}
