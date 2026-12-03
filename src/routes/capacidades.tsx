import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { AdvancedCapabilitiesLab } from "../components/capabilities/AdvancedCapabilitiesLab";
import {
  AVAILABILITY_LABEL, DOMAIN_LABEL, EXAMPLE_INTENTS, PERMISSION_LABEL, STATE_LABEL, STATE_ORDER,
  capabilities, countByState, searchCapabilities, type Capability, type Domain, type ImplementationState,
} from "../services/capability-registry";

const TITLE = "Central de capacidades — NINJA PROMAX";
const DESCRIPTION = "Todas as funções da plataforma em português: o que cada uma faz, do que precisa, quem pode usar e se já está pronta, com a prova de cada situação.";

export const Route = createFileRoute("/capacidades")({
  validateSearch: (search: Record<string, unknown>): { c?: string | undefined } => ({ c: typeof search.c === "string" ? search.c : undefined }),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CapabilitiesPage,
});

const TONE: Record<ImplementationState, string> = {
  implementado_testado: "border-emerald-400/30 text-emerald-300",
  aguardando_configuracao: "border-orange-400/40 text-orange-300",
  aguardando_credenciais: "border-orange-400/40 text-orange-300",
  parcial: "border-orange-400/30 text-orange-200",
  em_desenvolvimento: "border-white/15 text-slate-300",
  planejado: "border-white/10 text-slate-400",
  bloqueado: "border-red-400/40 text-red-300",
  indisponivel: "border-white/10 text-slate-500",
  desativado: "border-white/10 text-slate-500",
};

const DOMAINS = Array.from(new Set(capabilities.map((c) => c.domain)));

