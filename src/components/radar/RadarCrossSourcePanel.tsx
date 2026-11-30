import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Globe2, ShieldAlert } from "lucide-react";
import { useRadarCrossSourceSignals } from "@/lib/radar-data";
import {
  buildCrossSourceIntelligence,
  filterIntelligenceRecommendations,
  type ConfidenceLevel,
} from "@/services/intelligence/cross-source-engine";
import { EvidenceBadge } from "./EvidenceBadge";
import { EmptyState, Panel } from "./radar-ui";

const LEVEL_CLASS: Record<ConfidenceLevel, string> = {
  alto: "border-radar-positive/40 text-radar-positive",
  moderado: "border-radar-attention/40 text-radar-attention",
  baixo: "border-radar-line text-radar-muted",
};

export function RadarCrossSourcePanel() {
  const q = useRadarCrossSourceSignals();
  const [country, setCountry] = useState("TODOS");
  const [onlyMultiSource, setOnlyMultiSource] = useState(true);

  const allRecs = useMemo(() => {
    if (!q.data) return [];
    return buildCrossSourceIntelligence({
      signals: q.data.signals,
      dates: q.data.dates,
      countryNames: q.data.countryNames,
    });
  }, [q.data]);

  const countries = useMemo(
    () => [...new Map(allRecs.map((r) => [r.countryCode, r.countryName])).entries()].sort((a, b) => a[1].localeCompare(b[1])),
    [allRecs],
  );

  const filtered = useMemo(
    () => filterIntelligenceRecommendations(allRecs, { countryCode: country, onlyMultiSource }),
    [allRecs, country, onlyMultiSource],
  );

  return (
    <Panel kicker="MOTOR DE INTELIGÊNCIA · CRUZAMENTO MULTI-FONTE" title="Sinais cruzados entre fontes oficiais">
      <p className="mb-3 text-[11px] text-radar-muted">
        Cruza sinais frescos de Google Trends, YouTube, Google Ads Planejador, Wikimedia, Banco Mundial e feriados oficiais.
        Busca e visualizações indicam atenção — nunca vendas ou lucro.
      </p>

      <div className="mb-4 flex flex-wrap items-center gap-3 text-xs">
        <label className="flex items-center gap-2 text-radar-silver">
          <span className="text-[11px] text-radar-muted">País</span>
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="radar-cut-sm border border-radar-line bg-radar-bg px-2.5 py-1 text-xs text-radar-silver-bright"
          >
            <option value="TODOS">Todos os países ({countries.length})</option>
            {countries.map(([iso, name]) => (
              <option key={iso} value={iso}>{name} ({iso})</option>
            ))}
          </select>
        </label>

        <label className="flex cursor-pointer items-center gap-2 text-[11px] text-radar-silver">
          <input
            type="checkbox"
            checked={onlyMultiSource}
            onChange={(e) => setOnlyMultiSource(e.target.checked)}
            className="accent-radar-silver-bright"
          />
          Somente convergência multi-fonte (2+ fontes)
        </label>
      </div>

      {q.isLoading ? (
        <p className="text-xs text-radar-muted">Analisando sinais recentes das fontes oficiais…</p>
      ) : q.error ? (
        <p role="alert" className="text-xs text-radar-danger">Não foi possível ler os sinais multi-fonte agora.</p>
      ) : !filtered.length ? (
        <EmptyState title="Nenhuma convergência encontrada com os filtros atuais.">
          Desmarque o filtro multi-fonte ou selecione outro país para inspecionar sinais individuais frescos.
        </EmptyState>
      ) : (
        <ol className="space-y-3">
          {filtered.slice(0, 12).map((rec) => (
            <li key={rec.id} className="radar-cut-sm border border-radar-line bg-radar-bg p-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-radar-silver-bright">{rec.oportunidade}</p>
                  <p className="mt-0.5 text-[11px] text-radar-muted">
                    Fontes: {rec.fontesUtilizadas.join(" · ")} · Atualizado em {new Date(rec.dataAtualizacao).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`radar-cut-sm border px-2 py-0.5 font-mono text-[10px] uppercase ${LEVEL_CLASS[rec.grauConfianca.nivel]}`}>
                    Confiança {rec.grauConfianca.nivel} · {rec.grauConfianca.score}/100
                  </span>
                  <EvidenceBadge
                    badge="ESTIMADO"
                    provenance={{
                      source: rec.fontesUtilizadas.join(", "),
                      collectedAt: rec.dataAtualizacao,
                      method: rec.grauConfianca.explicacao,
                      limitations: rec.riscos[0] ?? null,
                    }}
                  />
                </div>
              </div>

              <p className="mt-2 text-xs text-radar-silver">{rec.justificativa}</p>

              <div className="mt-2.5 grid gap-2 md:grid-cols-2">
                <div className="border border-radar-line/70 p-2">
                  <p className="font-mono text-[10px] tracking-[.14em] text-radar-muted">DADOS OBSERVADOS</p>
                  <ul className="mt-1 space-y-1 text-[11px] text-radar-silver">
                    {rec.dadosObservados.map((f) => (
                      <li key={`${rec.id}-${f.sourceSlug}`}>• <span className="text-radar-silver-bright">{f.sourceName}:</span> {f.summary}</li>
                    ))}
                  </ul>
                </div>
                <div className="border border-radar-line/70 p-2">
                  <p className="font-mono text-[10px] tracking-[.14em] text-radar-muted">ESTIMATIVAS E RISCOS</p>
                  <ul className="mt-1 space-y-1 text-[11px] text-radar-silver">
                    {rec.estimativas.map((e) => <li key={e}>• {e}</li>)}
                  </ul>
                  <ul className="mt-1.5 space-y-1 text-[11px] text-radar-attention">
                    {rec.riscos.map((r) => (
                      <li key={r} className="flex items-start gap-1">
                        <ShieldAlert size={12} className="mt-0.5 shrink-0" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-radar-line/70 pt-2 text-[11px]">
                <p className="text-radar-silver"><span className="font-mono text-[10px] text-radar-muted">PRÓXIMA AÇÃO:</span> {rec.proximaAcao}</p>
                <Link to="/radar" search={{ pais: rec.countryCode }} className="inline-flex items-center gap-1 text-radar-silver-bright underline">
                  <Globe2 size={12} />Ver no globo
                </Link>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}