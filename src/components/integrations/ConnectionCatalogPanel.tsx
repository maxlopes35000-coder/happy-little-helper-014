import { Button } from "@/components/ui/button";
import { Plug, Settings2, Loader2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CATALOG_SECTIONS, CONNECTION_CATALOG, type CatalogEntry } from "@/config/connection-catalog";
import { ACCESS_LABEL, CATALOG_STATE_LABEL, catalogCardState, catalogNextStep, catalogSummary, filterCatalog, type CatalogCardState, type LiveIntegrationStatus } from "@/services/connection-catalog";
import { linkParts } from "@/lib/link-parts";
import { ConnectionMethodGuide } from "./ConnectionMethodGuide";
import type { ConnectSetup } from "@/services/connect-setup";

const STATE_CLASS: Record<CatalogCardState, string> = {
  conectado_verificado: "border-emerald-400/30 text-emerald-200",
  configurada: "border-amber-400/30 text-amber-200",
  com_erro: "border-red-400/40 text-red-200",
  nao_configurada: "border-white/15 text-slate-400",
  aguardando_aprovacao: "border-sky-400/25 text-sky-200",
  modo_assistido: "border-violet-400/25 text-violet-200",
  em_breve: "border-white/10 text-slate-500",
  regra: "border-white/10 text-slate-500",
};

const STATE_ORDER: CatalogCardState[] = ["conectado_verificado", "configurada", "com_erro", "nao_configurada", "aguardando_aprovacao", "modo_assistido", "em_breve", "regra"];

