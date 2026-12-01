import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "@tanstack/react-router";
import { Crown, Globe2, X } from "lucide-react";
import { useRadarCompare, useRadarCountries, useRadarOffers, useRadarSources } from "@/lib/radar-data";
import { useGeoDemand, useOpportunityScores } from "@/lib/global-intelligence-data";
import { MAX_COMPARE, METRIC_LABEL, buildCountryComparison, compareLeaders, type CompareMetric } from "@/services/radar/country-compare";
import { EvidenceBadge } from "./EvidenceBadge";
import { EmptyState, Panel, inputCls } from "./radar-ui";

const METRICS: CompareMetric[] = ["renda", "internet", "atencao", "video", "demanda", "melhor_oportunidade", "ofertas", "nota", "proxima_data", "moeda", "idioma", "fuso"];

const DEFAULT_PICK = ["BR", "PT", "US"];

/** Countries live in the URL (`?aba=comparar&paises=BR,PT`) when the parent passes `onPickedChange`; local state otherwise. */
export function RadarCompareTab({ projectId, picked: pickedProp, onPickedChange }: { projectId?: string; picked?: string[]; onPickedChange?: (isos: string[]) => void }) {
  const countries = useRadarCountries();
  const [localPicked, setLocalPicked] = useState<string[]>(DEFAULT_PICK);
  const picked = pickedProp && pickedProp.length ? pickedProp : onPickedChange ? DEFAULT_PICK : localPicked;
  const setPicked = (next: string[]) => (onPickedChange ? onPickedChange(next) : setLocalPicked(next));
  const geo = useGeoDemand(projectId);
  const marketScores = useOpportunityScores(projectId);
  const compare = useRadarCompare(picked);
  const offers = useRadarOffers(projectId);
  const sources = useRadarSources();
  const youtubeConnected = (sources.data ?? []).some((s) => s.slug === "youtube_populares" && s.state === "conectada");
  const profiles = useQuery({ queryKey: ["radar-country-profiles", picked.join(",")], enabled: picked.length > 0, queryFn: async () => {
    const { data, error } = await supabase.from("radar_countries").select("iso2,currencies,languages,timezones").in("iso2", picked);
    if (error) throw error;
    return Object.fromEntries((data ?? []).map((c) => [c.iso2.trim(), c]));
  } });
  const nameOf = useMemo(() => new Map((countries.data ?? []).map((c) => [c.iso2, c.name_pt])), [countries.data]);

  const rows = useMemo(() => buildCountryComparison({
    countries: picked.map((iso) => ({ iso2: iso, name: nameOf.get(iso) ?? iso })),
    signals: compare.data?.signals ?? [], offers: offers.data ?? [], nextDates: compare.data?.nextDates ?? {}, youtubeConnected, profiles: profiles.data ?? {},
    demand: geo.data, marketScores: marketScores.data,
  }), [picked, nameOf, compare.data, offers.data, youtubeConnected, profiles.data, geo.data, marketScores.data]);
  const leaders = useMemo(() => compareLeaders(rows), [rows]);

  const add = (iso: string) => { if (iso && !picked.includes(iso) && picked.length < MAX_COMPARE) setPicked([...picked, iso]); };

  return (
    <Panel kicker="COMPARAR PAÍSES" title={`Lado a lado (até ${MAX_COMPARE})`} actions={
      <select aria-label="Adicionar país" value="" onChange={(e) => add(e.target.value)} disabled={picked.length >= MAX_COMPARE} className={`${inputCls} w-56`}>
        <option value="">{picked.length >= MAX_COMPARE ? "Remova um país para trocar" : "Adicionar país…"}</option>
        {(countries.data ?? []).filter((c) => !picked.includes(c.iso2)).map((c) => <option key={c.iso2} value={c.iso2}>{c.name_pt}</option>)}
      </select>
    }>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {picked.map((iso) => (
          <span key={iso} className="radar-cut-sm inline-flex items-center gap-1 border border-radar-silver/40 px-2 py-1 text-[11px] text-radar-silver-bright">
            {nameOf.get(iso) ?? iso}
            {picked.length > 1 ? <button type="button" aria-label={`Remover ${nameOf.get(iso) ?? iso}`} onClick={() => setPicked(picked.filter((p) => p !== iso))} className="text-radar-muted hover:text-radar-silver-bright"><X size={12} /></button> : null}
          </span>
        ))}
      </div>
      {!picked.length ? <EmptyState title="Escolha pelo menos um país." /> : compare.isLoading ? <p className="text-xs text-radar-muted">Carregando…</p> : compare.error ? (
        <p role="alert" className="text-xs text-radar-danger">Não foi possível ler os dados agora. Nenhum número foi estimado.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-xs">
            <thead>
              <tr className="font-mono text-[10px] tracking-[.12em] text-radar-muted">
                <th className="py-2 pr-3 font-normal">INDICADOR</th>
                {rows.map((r) => (
                  <th key={r.iso2} className="py-2 pr-3 font-normal">
                    <span className="block">{r.name.toUpperCase()}</span>
                    <Link to="/radar" search={{ pais: r.iso2 }} className="mt-1 inline-flex items-center gap-1 normal-case tracking-normal text-radar-silver hover:text-radar-silver-bright"><Globe2 size={11} />Ver no globo</Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {METRICS.map((m) => (
                <tr key={m} className="border-t border-radar-line align-top">
                  <th scope="row" className="py-2.5 pr-3 font-normal text-radar-muted">{METRIC_LABEL[m]}</th>
                  {rows.map((r) => {
                    const c = r.cells[m];
                    const lead = leaders[m] === r.iso2;
                    return (
                      <td key={r.iso2} className={`py-2.5 pr-3 ${lead ? "bg-radar-positive/5" : ""}`}>
                        <p className="text-radar-silver-bright">{c.value}</p>
                        {lead ? <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[9px] tracking-[.14em] text-radar-positive"><Crown size={10} />LIDERA</p> : null}
                        <div className="mt-1"><EvidenceBadge badge={c.badge} provenance={c.source ? { source: c.source, collectedAt: c.collectedAt, window: c.window, method: c.method } : undefined} /></div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-[11px] text-radar-muted">Renda e internet vêm do Banco Mundial (o ano mais recente publicado). Atenção é o que as pessoas leem e assistem — não é intenção de compra. "—" quer dizer que não há dado real; nunca é zero. "Lidera" só aparece quando dois ou mais países têm número real e um deles é o maior sem empate — não é recomendação de compra.</p>
        </div>
      )}
    </Panel>
  );
}
