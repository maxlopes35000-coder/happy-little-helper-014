import { Link } from "@tanstack/react-router";
import { CalendarClock, ExternalLink, Scale, Search, Sparkles, X } from "lucide-react";
import { useRadarCountryDetail, type CountrySignal } from "@/lib/radar-data";
import { useOpportunityScores } from "@/lib/global-intelligence-data";
import { topMarketOpportunities } from "@/services/radar/country-compare";
import { daysUntil, type CountryRef, type RadarOffer } from "@/services/radar/globe-points";
import { freshness, freshnessLabel } from "@/services/radar/sources";
import { EvidenceBadge } from "./EvidenceBadge";
import { LiveKeywordSearch, RadarProductsSection, Translatable } from "./RadarProductsSection";

const nf = (v: number, max = 1) => v.toLocaleString("pt-BR", { maximumFractionDigits: max });

export function RadarCountryPanel({ projectId, iso2, country, offers, demoMode, onClose }: { projectId?: string | undefined; iso2: string; country: CountryRef | undefined; offers: RadarOffer[]; demoMode: boolean; onClose: () => void }) {
  const detail = useRadarCountryDetail(demoMode ? null : iso2);
  const market = useOpportunityScores(demoMode ? undefined : projectId);
  const marketTop = topMarketOpportunities(market.data ?? [], iso2, 3);
  const now = new Date();
  const countryOffers = offers.filter((o) => o.countryCode?.toUpperCase() === iso2);
  const byTrend = { alta: countryOffers.filter((o) => o.trend === "alta"), estavel: countryOffers.filter((o) => o.trend === "estavel" || o.trend == null), baixa: countryOffers.filter((o) => o.trend === "baixa") };
  const scores = countryOffers.map((o) => o.score).filter((s): s is number => s != null);
  const signals = detail.data?.signals ?? [];
  const context = signals.filter((s) => s.signal_type === "contexto");
  const interest = signals.filter((s) => s.signal_type === "interesse").slice(0, 6);
  const videos = signals.filter((s) => s.signal_type === "video").slice(0, 5);
  const searches = signals.filter((s) => s.signal_type === "busca").slice(0, 10);
  const sources = new Map<string, CountrySignal>();
  for (const s of signals) if (!sources.has(s.source_slug)) sources.set(s.source_slug, s);

  return (
    <aside className="radar-cut border border-radar-line bg-radar-surface p-4 text-radar-silver" aria-label={`Detalhes de ${country?.name_pt ?? iso2}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] tracking-[.2em] text-radar-muted">{iso2} · {country?.continent ?? "—"}</p>
          <h3 className="mt-1 text-lg font-semibold text-radar-silver-bright">{country?.name_pt ?? iso2}</h3>
        </div>
        <button type="button" onClick={onClose} aria-label="Fechar painel do país" className="p-1 text-radar-muted hover:text-radar-silver-bright"><X size={16} /></button>
      </div>

      {demoMode ? <p className="mt-3 border border-radar-attention/40 p-2 text-xs text-radar-attention">Modo Demonstração ligado: os pontos do globo são fictícios. Desligue em Configurações → Aparência para ver os dados reais deste país.</p> : null}
      {detail.isError ? <p role="alert" className="mt-3 border border-radar-danger/40 p-2 text-xs text-radar-danger">Não foi possível ler os sinais deste país agora — os campos abaixo podem estar vazios por isso, não por falta de dado. <button type="button" className="underline" onClick={() => void detail.refetch()}>Tentar de novo</button></p> : null}

      <Section title="Nota de oportunidade">
        {scores.length ? <p className="text-2xl font-semibold text-radar-silver-bright">{Math.round(Math.max(...scores))}<span className="ml-1 text-xs text-radar-muted">/100 · maior nota entre {scores.length} oferta(s)</span></p>
          : <p className="text-xs text-radar-muted">Sem nota: nenhuma oferta com nota neste país ainda.</p>}
      </Section>

      {!demoMode && projectId ? <Section title="Oportunidades do Radar de Mercado" icon={<Sparkles size={13} />}>
        {market.isError ? <p role="alert" className="text-xs text-radar-danger">Não foi possível ler as notas agora — nenhuma nota foi estimada.</p>
          : market.isLoading ? <p className="text-xs text-radar-muted">Carregando…</p>
          : marketTop.length ? <ul className="space-y-1.5">{marketTop.map((o) => (
            <li key={o.id} className="flex items-start justify-between gap-2 text-xs">
              <span className="min-w-0"><span className="block truncate text-radar-silver-bright">{o.offerName}</span><span className="text-radar-muted">nota {Math.round(o.score!.value)}/100 · {o.score!.trend === "alta" ? "em alta" : o.score!.trend === "baixa" ? "em baixa" : "estável"}{o.score!.missingCriteria.length ? ` · falta: ${o.score!.missingCriteria.join(", ")}` : ""}</span></span>
              <EvidenceBadge badge="ESTIMADO" provenance={{ source: o.score!.sourcesUsed.length ? `Opportunity Score (${o.score!.sourcesUsed.join(", ")})` : "Opportunity Score (NINJA)", collectedAt: o.score!.calculatedAt, window: null, method: `Critérios usados: ${o.score!.criteriaUsed.join(", ") || "—"}`, confidence: "Média", limitations: "Nota calculada a partir de sinais reais; não garante venda." }} />
            </li>))}</ul>
          : <p className="text-xs text-radar-muted">Nenhuma oferta com nota calculada neste país ainda.</p>}
      </Section> : null}

      <Section title="Ofertas">
        {countryOffers.length ? (
          <div className="space-y-2">
            {(["alta", "estavel", "baixa"] as const).map((t) => byTrend[t].length ? (
              <div key={t}>
                <p className={`font-mono text-[10px] tracking-[.16em] ${t === "alta" ? "text-radar-positive" : t === "baixa" ? "text-radar-info" : "text-radar-silver"}`}>{t === "alta" ? "EM ALTA" : t === "baixa" ? "EM BAIXA" : "ESTÁVEIS"}</p>
                <ul className="mt-1 space-y-1">{byTrend[t].slice(0, 5).map((o) => <li key={o.id} className="flex justify-between gap-2 text-xs"><span className="truncate text-radar-silver-bright">{o.name}</span><span className="shrink-0 text-radar-muted">{o.score != null ? `nota ${Math.round(o.score)}` : "sem nota"}</span></li>)}</ul>
              </div>
            ) : null)}
          </div>
        ) : <p className="text-xs text-radar-muted">Nenhuma oferta registrada para este país.</p>}
      </Section>

      {!demoMode ? <RadarProductsSection projectId={projectId} iso2={iso2} demandSignals={interest.length + videos.length + searches.length} searchTerm={searches[0]?.term ?? interest[0]?.term ?? country?.name_pt ?? iso2} /> : null}

      {!demoMode ? <Section title="Buscas no Google e marketplaces" icon={<Search size={13} />}>
        {searches.length ? <ul className="space-y-1">{searches.map((s) => (
          <li key={s.id} className="flex items-start justify-between gap-2 text-xs">
            <span className="min-w-0"><span className="text-radar-silver-bright">{s.term}</span>{s.value != null ? <span className="text-radar-muted"> · {nf(s.value, 0)}{s.unit ? ` ${s.unit}` : ""}</span> : null}<Translatable text={s.term} hideOriginal /></span>
            <EvidenceBadge badge="OBSERVADO" provenance={{ source: s.source_name, collectedAt: s.collected_at, window: s.window_label, method: s.methodology, confidence: "Média", limitations: "Mostra procura, não garante venda.", url: s.source_url }} />
          </li>))}</ul> : <p className="text-xs text-radar-muted">{detail.isLoading ? "Carregando…" : "Nenhuma busca coletada deste país ainda (Google Trends, Google Ads e Mercado Livre)."}</p>}
        <LiveKeywordSearch iso2={iso2} />
      </Section> : null}

      <Section title="Datas próximas (60 dias)" icon={<CalendarClock size={13} />}>
        {detail.isLoading ? <p className="text-xs text-radar-muted">Carregando…</p> : detail.data?.dates.length ? (
          <ul className="space-y-1.5">{detail.data.dates.slice(0, 6).map((d) => {
            const days = daysUntil(d.date, now);
            return <li key={d.id} className="flex items-center justify-between gap-2 text-xs">
              <span className="min-w-0"><span className="block truncate text-radar-silver-bright">{d.local_name ?? d.name}</span><span className="text-radar-muted">{new Date(`${d.date}T12:00:00Z`).toLocaleDateString("pt-BR")} · {days === 0 ? "hoje" : `em ${days} dia(s)`}</span></span>
              <EvidenceBadge badge="OBSERVADO" provenance={{ source: "Nager.Date (feriados oficiais)", collectedAt: d.collected_at, window: "próximos 60 dias", method: "Feriados nacionais publicados pela Nager.Date para o país.", confidence: "Alta", limitations: "Só feriados nacionais; datas comerciais (Black Friday etc.) entram quando você cadastrar.", url: "https://date.nager.at" }} />
            </li>;
          })}</ul>
        ) : <p className="text-xs text-radar-muted">Nenhum feriado nacional nos próximos 60 dias nas fontes coletadas.</p>}
      </Section>

      <Section title="Contexto do país" icon={<Scale size={13} />}>
        {context.length ? <ul className="space-y-1.5">{context.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-2 text-xs">
            <span><span className="text-radar-muted">{c.term}: </span><span className="text-radar-silver-bright">{c.value != null ? (c.unit?.startsWith("%") ? `${nf(c.value)}%` : `US$ ${nf(c.value, 0)}`) : "—"}</span> <span className="text-radar-muted">({c.window_label})</span></span>
            <EvidenceBadge badge="OBSERVADO" provenance={{ source: "Banco Mundial", collectedAt: c.collected_at, window: c.window_label, method: c.methodology, confidence: "Alta", limitations: "Valor anual mais recente publicado; pode ter 1 a 2 anos de atraso.", url: c.source_url }} />
          </li>))}</ul> : <p className="text-xs text-radar-muted">{detail.isLoading ? "Carregando…" : "Sem dado do Banco Mundial para este país."}</p>}
      </Section>

      <Section title="Interesse (Wikipédia)" icon={<Sparkles size={13} />}>
        {interest.length ? <ul className="space-y-1">{interest.map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-2 text-xs">
            <a href={s.source_url ?? "#"} target="_blank" rel="noreferrer" className="min-w-0 truncate text-radar-silver-bright hover:underline">{s.term}</a>
            <EvidenceBadge badge={freshness({ lastCollectedAt: s.collected_at, cadenceMinutes: s.cadence_minutes, now }).state === "desatualizado" ? "DESATUALIZADO" : "OBSERVADO"} provenance={{ source: "Wikimedia Analytics API", collectedAt: s.collected_at, window: s.window_label, method: s.methodology, confidence: "Média", limitations: "Mostra atenção, não intenção de compra. Valores arredondados pela Wikimedia.", url: s.source_url }} />
          </li>))}</ul> : <p className="text-xs text-radar-muted">{detail.isLoading ? "Carregando…" : "A Wikimedia não publicou dados deste país (só países com volume suficiente aparecem)."}</p>}
      </Section>

      {videos.length ? <Section title="Atenção em vídeo (YouTube)">
        <ul className="space-y-1">{videos.map((v) => <li key={v.id} className="truncate text-xs"><a href={v.source_url ?? "#"} target="_blank" rel="noreferrer" className="text-radar-silver-bright hover:underline">{v.term}</a><Translatable text={v.term} hideOriginal /></li>)}</ul>
      </Section> : null}

      <Section title="Fontes que contribuíram">
        {sources.size || detail.data?.dates.length ? <ul className="space-y-1 text-[11px]">
          {[...sources.values()].map((s) => <li key={s.source_slug} className="flex justify-between gap-2"><span className="text-radar-silver-bright">{s.source_name}</span><span className="text-right text-radar-muted">{freshnessLabel({ lastCollectedAt: s.collected_at, cadenceMinutes: s.cadence_minutes, sourceSlug: s.source_slug, now })}</span></li>)}
          {detail.data?.dates.length && !sources.has("nager_feriados") ? <li className="flex justify-between gap-2"><span className="text-radar-silver-bright">Nager.Date — feriados por país</span><span className="text-radar-muted">{freshnessLabel({ lastCollectedAt: detail.data.dates[0]!.collected_at, cadenceMinutes: 1440, now })}</span></li> : null}
        </ul> : <p className="text-xs text-radar-muted">Nenhuma fonte trouxe dados deste país ainda.</p>}
      </Section>

      <div className="mt-4 grid gap-2">
        {countryOffers.length ? <Link to="/radar" search={{ aba: "ofertas" }} className="radar-cut-sm inline-flex items-center justify-center gap-2 border border-radar-silver/40 px-3 py-2 text-xs text-radar-silver-bright hover:bg-radar-silver/10"><ExternalLink size={13} />Ver ofertas e criar plano de teste</Link>
          : <Disabled label="Ver oferta" reason="Nenhuma oferta registrada neste país. Cadastre ou importe na aba Ofertas." />}
        <Link to="/radar" search={{ aba: "comparar", paises: iso2 === "BR" ? "BR,PT,US" : `BR,${iso2}` }} className="radar-cut-sm inline-flex items-center justify-center gap-2 border border-radar-line px-3 py-2 text-xs text-radar-silver hover:border-radar-silver/40">Comparar países</Link>
        <Link to="/radar" search={{ aba: "datas" }} className="radar-cut-sm inline-flex items-center justify-center gap-2 border border-radar-line px-3 py-2 text-xs text-radar-silver hover:border-radar-silver/40">Datas e sugestões deste período</Link>
      </div>
    </aside>
  );
}

function Section({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return <section className="mt-4 border-t border-radar-line pt-3"><h4 className="mb-2 flex items-center gap-1.5 font-mono text-[10px] tracking-[.18em] text-radar-muted">{icon}{title.toUpperCase()}</h4>{children}</section>;
}

function Disabled({ label, reason }: { label: string; reason: string }) {
  return <div><button type="button" disabled aria-disabled className="radar-cut-sm w-full cursor-not-allowed border border-radar-line px-3 py-2 text-xs text-radar-muted">{label}</button><p className="mt-1 text-[10px] text-radar-muted">{reason}</p></div>;
}
