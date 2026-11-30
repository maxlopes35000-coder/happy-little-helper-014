/**
 * Fase 4 — Radar Global Avançado (pure rules).
 * Classifies offer lifecycle stages and applies multi-dimensional filters
 * (country, language, category, product kind, lifecycle, period, search)
 * strictly over observed/manual rows — never inventing missing metrics.
 */
import { offerKind, type CountryRef, type RadarOffer } from "@/services/radar/globe-points";

export type OfferLifecycleStage =
  | "emergente"
  | "crescimento"
  | "estavel"
  | "queda"
  | "saturacao"
  | "sem_base";

export const LIFECYCLE_META: Record<
  OfferLifecycleStage,
  { label: string; description: string; tone: "positivo" | "info" | "neutro" | "atencao" | "perigo" }
> = {
  emergente: {
    label: "Emergente",
    description: "Entrada recente (≤ 14 dias) com tendência em alta.",
    tone: "positivo",
  },
  crescimento: {
    label: "Em crescimento",
    description: "Tendência em alta sustentada há mais de 14 dias.",
    tone: "positivo",
  },
  estavel: {
    label: "Estável",
    description: "Demanda estável sem sinal de queda.",
    tone: "neutro",
  },
  queda: {
    label: "Em queda",
    description: "Tendência em baixa registrada nas últimas leituras.",
    tone: "info",
  },
  saturacao: {
    label: "Sinal de saturação",
    description: "Queda ou estagnação com nota de oportunidade baixa (< 35) e base completa.",
    tone: "atencao",
  },
  sem_base: {
    label: "Sem base temporal",
    description: "Ainda não há histórico suficiente para classificar o ciclo.",
    tone: "neutro",
  },
};

export type RadarAdvancedFilterState = {
  country: string; // "todos" or ISO-2
  language: string; // "todos" or language code (e.g. "pt", "en")
  category: string; // "todas" or category string
  kind: "todas" | "infoproduto" | "fisico";
  lifecycle: "todos" | OfferLifecycleStage;
  periodDays: "todos" | 7 | 30 | 90;
  query: string;
};

export const DEFAULT_RADAR_FILTERS: RadarAdvancedFilterState = {
  country: "todos",
  language: "todos",
  category: "todas",
  kind: "todas",
  lifecycle: "todos",
  periodDays: "todos",
  query: "",
};

const DAY_MS = 86_400_000;

export function classifyOfferLifecycle(offer: RadarOffer, now: Date = new Date()): OfferLifecycleStage {
  if (!offer.trend) return "sem_base";

  const firstSeenMs = offer.firstSeenAt ? Date.parse(offer.firstSeenAt) : Number.NaN;
  const ageDays = Number.isFinite(firstSeenMs) ? Math.max(0, (now.getTime() - firstSeenMs) / DAY_MS) : null;

  if (offer.trend === "alta") {
    if (ageDays !== null && ageDays <= 14) return "emergente";
    return "crescimento";
  }

  if (offer.trend === "baixa") {
    if (offer.score !== null && offer.score < 35 && offer.missingCriteria.length === 0) {
      return "saturacao";
    }
    return "queda";
  }

  if (offer.score !== null && offer.score < 30 && offer.missingCriteria.length === 0 && ageDays !== null && ageDays >= 30) {
    return "saturacao";
  }

  return "estavel";
}

export function extractAvailableLanguages(countries: CountryRef[]): string[] {
  const set = new Set<string>();
  for (const c of countries) {
    for (const lang of c.languages ?? []) {
      const clean = lang.trim().toLowerCase();
      if (clean) set.add(clean);
    }
  }
  return [...set].sort();
}

export function filterRadarOffers(
  offers: RadarOffer[],
  filters: RadarAdvancedFilterState,
  countries: CountryRef[],
  now: Date = new Date(),
): RadarOffer[] {
  const langByIso = new Map<string, Set<string>>();
  for (const c of countries) {
    const iso = c.iso2.trim().toUpperCase();
    langByIso.set(iso, new Set((c.languages ?? []).map((l) => l.trim().toLowerCase())));
  }
  const q = filters.query.trim().toLowerCase();
  const cutoffMs = filters.periodDays === "todos" ? null : now.getTime() - filters.periodDays * DAY_MS;

  return offers.filter((o) => {
    if (filters.kind !== "todas" && offerKind(o.offerType) !== filters.kind) return false;
    if (filters.country !== "todos" && (o.countryCode ?? "").toUpperCase() !== filters.country.toUpperCase()) return false;
    if (filters.language !== "todos") {
      const iso = (o.countryCode ?? "").toUpperCase();
      const langs = langByIso.get(iso);
      if (!langs || !langs.has(filters.language.toLowerCase())) return false;
    }
    if (filters.category !== "todas" && o.category !== filters.category) return false;
    if (filters.lifecycle !== "todos" && classifyOfferLifecycle(o, now) !== filters.lifecycle) return false;
    if (cutoffMs !== null) {
      const seenMs = o.lastSeenAt ? Date.parse(o.lastSeenAt) : Number.NaN;
      if (!Number.isFinite(seenMs) || seenMs < cutoffMs) return false;
    }
    if (q) {
      const hay = `${o.name} ${o.category ?? ""} ${o.source ?? ""} ${o.countryCode ?? ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function summarizeLifecycleCounts(
  offers: RadarOffer[],
  now: Date = new Date(),
): Record<OfferLifecycleStage, number> {
  const counts: Record<OfferLifecycleStage, number> = {
    emergente: 0,
    crescimento: 0,
    estavel: 0,
    queda: 0,
    saturacao: 0,
    sem_base: 0,
  };
  for (const o of offers) counts[classifyOfferLifecycle(o, now)] += 1;
  return counts;
}