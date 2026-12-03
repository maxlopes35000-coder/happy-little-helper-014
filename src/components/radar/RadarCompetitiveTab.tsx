import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, ExternalLink, Radar, ShieldCheck, Sparkles, Target } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { withSessionRetry } from "@/lib/session-retry";
import { useRadarOffers } from "@/lib/radar-data";
import type { ModelingStructure } from "@/services/ad-library-reference";
import {
  buildCompetitiveIntelligence,
  type CompetitiveAdItem,
  type CompetitiveProductItem,
} from "@/services/intelligence/competitive-intelligence";
import { Esqueleto, EstadoVazio, PainelComando, Selo } from "../ninja-ui";
import { EmptyState } from "./radar-ui";
import { agoLabel } from "./radar-format";

const SATURATION_LABEL = {
  baixa: { text: "Baixa frequência observada", cls: "text-radar-silver" },
  saudavel: { text: "Frequência ativa (faixa saudável)", cls: "text-radar-positive" },
  alta: { text: "Alta frequência (atenção à saturação)", cls: "text-radar-attention" },
} as const;

export function RadarCompetitiveTab({ projectId }: { projectId?: string }) {
  const offersQ = useRadarOffers(projectId);
  const adsQ = useQuery({
    queryKey: ["radar", "competitive-ads", projectId],
    enabled: Boolean(projectId),
    staleTime: 5 * 60_000,
    queryFn: withSessionRetry(async (): Promise<CompetitiveAdItem[]> => {
      const { data, error } = await supabase
        .from("ad_reference_items")
        .select("id,source,library_id,library_url,page_name,media_type,platforms,structure,created_at")
        .eq("project_id", projectId!)
        .order("created_at", { ascending: false })
        .limit(250);
      if (error) throw error;
      return (data ?? []).map((r) => ({
        id: r.id,
        source: r.source,
        libraryId: r.library_id,
        libraryUrl: r.library_url,
        pageName: r.page_name,
        mediaType: r.media_type,
        platforms: Array.isArray(r.platforms) ? r.platforms : [],
        structure: (r.structure as ModelingStructure | null) ?? null,
        createdAt: r.created_at,
      }));
    }),
  });
  const productsQ = useQuery({
    queryKey: ["radar", "competitive-products", projectId],
    enabled: Boolean(projectId),
    staleTime: 5 * 60_000,
    queryFn: withSessionRetry(async (): Promise<CompetitiveProductItem[]> => {
      const { data, error } = await supabase
        .from("radar_products")
        .select("id,title,platform,product_kind,country_code,price,currency,commission_pct,origin,created_at,updated_at")
        .eq("project_id", projectId!)
        .order("updated_at", { ascending: false })
        .limit(250);
      if (error) throw error;
      return (data ?? []).map((p) => ({
        id: p.id,
        title: p.title,
        platform: p.platform,
        productKind: p.product_kind,
        countryCode: p.country_code,
        price: p.price == null ? null : Number(p.price),
        currency: p.currency,
        commissionPct: p.commission_pct == null ? null : Number(p.commission_pct),
        origin: p.origin,
        createdAt: p.created_at,
        updatedAt: p.updated_at,
      }));
    }),
  });

  const report = useMemo(
    () =>
      buildCompetitiveIntelligence({
        ads: adsQ.data ?? [],
        offers: offersQ.data ?? [],
        products: productsQ.data ?? [],
      }),
    [adsQ.data, offersQ.data, productsQ.data],
  );

  if (!projectId) return <EmptyState title="Entre na sua conta e escolha um projeto para ver a inteligência competitiva." />;

  const loading = offersQ.isLoading || adsQ.isLoading || productsQ.isLoading;
  const hasError = Boolean(offersQ.error || adsQ.error || productsQ.error);
  const isEmpty =
    report.totals.adReferences === 0 && report.totals.recentOffers14d === 0 && report.totals.productsTracked === 0;

  return (
    <div className="space-y-5">
      <PainelComando
        rotulo="INTELIGÊNCIA COMPETITIVA · FASE 5"
        titulo="Concorrentes, argumentos comerciais e posicionamento"
        acao={
          <Link to="/ad-library" className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-radar-line px-3 text-xs text-radar-silver-bright hover:border-radar-silver">
            <ExternalLink size={13} />Biblioteca de Anúncios
          </Link>
        }
      >
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Referências de anúncios", value: report.totals.adReferences },
            { label: "Concorrentes mapeados", value: report.totals.competitorsTracked },
            { label: "Novas ofertas (14d)", value: report.totals.recentOffers14d },
            { label: "Produtos monitorados", value: report.totals.productsTracked },
          ].map((k) => (
            <div key={k.label} className="radar-cut-sm border border-radar-line bg-radar-bg p-3">
              <p className="font-mono text-xl text-radar-silver-bright">{k.value}</p>
              <p className="mt-0.5 text-[11px] text-radar-muted">{k.label}</p>
            </div>
          ))}
        </div>

        {loading ? (
          <div className="mt-4"><Esqueleto linhas={4} /></div>
        ) : hasError ? (
          <p role="alert" className="mt-4 text-xs text-radar-danger">Não foi possível carregar todas as fontes competitivas agora.</p>
        ) : isEmpty ? (
          <div className="mt-4">
            <EstadoVazio
              icone={Radar}
              titulo="Sem referências competitivas neste projeto ainda"
              texto="Salve links públicos na Biblioteca de Anúncios ou cadastre ofertas/produtos no Radar para gerar leitura de criativos recorrentes, argumentos e faixas de preço."
              acao={<Link to="/ad-library" className="inline-flex min-h-10 items-center rounded-lg border border-radar-line px-4 text-xs text-radar-silver-bright">Abrir Biblioteca de Anúncios</Link>}
            />
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {report.opportunities.length > 0 ? (
              <section aria-label="Oportunidades de posicionamento">
                <h3 className="mb-2 flex items-center gap-1.5 font-mono text-[10px] tracking-[.2em] text-radar-muted">
                  <Sparkles size={12} />OPORTUNIDADES DE POSICIONAMENTO
                </h3>
                <div className="grid gap-3 lg:grid-cols-2">
                  {report.opportunities.map((op) => (
                    <article key={op.id} className="radar-cut-sm border border-radar-line bg-radar-bg p-3">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-medium text-radar-silver-bright">{op.title}</h4>
                        <Selo tipo={op.badge} />
                      </div>
                      <p className="mt-1.5 text-xs text-radar-silver">{op.basis}</p>
                      <ul className="mt-2 space-y-1 text-[11px] text-radar-attention">
                        {op.risks.map((r) => (
                          <li key={r} className="flex items-start gap-1.5"><AlertTriangle size={12} className="mt-0.5 shrink-0" /><span>{r}</span></li>
                        ))}
                      </ul>
                      <p className="mt-2 border-t border-radar-line pt-2 text-[11px] text-radar-silver-bright">
                        <span className="text-radar-muted">Próxima ação: </span>{op.nextAction}
                      </p>
                    </article>
                  ))}
                </div>
              </section>
            ) : null}

            {report.competitors.length > 0 ? (
              <section aria-label="Concorrentes observados">
                <h3 className="mb-2 flex items-center gap-1.5 font-mono text-[10px] tracking-[.2em] text-radar-muted">
                  <Target size={12} />CONCORRENTES E CRIATIVOS RECORRENTES
                </h3>
                <div className="grid gap-3 lg:grid-cols-2">
                  {report.competitors.slice(0, 12).map((c) => {
                    const sat = SATURATION_LABEL[c.saturationSignal];
                    return (
                      <article key={c.name} className="radar-cut-sm border border-radar-line bg-radar-bg p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="text-sm font-medium text-radar-silver-bright">{c.name}</h4>
                            <p className={`mt-0.5 text-[11px] ${sat.cls}`}>{c.adCount} referência(s) · {sat.text}</p>
                          </div>
                          <Selo tipo={c.provenance} />
                        </div>
                        <dl className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
                          <div>
                            <dt className="text-radar-muted">Formatos recorrentes</dt>
                            <dd className="text-radar-silver">{c.recurringFormats.length ? c.recurringFormats.map((f) => `${f.label} (${f.count})`).join(", ") : "Sem leitura estrutural"}</dd>
                          </div>
                          <div>
                            <dt className="text-radar-muted">Argumentos comerciais</dt>
                            <dd className="text-radar-silver">{c.commercialArguments.length ? c.commercialArguments.map((a) => `${a.label} (${a.count})`).join(", ") : "Sem gatilhos lidos"}</dd>
                          </div>
                        </dl>
                        {c.offerStructures.length > 0 ? (
                          <p className="mt-2 text-[11px] text-radar-muted">Estrutura observada: <span className="text-radar-silver">{c.offerStructures.join(" · ")}</span></p>
                        ) : null}
                        <p className="mt-1.5 text-[10px] text-radar-muted">Última referência: {agoLabel(c.latestSeenAt)}{c.recentAds14d > 0 ? ` · ${c.recentAds14d} nos últimos 14d` : ""}</p>
                      </article>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {report.priceBandsByCurrency.length > 0 ? (
              <section aria-label="Faixas de preço por moeda">
                <h3 className="mb-2 font-mono text-[10px] tracking-[.2em] text-radar-muted">FAIXAS DE PREÇO POR MOEDA (SEM CONVERSÃO AUTOMÁTICA)</h3>
                <div className="grid gap-2 sm:grid-cols-3">
                  {report.priceBandsByCurrency.map((b) => (
                    <div key={b.currency} className="radar-cut-sm border border-radar-line bg-radar-bg p-2.5 text-xs">
                      <p className="font-mono text-radar-silver-bright">{b.currency}: {b.min.toFixed(2)} – {b.max.toFixed(2)}</p>
                      <p className="mt-0.5 text-[11px] text-radar-muted">{b.count} produto(s) registrado(s)</p>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        )}

        <footer className="mt-5 border-t border-radar-line pt-3">
          <p className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] tracking-[.16em] text-radar-muted">
            <ShieldCheck size={12} />COBERTURA E LIMITES (SEM RASPAGEM)
          </p>
          <ul className="space-y-1 text-[11px] text-radar-muted">
            {report.coverageNotes.map((n) => <li key={n}>• {n}</li>)}
          </ul>
        </footer>
      </PainelComando>
    </div>
  );
}