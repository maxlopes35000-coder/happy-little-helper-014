import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { Globe2 } from "lucide-react";
import { useOpportunityScores } from "@/lib/global-intelligence-data";
import { describeCoverage } from "@/services/global-intelligence/opportunity-scorer";
import { SOURCE_LABEL, type MarketSource } from "@/services/global-intelligence/types";
import { EvidenceBadge } from "./EvidenceBadge";
import { EmptyState, Panel } from "./radar-ui";
import { RadarCrossSourcePanel } from "./RadarCrossSourcePanel";
import { ExaResearchPanel } from "@/components/intelligence/ExaResearchPanel";

/** Oportunidades: offers ordered by Opportunity Score. Missing criteria are left out and the weights are renormalized (never zero-filled). */
export function RadarOpportunitiesTab({ projectId }: { projectId?: string }) {
  const q = useOpportunityScores(projectId);
  const all = useMemo(() => q.data ?? [], [q.data]);
  const ranked = useMemo(() => [...all].filter((o) => o.score).sort((a, b) => (b.score!.value - a.score!.value) || a.offerName.localeCompare(b.offerName)), [all]);
  const unscored = all.length - ranked.length;

  if (!projectId) return <EmptyState title="Entre na sua conta e escolha um projeto para ver as oportunidades." />;

  return (
    <div className="space-y-6">
      <RadarCrossSourcePanel />
      <ExaResearchPanel mode="radar" />
      <Panel kicker="OPORTUNIDADES" title="Ofertas ordenadas pela nota de oportunidade">
      <p className="mb-3 text-[11px] text-radar-muted">A nota é recalculada a cada hora só com critérios que têm dado real. Quando falta um critério, ele sai da conta e os pesos dos outros são redistribuídos — por isso cada nota mostra o que usou e o que faltou.</p>
      {q.isLoading ? <p className="text-xs text-radar-muted">Carregando…</p> : q.error ? <p role="alert" className="text-xs text-radar-danger">Não foi possível ler as notas agora.</p> : !ranked.length ? (
        <EmptyState title={all.length ? `${all.length} oferta(s) ainda sem nota.` : "Nenhuma oferta neste projeto ainda."}>
          {all.length ? "A nota aparece depois da próxima rodada automática, quando houver pelo menos um critério com dado real." : "Adicione ofertas na aba Ofertas (cadastro manual ou arquivo)."}
        </EmptyState>
      ) : (
        <ol className="space-y-2">
          {ranked.map((o, i) => (
            <li key={o.id} className="radar-cut-sm grid grid-cols-[32px_1fr_auto] items-start gap-3 border border-radar-line bg-radar-bg p-3">
              <span className="font-mono text-sm text-radar-muted">{String(i + 1).padStart(2, "0")}</span>
              <div className="min-w-0">
                <p className="truncate text-sm text-radar-silver-bright">{o.offerName}</p>
                <p className="text-[10px] tracking-[.12em] text-radar-muted">{o.countryCode ?? "SEM PAÍS"} · {o.offerType.toUpperCase()}</p>
                <p className="mt-1 text-[11px] text-radar-silver">{describeCoverage(o.score!.criteriaUsed, o.score!.missingCriteria)}</p>
                {o.countryCode ? <Link to="/radar" search={{ pais: o.countryCode }} className="mt-1 inline-flex items-center gap-1 text-[11px] text-radar-silver-bright underline"><Globe2 size={12} />Ver no globo</Link> : null}
              </div>
              <div className="text-right">
                <p className="font-mono text-2xl text-radar-silver-bright">{o.score!.value.toFixed(0)}</p>
                <EvidenceBadge badge="ESTIMADO" provenance={{ source: o.score!.sourcesUsed.map((s) => SOURCE_LABEL[s as MarketSource] ?? s).join(", ") || "Opportunity Score", collectedAt: o.score!.calculatedAt, method: "Média ponderada dos critérios com dado real; faltantes ficam de fora e os pesos são renormalizados.", limitations: o.score!.missingCriteria.length ? `Faltou: ${o.score!.missingCriteria.join(", ")}` : null }} />
              </div>
            </li>
          ))}
        </ol>
      )}
      {ranked.length && unscored ? <p className="mt-3 text-[11px] text-radar-muted">{unscored} oferta(s) ainda sem nota não entram na lista.</p> : null}
      </Panel>
    </div>
  );
}
