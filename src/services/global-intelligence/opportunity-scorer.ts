import {
  CRITERION_LABEL,
  MARKET_CRITERIA,
  type MarketCriterion,
  type MarketSource,
  type PesoCriterio,
  type ResultadoOportunidade,
  type SinalMercado,
} from "./types";

/** Neutral starting point: equal weights. Each organization can override them in the database. */
export const DEFAULT_WEIGHTS: PesoCriterio[] = MARKET_CRITERIA.map((criterio) => ({ criterio, peso: 0.2 }));

const time = (value: Date | string) => (value instanceof Date ? value.getTime() : Date.parse(value));

/** Keeps only valid, positive weights (one per criterion) and rescales them so they sum to 1.0. */
export function normalizeWeights(pesos: PesoCriterio[]): PesoCriterio[] {
  const byCriterion = new Map<MarketCriterion, number>();
  for (const p of pesos) {
    if (!MARKET_CRITERIA.includes(p.criterio)) continue;
    if (!Number.isFinite(p.peso) || p.peso <= 0) continue;
    byCriterion.set(p.criterio, p.peso);
  }
  const total = [...byCriterion.values()].reduce((s, v) => s + v, 0);
  if (total <= 0) return DEFAULT_WEIGHTS;
  return [...byCriterion.entries()].map(([criterio, peso]) => ({ criterio, peso: peso / total }));
}

/** Merges organization overrides on top of the defaults (missing criteria keep the default weight). */
export function resolveWeights(overrides: PesoCriterio[]): PesoCriterio[] {
  const merged = new Map(DEFAULT_WEIGHTS.map((p) => [p.criterio, p.peso] as const));
  for (const o of overrides) merged.set(o.criterio, o.peso);
  return normalizeWeights([...merged.entries()].map(([criterio, peso]) => ({ criterio, peso })));
}

/**
 * Per criterion: latest valid signal of each source, then the mean across sources.
 * Out-of-range or non-finite values are discarded, never clamped into fake data.
 */
export function valuePerCriterion(sinais: SinalMercado[]) {
  const latest = new Map<string, SinalMercado>();
  for (const s of sinais) {
    if (!Number.isFinite(s.valorNormalizado) || s.valorNormalizado < 0 || s.valorNormalizado > 100) continue;
    if (!Number.isFinite(time(s.coletadoEm))) continue;
    const key = `${s.criterio}|${s.fonte}`;
    const current = latest.get(key);
    if (!current || time(s.coletadoEm) > time(current.coletadoEm)) latest.set(key, s);
  }
  const grouped = new Map<MarketCriterion, { values: number[]; sources: Set<MarketSource> }>();
  for (const s of latest.values()) {
    const g = grouped.get(s.criterio) ?? { values: [], sources: new Set<MarketSource>() };
    g.values.push(s.valorNormalizado);
    g.sources.add(s.fonte);
    grouped.set(s.criterio, g);
  }
  return new Map(
    [...grouped.entries()].map(([criterio, g]) => [
      criterio,
      { value: g.values.reduce((a, b) => a + b, 0) / g.values.length, sources: [...g.sources] },
    ]),
  );
}

/**
 * Honesty rule: only criteria with real data are weighted. Missing criteria have their
 * weight redistributed proportionally and are reported in `criteriosFaltando`.
 * With zero usable criteria the score is null — never an average or a disguised zero.
 */
export function calcularOpportunityScore(
  sinais: SinalMercado[],
  pesos: PesoCriterio[] = DEFAULT_WEIGHTS,
  ofertaId = "",
  now: Date = new Date(),
): ResultadoOportunidade {
  const weights = normalizeWeights(pesos);
  const values = valuePerCriterion(sinais);
  const available = weights.filter((p) => values.has(p.criterio));
  const criteriosFaltando = weights.filter((p) => !values.has(p.criterio)).map((p) => p.criterio);
  const pesoDisponivel = available.reduce((s, p) => s + p.peso, 0);

  if (pesoDisponivel <= 0) {
    return { ofertaId, opportunityScore: null, fontesUsadas: [], criteriosUsados: [], criteriosFaltando, pesosAplicados: {}, calculadoEm: now };
  }

  let score = 0;
  const pesosAplicados: Partial<Record<MarketCriterion, number>> = {};
  const fontes = new Set<MarketSource>();
  for (const p of available) {
    const entry = values.get(p.criterio)!;
    const adjusted = p.peso / pesoDisponivel;
    pesosAplicados[p.criterio] = Math.round(adjusted * 1000) / 1000;
    score += entry.value * adjusted;
    entry.sources.forEach((src) => fontes.add(src));
  }

  return {
    ofertaId,
    opportunityScore: Math.round(score * 100) / 100,
    fontesUsadas: [...fontes],
    criteriosUsados: available.map((p) => p.criterio),
    criteriosFaltando,
    pesosAplicados,
    calculadoEm: now,
  };
}

/** Text shown in the UI: "Nota calculada com 4 de 5 critérios — falta: engajamento social". */
export function describeCoverage(used: readonly string[], missing: readonly string[]) {
  const total = used.length + missing.length;
  if (!used.length) return "Sem nota — nenhum critério tem dado real ainda.";
  const base = `Nota calculada com ${used.length} de ${total} critérios`;
  if (!missing.length) return `${base}.`;
  const names = missing.map((c) => CRITERION_LABEL[c as MarketCriterion] ?? c).join(", ");
  return `${base} — falta: ${names}`;
}
