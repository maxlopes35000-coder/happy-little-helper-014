import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, HelpCircle, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Botao, Esqueleto, EstadoVazio, Led, LogoMarca, Selo } from "../ninja-ui";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { collectRadarSourceNow } from "@/lib/radar.functions";
import { radarKeys, useRadarCollections, useRadarSources, type RadarCollection } from "@/lib/radar-data";
import { CONNECTION_GUIDES, KIND_LABEL, STATE_LABEL, STATE_TONE, sourceIndicator, cadenceLabel, formatDuration, manualCollectBlockReason, type RadarSource, type StateTone } from "@/services/radar/sources";
import { AUDIT_STATUS_LABEL, UNIVERSAL_PROVIDER_REGISTRY, classifyProviderStatus, summarizeProviderAudit, type ProviderAuditStatus } from "@/services/intelligence/provider-architecture";
import { summarizeCollectionEfficiency } from "@/services/intelligence/cache-efficiency";
import { FirstPartyPanel } from "./FirstPartyPanel";

const TONE_CLASS: Record<StateTone, string> = {
  positivo: "border-radar-positive/40 text-radar-positive",
  atencao: "border-radar-attention/40 text-radar-attention",
  perigo: "border-radar-danger/50 text-radar-danger",
  info: "border-radar-info/40 text-radar-info",
  neutro: "border-radar-line text-radar-muted",
};

const ago = (iso: string | null, now: Date) => (iso ? `há ${formatDuration((now.getTime() - new Date(iso).getTime()) / 60_000)}` : "—");
const until = (iso: string | null, now: Date) => {
  if (!iso) return "—";
  const m = (new Date(iso).getTime() - now.getTime()) / 60_000;
  return m <= 0 ? "na próxima rodada (de hora em hora)" : `em ${formatDuration(m)}`;
};

