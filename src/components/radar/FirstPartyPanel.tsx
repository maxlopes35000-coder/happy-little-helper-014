import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { ExternalLink, Loader2, RefreshCw, ShieldAlert } from "lucide-react";
import { Botao, Led, Selo } from "../ninja-ui";
import { getFirstPartyStatus, queryGa4Report, querySearchConsoleReport } from "@/lib/first-party-analytics.functions";
import type { Ga4Result, SearchConsoleResult } from "@/lib/first-party-analytics.server";
import type { ReportEvidence } from "@/services/intelligence/authorization-center";
import { useCurrentProject } from "@/lib/ninja-data";

const fmtInt = (n: number) => Math.round(n).toLocaleString("pt-BR");
const fmtPct = (n: number) => `${(n * 100).toFixed(2).replace(".", ",")}%`;

export function FirstPartyPanel({ onReportEvidence }: { onReportEvidence?: (id: string, evidence: ReportEvidence | null) => void }) {
  const projectQ = useCurrentProject();
  const projectId = projectQ.data?.projectId ?? "";
  const readStatus = useServerFn(getFirstPartyStatus);
  const runGsc = useServerFn(querySearchConsoleReport);
  const runGa4 = useServerFn(queryGa4Report);

  const statusQ = useQuery({
    queryKey: ["radar", "first-party-status", projectId],
    enabled: Boolean(projectId),
    queryFn: () => readStatus({ data: { projectId } }),
    staleTime: 5 * 60_000,
  });

  const [gscBusy, setGscBusy] = useState(false);
  const [gscRes, setGscRes] = useState<SearchConsoleResult | null>(null);
  const [chosenSite, setChosenSite] = useState("");

  const [ga4Busy, setGa4Busy] = useState(false);
  const [ga4Res, setGa4Res] = useState<Ga4Result | null>(null);
  const [chosenProp, setChosenProp] = useState("");

  const loadGsc = async (selectedSiteUrl?: string | null, forceRefresh = false) => {
    setGscBusy(true);
    try {
      const res = await runGsc({ data: { projectId, selectedSiteUrl: selectedSiteUrl ?? null, days: 28, forceRefresh } });
      setGscRes(res);
      onReportEvidence?.("search_console", res.status === "ok" ? { rows: res.topQueries.length + res.topPages.length, fetchedAt: res.fetchedAt } : null);
    } catch (e) {
      onReportEvidence?.("search_console", null);
      setGscRes({ status: "error", message: e instanceof Error ? e.message : "Falha ao consultar Search Console." });
    } finally {
      setGscBusy(false);
    }
  };

  const loadGa4 = async (selectedPropertyId?: string | null, forceRefresh = false) => {
    setGa4Busy(true);
    try {
      const res = await runGa4({ data: { projectId, selectedPropertyId: selectedPropertyId ?? null, days: 28, forceRefresh } });
      setGa4Res(res);
      onReportEvidence?.("ga4", res.status === "ok" ? { rows: res.channels.length + res.landingPages.length, fetchedAt: res.fetchedAt } : null);
    } catch (e) {
      onReportEvidence?.("ga4", null);
      setGa4Res({ status: "error", mode: statusQ.data?.ga4.mode ?? "unconfigured", message: e instanceof Error ? e.message : "Falha ao consultar GA4." });
    } finally {
      setGa4Busy(false);
    }
  };

  const st = statusQ.data;
  const gscLed = gscRes?.status === "ok" ? "ok" : gscRes?.status === "error" ? "erro" : st?.searchConsole.configured ? "aviso" : "desligado";
  const gscLabel =
    gscRes?.status === "ok"
      ? "Conectada e funcionando"
      : gscRes?.status === "selection_required"
        ? "Escolha a propriedade"
        : st?.searchConsole.configured
          ? "Configurada — sem coleta nesta sessão"
          : "Não conectada";

  const ga4Led = ga4Res?.status === "ok" ? "ok" : ga4Res?.status === "error" ? "erro" : st?.ga4.mode === "measurement_id_only" ? "aviso" : st?.ga4.configured ? "aviso" : "desligado";
  const ga4Label =
    ga4Res?.status === "ok"
      ? "Conectada e funcionando"
      : st?.ga4.mode === "measurement_id_only"
        ? "Aguardando autorização OAuth"
        : st?.ga4.configured
          ? "Configurada — sem coleta nesta sessão"
          : "Não conectada";

  return (
    <section aria-label="Fontes de primeira parte e provedores externos" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-mono text-[10px] tracking-[.2em] text-radar-muted">FONTES DE PRIMEIRA PARTE (BUSCA ORGÂNICA E ANALYTICS)</h3>
          <p className="mt-0.5 text-xs text-radar-muted">
            Coleta oficial sob demanda via servidor com cache de 15 min. Nenhum número é exibido sem resposta real.
          </p>
        </div>
        <Link to="/conexoes" className="radar-cut-sm inline-flex items-center gap-1.5 border border-radar-line bg-radar-surface px-2.5 py-1.5 text-[11px] text-radar-silver hover:border-radar-silver/40">
          <ExternalLink size={12} />Central de Conexões
        </Link>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {/* Google Search Console */}
        <article className="radar-cut border border-radar-line bg-radar-surface p-3.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h4 className="text-sm font-medium text-radar-silver-bright">Google Search Console</h4>
              <p className="text-[11px] text-radar-muted">Queries, páginas, cliques, impressões, CTR e posição média (28 dias).</p>
            </div>
            <Led id="fp-gsc-led" estado={gscLed} rotulo={gscLabel} codigo="sem_conexao" />
          </div>

          <p className="mt-2 text-xs text-radar-silver">{st?.searchConsole.note ?? "Verificando conexão no servidor…"}</p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Botao nivel="prata" onClick={() => void loadGsc(chosenSite || null, false)} disabled={gscBusy || !projectId || !st?.searchConsole.configured}>
              {gscBusy ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
              {gscBusy ? "Consultando…" : gscRes?.status === "ok" ? "Atualizar 28d" : "Consultar 28d"}
            </Botao>
            {gscRes?.status === "ok" ? <Selo tipo="OBSERVADO" /> : <Selo tipo="AGUARDANDO CONEXÃO" />}
          </div>

          {gscRes?.status === "selection_required" ? (
            <div className="mt-3 space-y-2 border border-radar-attention/40 bg-radar-bg p-2.5">
              <p className="text-xs text-radar-attention">Mais de uma propriedade verificada encontrada. Escolha qual consultar:</p>
              <div className="flex flex-wrap gap-2">
                <select
                  aria-label="Selecionar propriedade do Search Console"
                  value={chosenSite}
                  onChange={(e) => setChosenSite(e.target.value)}
                  className="min-w-[220px] flex-1 border border-radar-line bg-radar-surface px-2 py-1.5 text-xs text-radar-silver-bright"
                >
                  <option value="">Escolha uma propriedade verificada…</option>
                  {gscRes.candidates.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <Botao nivel="prata" disabled={!chosenSite || gscBusy} onClick={() => void loadGsc(chosenSite, true)}>Confirmar</Botao>
              </div>
            </div>
          ) : null}

          {gscRes && (gscRes.status === "error" || gscRes.status === "not_connected" || gscRes.status === "no_verified_property") ? (
            <p className="mt-2 border-l-2 border-radar-attention/60 pl-2 text-xs text-radar-attention">{gscRes.message}</p>
          ) : null}

          {gscRes?.status === "ok" ? (
            <div className="mt-3 space-y-2.5 border-t border-radar-line pt-2.5">
              <p className="font-mono text-[10px] text-radar-muted">
                Propriedade: {gscRes.siteUrl} · {gscRes.dateRange.startDate} a {gscRes.dateRange.endDate}
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="border border-radar-line bg-radar-bg p-2"><p className="font-mono text-sm text-radar-silver-bright">{fmtInt(gscRes.totals.clicks)}</p><p className="text-[10px] text-radar-muted">Cliques</p></div>
                <div className="border border-radar-line bg-radar-bg p-2"><p className="font-mono text-sm text-radar-silver-bright">{fmtInt(gscRes.totals.impressions)}</p><p className="text-[10px] text-radar-muted">Impressões</p></div>
                <div className="border border-radar-line bg-radar-bg p-2"><p className="font-mono text-sm text-radar-silver-bright">{fmtPct(gscRes.totals.ctr)}</p><p className="text-[10px] text-radar-muted">CTR</p></div>
                <div className="border border-radar-line bg-radar-bg p-2"><p className="font-mono text-sm text-radar-silver-bright">{gscRes.totals.avgPosition != null ? gscRes.totals.avgPosition.toFixed(1).replace(".", ",") : "—"}</p><p className="text-[10px] text-radar-muted">Posição média</p></div>
              </div>
              {gscRes.topQueries.length > 0 ? (
                <div>
                  <p className="mb-1 font-mono text-[10px] text-radar-muted">TOP QUERIES ({gscRes.topQueries.length})</p>
                  <ul className="space-y-1 text-xs">
                    {gscRes.topQueries.slice(0, 5).map((q) => (
                      <li key={q.key} className="flex items-center justify-between gap-2 border-b border-radar-line/50 pb-1">
                        <span className="truncate text-radar-silver-bright">{q.key}</span>
                        <span className="shrink-0 font-mono text-[11px] text-radar-muted">{fmtInt(q.clicks)} clq · {fmtInt(q.impressions)} imp</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : <p className="text-xs text-radar-muted">Sem queries registradas nesse período.</p>}
            </div>
          ) : null}
        </article>

        {/* Google Analytics 4 */}
        <article className="radar-cut border border-radar-line bg-radar-surface p-3.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h4 className="text-sm font-medium text-radar-silver-bright">Google Analytics 4 (GA4)</h4>
              <p className="text-[11px] text-radar-muted">Sessões, usuários ativos, eventos, conversões, canais e landing pages.</p>
            </div>
            <Led id="fp-ga4-led" estado={ga4Led} rotulo={ga4Label} codigo="sem_conexao" />
          </div>

          <p className="mt-2 text-xs text-radar-silver">{st?.ga4.note ?? "Verificando conexão no servidor…"}</p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Botao nivel="prata" onClick={() => void loadGa4(chosenProp || null, false)} disabled={ga4Busy || !projectId || !st?.ga4.configured}>
              {ga4Busy ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
              {ga4Busy ? "Consultando…" : "Consultar GA4 (28d)"}
            </Botao>
            {ga4Res?.status === "ok" ? <Selo tipo="OBSERVADO" /> : <Selo tipo="AGUARDANDO CONEXÃO" />}
          </div>

          {ga4Res?.status === "selection_required" ? (
            <div className="mt-3 space-y-2 border border-radar-attention/40 bg-radar-bg p-2.5">
              <p className="text-xs text-radar-attention">Mais de uma propriedade GA4 encontrada. Selecione qual consultar:</p>
              <div className="flex flex-wrap gap-2">
                <select
                  aria-label="Selecionar propriedade GA4"
                  value={chosenProp}
                  onChange={(e) => setChosenProp(e.target.value)}
                  className="min-w-[220px] flex-1 border border-radar-line bg-radar-surface px-2 py-1.5 text-xs text-radar-silver-bright"
                >
                  <option value="">Escolha uma propriedade GA4…</option>
                  {ga4Res.properties.map((p) => <option key={p.propertyId} value={p.propertyId}>{p.displayName} ({p.propertyId})</option>)}
                </select>
                <Botao nivel="prata" disabled={!chosenProp || ga4Busy} onClick={() => void loadGa4(chosenProp, true)}>Confirmar</Botao>
              </div>
            </div>
          ) : null}

          {ga4Res && (ga4Res.status === "error" || ga4Res.status === "awaiting_oauth" || ga4Res.status === "not_connected" || ga4Res.status === "no_properties") ? (
            <p className="mt-2 border-l-2 border-radar-attention/60 pl-2 text-xs text-radar-attention">{ga4Res.message}</p>
          ) : null}

          {ga4Res?.status === "ok" ? (
            <div className="mt-3 space-y-2.5 border-t border-radar-line pt-2.5">
              <p className="font-mono text-[10px] text-radar-muted">Propriedade: {ga4Res.propertyName} ({ga4Res.propertyId})</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="border border-radar-line bg-radar-bg p-2"><p className="font-mono text-sm text-radar-silver-bright">{fmtInt(ga4Res.totals.sessions)}</p><p className="text-[10px] text-radar-muted">Sessões</p></div>
                <div className="border border-radar-line bg-radar-bg p-2"><p className="font-mono text-sm text-radar-silver-bright">{fmtInt(ga4Res.totals.activeUsers)}</p><p className="text-[10px] text-radar-muted">Usuários</p></div>
                <div className="border border-radar-line bg-radar-bg p-2"><p className="font-mono text-sm text-radar-silver-bright">{fmtInt(ga4Res.totals.eventCount)}</p><p className="text-[10px] text-radar-muted">Eventos</p></div>
                <div className="border border-radar-line bg-radar-bg p-2"><p className="font-mono text-sm text-radar-silver-bright">{fmtInt(ga4Res.totals.conversions)}</p><p className="text-[10px] text-radar-muted">Conversões</p></div>
              </div>
            </div>
          ) : null}
        </article>
      </div>

      {/* Adaptadores Externos (Similarweb, Ahrefs, OpenSEO, vidIQ, ML, Shopify, Hotmart) */}
      {st?.externalAdapters?.length ? (
        <div className="radar-cut-sm border border-radar-line bg-radar-surface p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-mono text-[10px] tracking-[.2em] text-radar-muted">PROVEDORES EXTERNOS E INTELIGÊNCIA COMPETITIVA (FAIL-CLOSED)</h4>
            <span className="inline-flex items-center gap-1 text-[11px] text-radar-attention">
              <ShieldAlert size={12} />Conectores do ChatGPT não concedem credenciais a esta aplicação
            </span>
          </div>
          <div className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {st.externalAdapters.map((item) => (
              <div key={item.adapter.id} className="border border-radar-line bg-radar-bg p-2.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-medium text-radar-silver-bright">{item.adapter.name}</p>
                  <Led
                    id={`ext-${item.adapter.id}`}
                    estado={item.canExecuteInApp ? "aviso" : "desligado"}
                    rotulo={item.status === "pronto_com_credencial" ? "Credencial pronta" : item.status === "sem_credencial_app" ? "Sem credencial no app" : "Modo assistido"}
                  />
                </div>
                <p className="mt-1 text-[11px] text-radar-muted">{item.adapter.authMethod}</p>
                <p className="mt-1 text-[11px] text-radar-silver">Custo: {item.adapter.knownCost}</p>
                <p className="mt-1 text-[10px] text-radar-muted">{item.adapter.guardrail}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}