/** Central de Integrações → "Catálogo completo": the 104 connections of Volume 07 with honest live status. */
export function ConnectionCatalogPanel({ live, setups, onOpenCard, connectableIds, onConnect, connecting }: { setups: ReadonlyMap<string, ConnectSetup>; connectableIds: ReadonlySet<string>; onConnect: (id: string) => Promise<void>; connecting: string | null; live: ReadonlyMap<string, LiveIntegrationStatus>; onOpenCard: (integrationId: string) => void }) {
  const [priority, setPriority] = useState("todas");
  const [section, setSection] = useState("todas");
  const [state, setState] = useState<CatalogCardState | "todas">("todas");
  const [query, setQuery] = useState("");
  const [openCode, setOpenCode] = useState<string | null>(null);
  const [limit, setLimit] = useState(24);

  const visible = useMemo(() => filterCatalog(CONNECTION_CATALOG, live, { priority, section, state, query }), [live, priority, section, state, query]);
  const summary = useMemo(() => catalogSummary(CONNECTION_CATALOG, live), [live]);

  return (
    <section className="mt-8 rounded-2xl border border-white/10 bg-black/25 p-5" aria-labelledby="catalog-title">
      <p className="text-xs font-semibold tracking-[.18em] text-red-300">CATÁLOGO COMPLETO · VOLUME 07</p>
      <h2 id="catalog-title" className="mt-1 text-lg font-semibold text-white">{CONNECTION_CATALOG.length} conexões possíveis</h2>
      <p className="mt-1 text-xs leading-5 text-slate-400">
        Todo cartão começa como "Não configurada". Só vira "Conectado e verificado" depois que o serviço responde de verdade. Serviços sem API pública ficam como "Modo assistido" (você abre a busca e registra à mão) ou "Depende de aprovação" do próprio serviço.
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Resumo por estado">
        {STATE_ORDER.filter((s) => summary.get(s)).map((s) => (
          <button key={s} type="button" onClick={() => setState(state === s ? "todas" : s)} aria-pressed={state === s} className={`rounded-full border px-2.5 py-1 text-[11px] transition hover:bg-white/5 ${STATE_CLASS[s]} ${state === s ? "bg-white/10" : ""}`}>
            {CATALOG_STATE_LABEL[s]} · {summary.get(s)}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <input value={query} onChange={(e) => { setQuery(e.target.value); setLimit(24); }} placeholder="Buscar conexão (ex.: Telegram, Pix, webhook)" aria-label="Buscar conexão" className="min-h-10 rounded-lg border border-white/10 bg-black/30 px-3 text-xs text-white outline-none focus:border-red-400/40" />
        <select value={priority} onChange={(e) => { setPriority(e.target.value); setLimit(24); }} aria-label="Prioridade" className="min-h-10 rounded-lg border border-white/10 bg-black/30 px-3 text-xs text-slate-200">
          <option value="todas">Todas as prioridades</option>
          <option value="P0">P0 — primeiro</option>
          <option value="P1">P1</option>
          <option value="P2">P2</option>
          <option value="P3">P3</option>
        </select>
        <select value={section} onChange={(e) => { setSection(e.target.value); setLimit(24); }} aria-label="Área" className="min-h-10 rounded-lg border border-white/10 bg-black/30 px-3 text-xs text-slate-200">
          <option value="todas">Todas as áreas</option>
          {CATALOG_SECTIONS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </div>

      <p className="mt-3 text-[11px] text-slate-500">{visible.length} {visible.length === 1 ? "conexão" : "conexões"} na lista</p>
      <ul className="mt-2 grid gap-2 lg:grid-cols-2">
        {visible.slice(0, limit).map((entry) => (
          <CatalogRow key={entry.code} entry={entry} setup={entry.integrationId ? setups.get(entry.integrationId) : undefined} state={catalogCardState(entry, live)} open={openCode === entry.code} onToggle={() => setOpenCode(openCode === entry.code ? null : entry.code)} onOpenCard={onOpenCard} connectable={Boolean(entry.integrationId && connectableIds.has(entry.integrationId))} onConnect={onConnect} connecting={connecting} />
        ))}
      </ul>
      {visible.length > limit ? (
        <button type="button" onClick={() => setLimit((n) => n + 24)} className="mt-3 min-h-10 rounded-lg border border-white/10 px-4 text-xs text-slate-300 hover:bg-white/5">Mostrar mais ({visible.length - limit})</button>
      ) : null}
      {!visible.length ? <p className="mt-3 text-xs text-slate-500">Nenhuma conexão com esses filtros.</p> : null}
    </section>
  );
}

function CatalogRow({ entry, setup, state, open, onToggle, onOpenCard, connectable, onConnect, connecting }: { setup?: ConnectSetup | undefined; connectable: boolean; onConnect: (id: string) => Promise<void>; connecting: string | null; entry: CatalogEntry; state: CatalogCardState; open: boolean; onToggle: () => void; onOpenCard: (id: string) => void }) {
  return (
    <li className="rounded-xl border border-white/10 bg-black/20 p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] tracking-[.12em] text-slate-600">{entry.code} · {entry.priority} · {entry.phase}</p>
          <p className="mt-0.5 text-sm font-medium text-white">{entry.name}</p>
        </div>
        <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STATE_CLASS[state]}`}>{CATALOG_STATE_LABEL[state]}</span>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <span className="rounded-md border border-white/10 px-2 py-0.5 text-[10px] text-slate-400">{ACCESS_LABEL[entry.accessKind]}</span>
        {entry.confirmDoc ? <span className="rounded-md border border-amber-400/20 px-2 py-0.5 text-[10px] text-amber-200">Confirmar na documentação oficial</span> : null}
      </div>
      {catalogNextStep(entry, state, setup) ? <p className="mt-2 text-[11px] leading-5 text-slate-300"><span className="font-semibold text-slate-100">Próximo passo:</span> {catalogNextStep(entry, state, setup)}</p> : null}
      <div className="mt-3 flex items-center justify-between gap-2">
        {connectable && entry.integrationId && state !== "conectado_verificado" ? <Button size="sm" disabled={connecting !== null} onClick={() => { const id = entry.integrationId; if (id) void onConnect(id); }}>{connecting === entry.integrationId ? <Loader2 className="animate-spin" /> : <Plug />}{connecting === entry.integrationId ? "Abrindo…" : "Conectar"}</Button> : <span className="text-xs text-muted-foreground">{state === "conectado_verificado" ? "Conta verificada" : "Consulte a disponibilidade"}</span>}
        <Button variant="ghost" size="icon" onClick={onToggle} aria-expanded={open} aria-label={`Detalhes de ${entry.name}`} title="Detalhes da conexão"><Settings2 /></Button>
      </div>
      {open ? (
        <div className="mt-3 space-y-2 rounded-lg border border-white/10 bg-black/30 p-3 text-xs leading-5 text-slate-300">
          <div className="flex flex-wrap gap-2">
            {entry.integrationId ? <Button variant="outline" size="sm" onClick={() => { const id = entry.integrationId; if (id) onOpenCard(id); }}>Configurações</Button> : null}
            {entry.appRoute ? <Button variant="outline" size="sm" asChild><Link {...linkParts(entry.appRoute.to)}>{entry.appRoute.label}</Link></Button> : null}
            {entry.urls[0] ? <Button variant="outline" size="sm" asChild><a href={entry.urls[0]} target="_blank" rel="noreferrer noopener">Site oficial ↗</a></Button> : null}
          </div>
          <p>{entry.text}</p>
          <ConnectionMethodGuide entry={entry} setup={setup} />
          {entry.access ? <p className="text-slate-400"><span className="text-slate-500">Acesso:</span> {entry.access}</p> : null}
          {entry.urls.length > 1 ? (
            <ul className="flex flex-wrap gap-x-3 gap-y-1">
              {entry.urls.map((url) => <li key={url}><a href={url} target="_blank" rel="noreferrer noopener" className="break-all text-slate-300 underline">{url.replace(/^https?:\/\//, "")}</a></li>)}
            </ul>
          ) : null}
          {!entry.integrationId && state === "nao_configurada" ? <p className="text-slate-500">Esta conexão ainda não tem cartão próprio aqui. Nada é simulado: ela continua "Não configurada" até ser construída e testada.</p> : null}
        </div>
      ) : null}
    </li>
  );
}