export function RadarSourcesHealth() {
  const sources = useRadarSources();
  const collections = useRadarCollections();
  const [guide, setGuide] = useState<RadarSource | null>(null);
  const [statusFilter, setStatusFilter] = useState<"todos" | ProviderAuditStatus>("todos");
  const [kindFilter, setKindFilter] = useState<"todos" | RadarSource["kind"]>("todos");
  const [queryText, setQueryText] = useState("");
  const now = new Date();

  if (sources.isLoading) return <Esqueleto linhas={5} />;
  if (sources.error) return <div className="d7-sources flex flex-wrap items-center gap-3"><Led id="d7-fontes-erro" estado="erro" rotulo="Não foi possível ler as fontes" codigo="rede" /><Botao nivel="prata" onClick={() => void sources.refetch()}>Tentar de novo</Botao></div>;
  const list = sources.data ?? [];
  if (!list.length) return <EstadoVazio icone={HelpCircle} titulo="Nenhuma fonte cadastrada" texto="Ainda sem sinal de fontes neste catálogo." />;

  const lastBySource = new Map<string, RadarCollection>();
  for (const c of collections.data ?? []) if (!lastBySource.has(c.source_id)) lastBySource.set(c.source_id, c);
  const sourceBySlug = new Map(list.map((s) => [s.slug, s]));
  const auditRecords = UNIVERSAL_PROVIDER_REGISTRY.map((spec) => {
    const liveSource = spec.radarSlug ? sourceBySlug.get(spec.radarSlug) ?? null : null;
    const lastRun = liveSource ? lastBySource.get(liveSource.id) ?? null : null;
    return classifyProviderStatus({
      spec,
      liveSource,
      rowsObserved: lastRun?.status === "sucesso" ? Math.max(1, lastRun.rows_written) : liveSource?.state === "conectada" && liveSource.last_ok_at ? 1 : 0,
      now,
    });
  });
  const auditBySlug = new Map(auditRecords.filter((r) => r.spec.radarSlug).map((r) => [r.spec.radarSlug!, r.status]));
  const auditSummary = summarizeProviderAudit(auditRecords);
  const efficiency = summarizeCollectionEfficiency(list, collections.data ?? [], now);
  const normalizedQ = queryText.trim().toLowerCase();
  const filteredList = list.filter((s) => {
    if (kindFilter !== "todos" && s.kind !== kindFilter) return false;
    if (statusFilter !== "todos" && auditBySlug.get(s.slug) !== statusFilter) return false;
    if (normalizedQ && !`${s.name} ${s.delivers} ${s.coverage}`.toLowerCase().includes(normalizedQ)) return false;
    return true;
  });
  const groups: Array<{ title: string; items: RadarSource[] }> = [
    { title: "Funcionam hoje, sem credencial", items: filteredList.filter((s) => s.collector_status === "pronto" && !s.credential_env.length) },
    { title: "API oficial — precisa de credencial sua", items: filteredList.filter((s) => s.kind === "api_oficial" && s.credential_env.length) },
    { title: "Dependem de aprovação ou conta de afiliado", items: filteredList.filter((s) => s.kind === "aprovacao") },
    { title: "Modo assistido (link pronto + registro manual, nunca raspar)", items: filteredList.filter((s) => s.kind === "assistido") },
    { title: "Dados da própria plataforma", items: filteredList.filter((s) => s.kind === "interno") },
  ];

  return (
    <div className="d7-sources space-y-6">
      {collections.error ? <Led id="d7-coletas-parcial" estado="aviso" rotulo="Fontes carregadas; histórico não verificado" codigo="rede" /> : null}
      <FirstPartyPanel />
      <section aria-label="Resumo da auditoria universal de provedores" className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {(Object.keys(AUDIT_STATUS_LABEL) as Array<keyof typeof AUDIT_STATUS_LABEL>).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setStatusFilter((prev) => (prev === k ? "todos" : k))}
            className={`radar-cut-sm border p-2.5 text-left transition ${statusFilter === k ? "border-radar-silver bg-radar-bg" : "border-radar-line bg-radar-surface hover:border-radar-silver/40"}`}
          >
            <p className="font-mono text-lg text-radar-silver-bright">{auditSummary.counts[k]}</p>
            <p className="mt-0.5 text-[10px] leading-tight text-radar-muted">{AUDIT_STATUS_LABEL[k]}</p>
          </button>
        ))}
      </section>
      <section aria-label="Filtros da central de conexões" className="flex flex-wrap items-center gap-2 border border-radar-line bg-radar-surface p-2.5">
        <input
          type="search"
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          placeholder="Filtrar fonte por nome, cobertura ou entrega…"
          aria-label="Filtrar fontes"
          className="min-w-[200px] flex-1 border border-radar-line bg-radar-bg px-2.5 py-1.5 text-xs text-radar-silver-bright placeholder:text-radar-muted"
        />
        <select
          aria-label="Filtrar por categoria de acesso"
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value as "todos" | RadarSource["kind"])}
          className="border border-radar-line bg-radar-bg px-2 py-1.5 text-xs text-radar-silver"
        >
          <option value="todos">Todas as categorias</option>
          <option value="api_oficial">API oficial</option>
          <option value="publica">Pública</option>
          <option value="aprovacao">Aprovação / Afiliado</option>
          <option value="assistido">Modo assistido</option>
          <option value="interno">Plataforma</option>
        </select>
        {statusFilter !== "todos" || kindFilter !== "todos" || queryText ? (
          <Botao nivel="fantasma" onClick={() => { setStatusFilter("todos"); setKindFilter("todos"); setQueryText(""); }}>Limpar filtros</Botao>
        ) : null}
      </section>
      <section aria-label="Eficiência, cache e cotas nas últimas 24h" className="radar-cut-sm border border-radar-line bg-radar-surface p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-mono text-[10px] tracking-[.2em] text-radar-muted">EFICIÊNCIA, CACHE E COTAS (24H)</h3>
          <span className="text-[11px] text-radar-muted">Sincronização incremental — sem chamadas extras dentro da janela</span>
        </div>
        <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <div className="border border-radar-line bg-radar-bg p-2"><p className="font-mono text-base text-radar-silver-bright">{efficiency.totalRuns24h}</p><p className="text-[10px] text-radar-muted">Coletas em 24h</p></div>
          <div className="border border-radar-line bg-radar-bg p-2"><p className="font-mono text-base text-radar-silver-bright">{efficiency.totalRows24h.toLocaleString("pt-BR")}</p><p className="text-[10px] text-radar-muted">Sinais gravados</p></div>
          <div className="border border-radar-line bg-radar-bg p-2"><p className="font-mono text-base text-radar-silver-bright">{efficiency.overallSuccessRatePct != null ? `${efficiency.overallSuccessRatePct}%` : "—"}</p><p className="text-[10px] text-radar-muted">Taxa de sucesso</p></div>
          <div className="border border-radar-line bg-radar-bg p-2"><p className="font-mono text-base text-radar-positive">{efficiency.providersWithinCache}</p><p className="text-[10px] text-radar-muted">Dentro do cache</p></div>
          <div className="border border-radar-line bg-radar-bg p-2"><p className={`font-mono text-base ${efficiency.providersNearQuota > 0 ? "text-radar-attention" : "text-radar-silver-bright"}`}>{efficiency.providersNearQuota}</p><p className="text-[10px] text-radar-muted">Perto da cota (≥80%)</p></div>
        </div>
      </section>
      {groups.map((g) => g.items.length ? (
        <section key={g.title}>
          <h3 className="mb-2 font-mono text-[10px] tracking-[.2em] text-radar-muted">{g.title.toUpperCase()}</h3>
          <div className="grid gap-2 lg:grid-cols-2">
            {g.items.map((s) => <SourceCard key={s.id} source={s} last={lastBySource.get(s.id) ?? null} now={now} onGuide={() => setGuide(s)} />)}
          </div>
        </section>
      ) : null)}

      <section>
        <h3 className="mb-2 font-mono text-[10px] tracking-[.2em] text-radar-muted">ÚLTIMAS COLETAS</h3>
        {collections.data?.length ? (
          <div className="overflow-x-auto border border-radar-line">
            <table className="w-full min-w-[620px] text-left text-xs">
              <thead className="text-radar-muted"><tr><th className="p-2">Fonte</th><th className="p-2">Início</th><th className="p-2">Situação</th><th className="p-2">Linhas</th><th className="p-2">Cota usada</th><th className="p-2">Erro</th></tr></thead>
              <tbody>{collections.data.slice(0, 15).map((c) => (
                <tr key={c.id} className="border-t border-radar-line text-radar-silver">
                  <td className="p-2">{list.find((s) => s.id === c.source_id)?.name ?? "—"}</td>
                  <td className="p-2">{new Date(c.started_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })} <span className="text-radar-muted">({c.trigger})</span></td>
                  <td className={`p-2 ${c.status === "sucesso" ? "text-radar-positive" : c.status === "erro" ? "text-radar-danger" : c.status === "parcial" ? "text-radar-attention" : "text-radar-info"}`}>{c.status}</td>
                  <td className="p-2">{c.rows_written}</td><td className="p-2">{c.quota_used}</td>
                  <td className="max-w-[260px] truncate p-2 text-radar-muted" title={c.error ?? ""}>{c.error ?? "—"}</td>
                </tr>))}</tbody>
            </table>
          </div>
        ) : <p className="text-xs text-radar-muted">{collections.isLoading ? "Carregando…" : "Nenhuma coleta registrada ainda."}</p>}
      </section>

      <Dialog open={Boolean(guide)} onOpenChange={(o) => !o && setGuide(null)}>
        <DialogContent data-no-mascot className="border-radar-line bg-radar-surface text-radar-silver">
          {guide ? <GuideBody source={guide} /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SourceCard({ source: s, last, now, onGuide }: { source: RadarSource; last: RadarCollection | null; now: Date; onGuide: () => void }) {
  const qc = useQueryClient();
  const collect = useServerFn(collectRadarSourceNow);
  const [busy, setBusy] = useState(false);
  // The browser cannot see saved keys: a "waiting for credentials" row stays clickable and the server re-checks the key.
  const awaitingKey = s.state === "aguardando_credenciais";
  const block = s.collector_status === "pronto" ? manualCollectBlockReason({ source: awaitingKey ? { ...s, state: "aguardando_primeira_coleta" } : s, lastStartedAt: last?.started_at ?? null, running: last?.status === "rodando", now }) : null;
  const today = now.toISOString().slice(0, 10);
  const used = s.quota_day === today ? s.quota_used_today : 0;

  const run = async () => {
    setBusy(true);
    try {
      const r = await collect({ data: { slug: s.slug } });
      if (r.ok) toast.success(`Coleta concluída: ${r.message}`); else toast.error(r.message);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível coletar agora.");
    } finally {
      setBusy(false);
      await Promise.all([radarKeys.sources, radarKeys.collections, radarKeys.globe, radarKeys.counters].map((k) => qc.invalidateQueries({ queryKey: k })));
    }
  };

  return (
    <article className="radar-cut border border-radar-line bg-radar-surface p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <LogoMarca id={s.name} tamanho={36} />
        <div className="min-w-0">
          <h4 className="text-sm font-medium text-radar-silver-bright">{s.name}</h4>
          <p className="mt-0.5 text-[11px] text-radar-muted">{KIND_LABEL[s.kind]} · {s.coverage}</p>
        </div>
        <Led id={`d7-source-${s.id}`} estado={sourceIndicator(s)} rotulo={s.state === "conectada" && sourceIndicator(s) !== "ok" ? "Coleta ainda não verificada" : STATE_LABEL[s.state]} codigo={s.state === "expirada" ? "token_expirado" : s.state === "cota_esgotada" ? "limite" : s.state === "erro" ? "rede" : "sem_conexao"} />
      </div>
      <p className="mt-2 text-xs text-radar-silver">{s.delivers}</p>
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
        <dt className="text-radar-muted">Atualiza</dt><dd className="text-radar-silver">{cadenceLabel(s.cadence_minutes)}</dd>
        <dt className="text-radar-muted">Última coleta OK</dt><dd className="text-radar-silver">{ago(s.last_ok_at, now)}</dd>
        {s.collector_status === "pronto" ? <><dt className="text-radar-muted">Próxima</dt><dd className="text-radar-silver">{s.state === "aguardando_credenciais" ? "depois da credencial" : until(s.next_run_at, now)}</dd></> : null}
        {s.daily_quota ? <><dt className="text-radar-muted">Cota hoje</dt><dd className="text-radar-silver">{used} de {s.daily_quota.toLocaleString("pt-BR")} {s.quota_unit}</dd></> : null}
        <dt className="text-radar-muted">Coleta automática</dt><dd className="text-radar-silver">{s.collector_status === "pronto" ? "construída" : s.collector_status === "planejado" ? "planejada" : "não existe (sem API)"}</dd>
      </dl>
      {s.last_error ? <p className="mt-2 border-l-2 border-radar-attention/60 pl-2 text-[11px] text-radar-attention">{s.last_error}</p> : null}
      {!s.doc_confirmed ? <p className="mt-2 text-xs text-radar-muted"><Selo tipo="INDISPONÍVEL" /> Detalhes de acesso ainda não verificados na documentação oficial.</p> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <Botao nivel="fantasma" onClick={onGuide}><HelpCircle size={14} />Como conectar</Botao>
        {s.kind === "assistido" && s.site_url ? <a href={s.site_url} target="_blank" rel="noreferrer" className="radar-cut-sm inline-flex items-center gap-1.5 border border-radar-line px-2.5 py-1.5 text-[11px] text-radar-silver hover:border-radar-silver/40"><ExternalLink size={12} />Abrir site</a> : null}
        {s.collector_status === "pronto" ? (
          <span className="inline-flex flex-col">
            <Botao nivel="prata" onClick={run} disabled={busy || Boolean(block)}>
              {busy ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}{busy ? "Coletando…" : "Coletar agora"}
            </Botao>
            {block && !busy ? <span className="mt-1 text-[10px] text-radar-muted">{block}</span> : null}
          </span>
        ) : null}
      </div>
    </article>
  );
}

function GuideBody({ source }: { source: RadarSource }) {
  const g = CONNECTION_GUIDES[source.slug];
  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-radar-silver-bright">Como conectar: {source.name}</DialogTitle>
        <DialogDescription className="text-radar-muted">{source.delivers}</DialogDescription>
      </DialogHeader>
      {g ? (
        <div className="space-y-3 text-sm">
          <ol className="list-decimal space-y-1.5 pl-5">{g.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          {g.secretNames.length ? <p className="text-xs text-radar-muted">Nome do segredo: <span className="font-mono text-radar-silver-bright">{g.secretNames.join(", ")}</span>. Ele fica guardado no servidor; nunca no código nem no navegador.</p> : null}
          <p className="text-xs"><span className="text-radar-muted">Custo: </span>{g.cost}</p>
          {g.note ? <p className="border-l-2 border-radar-attention/60 pl-2 text-xs text-radar-attention">{g.note}</p> : null}
        </div>
      ) : <p className="text-sm text-radar-muted">Passo a passo ainda não escrito para esta fonte.</p>}
      {source.doc_url ? <a href={source.doc_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-radar-silver-bright underline"><ExternalLink size={12} />Documentação oficial</a> : null}
    </>
  );
}