function CapabilitiesPage() {
  const { c: openId } = Route.useSearch();
  const [query, setQuery] = useState("");
  const [state, setState] = useState<ImplementationState | "todas">("todas");
  const [domain, setDomain] = useState<Domain | "todas">("todas");
  const counts = useMemo(() => countByState(), []);

  // Arriving from the Ctrl+K search: show the chosen function, unfiltered.
  useEffect(() => {
    if (!openId) return;
    setQuery(""); setState("todas"); setDomain("todas");
    window.setTimeout(() => document.getElementById(`cap-${openId}`)?.scrollIntoView({ block: "center" }), 50);
  }, [openId]);

  const visible = useMemo(() => {
    const filtered = capabilities.filter((c) => (state === "todas" || c.state === state) && (domain === "todas" || c.domain === domain));
    if (!query.trim()) return filtered;
    return searchCapabilities(query, filtered, filtered.length).map((h) => h.capability);
  }, [query, state, domain]);

  const filtering = query.trim() || state !== "todas" || domain !== "todas";

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 p-6 sm:p-8">
        <PageHeader eyebrow="NINJA CAPABILITY REGISTRY" title="Central de capacidades" description="Tudo o que a plataforma faz ou vai fazer, em uma lista só. A situação de cada função não é marcada à mão: vem da prova que existe na tela correspondente." />

        <AdvancedCapabilitiesLab />

        <section className="space-y-3" aria-label="Buscar função">
          <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 px-4 py-3 focus-within:border-red-400/40">
            <Search size={16} className="text-red-300" aria-hidden />
            <span className="sr-only">Descreva o que você quer fazer</span>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Descreva o que você quer fazer. Ex.: quero calcular a margem de um produto" className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500" />
          </label>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_INTENTS.map((ex) => (
              <button key={ex} type="button" onClick={() => setQuery(ex)} className="rounded-full border border-white/10 px-3 py-1 text-[11px] text-slate-400 transition hover:border-red-400/30 hover:text-white">{ex}</button>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-7" aria-label="Resumo por situação">
          {STATE_ORDER.filter((s) => counts[s] > 0).map((s) => (
            <button key={s} type="button" onClick={() => setState(state === s ? "todas" : s)} aria-pressed={state === s}
              className={`rounded-xl border bg-black/25 p-4 text-left transition ${state === s ? "border-red-400/50 bg-red-500/10" : "border-white/8 hover:border-white/20"}`}>
              <p className="text-[11px] leading-4 text-slate-400">{STATE_LABEL[s]}</p>
              <p className="mt-2 font-mono text-lg text-white">{counts[s]}</p>
            </button>
          ))}
        </section>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-2 text-slate-400">
            Área
            <select value={domain} onChange={(e) => setDomain(e.target.value as Domain | "todas")} className="rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-slate-200">
              <option value="todas">Todas</option>
              {DOMAINS.map((d) => <option key={d} value={d}>{DOMAIN_LABEL[d]}</option>)}
            </select>
          </label>
          <p className="text-slate-500">{visible.length} de {capabilities.length} funções</p>
          {filtering ? <button type="button" onClick={() => { setQuery(""); setState("todas"); setDomain("todas"); }} className="text-slate-400 underline hover:text-white">Limpar filtros</button> : null}
        </div>

        <p className="text-[11px] leading-5 text-slate-500">"Implementado e testado" quer dizer que a tela existe e tem teste automático das regras; não substitui o uso real. Funções que dependem de contas externas (Meta, Google, pagamentos) só funcionam depois que você conecta a conta.</p>

        <ul className="space-y-2" aria-label="Funções">
          {visible.map((c) => <CapabilityRow key={`${c.id}:${c.id === openId}`} capability={c} defaultOpen={c.id === openId} />)}
        </ul>
        {!visible.length ? <p className="rounded-xl border border-white/8 bg-black/25 px-4 py-6 text-center text-sm text-slate-400">Nenhuma função encontrada. Tente descrever com outras palavras ou limpe os filtros.</p> : null}
      </div>
    </AppShell>
  );
}

function CapabilityRow({ capability: c, defaultOpen }: { capability: Capability; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <li id={`cap-${c.id}`} className="rounded-xl border border-white/8 bg-black/25">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-start gap-3 px-4 py-3 text-left">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] text-slate-500">{DOMAIN_LABEL[c.domain]}</p>
          <p className="text-sm font-medium text-white">{c.name}</p>
          <p className="mt-1 text-xs leading-5 text-slate-400">{c.description}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span className={`rounded-md border px-2 py-0.5 text-[11px] ${TONE[c.state]}`}>{STATE_LABEL[c.state]}</span>
          <span className="text-[10px] text-slate-500">{AVAILABILITY_LABEL[c.availability]}</span>
          <ChevronDown size={14} className={`text-slate-500 transition ${open ? "rotate-180" : ""}`} aria-hidden />
        </div>
      </button>
      {open ? (
        <div className="grid gap-4 border-t border-white/6 px-4 py-4 text-xs text-slate-300 md:grid-cols-2">
          <Field label="Para que serve">{c.objective}</Field>
          <Field label="Resultado">{c.output}</Field>
          <Field label="Do que precisa"><List items={c.inputs} /></Field>
          <Field label="De onde vêm os dados"><List items={c.dataSources} /></Field>
          {c.integrations?.length ? <Field label="Contas externas"><List items={c.integrations} /></Field> : null}
          <Field label="Quem pode usar">{PERMISSION_LABEL[c.permission]}</Field>
          {c.cost ? <Field label="Custo">{c.cost}</Field> : null}
          <Field label="Quando conta como pronta"><List items={c.acceptance} /></Field>
          <Field label="Limitações"><List items={c.limitations} /></Field>
          <Field label="Prova">{c.tests.length ? `Teste automático: ${c.tests.length} arquivo${c.tests.length === 1 ? "" : "s"}` : "Sem teste automático"}{c.screen ? " · situação lida no Diagnóstico do sistema" : " · ainda sem tela"}</Field>
          <Field label="Histórico">{c.changelog.map((h) => `${h.date.split("-").reverse().join("/")} — ${h.note}`).join(" · ")}</Field>
          <div className="md:col-span-2">
            {c.nextAction.href ? (
              <Link to={c.nextAction.href} className="inline-flex rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-1.5 text-xs text-white hover:bg-red-500/20">{c.nextAction.label}</Link>
            ) : <p className="text-slate-400">Próximo passo: {c.nextAction.label}</p>}
          </div>
        </div>
      ) : null}
    </li>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><p className="mb-1 text-[11px] text-slate-500">{label}</p><div className="leading-5">{children}</div></div>;
}

function List({ items }: { items: string[] }) {
  if (!items.length) return <span className="text-slate-500">—</span>;
  return <ul className="list-disc space-y-0.5 pl-4">{items.map((i) => <li key={i}>{i}</li>)}</ul>;
}
