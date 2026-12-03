/**
 * Freshness and refresh status for Ninja Produtora opportunities (prompt-307, Fase 3).
 * Pure rules: an opportunity is "ATUALIZADO" only when a real source observed it recently;
 * catalog models and saved ideas have no source observation and are never shown as fresh.
 */

export type FreshnessState = "ATUALIZADO" | "PARCIAL" | "DESATUALIZADO" | "FALHA" | "AGUARDANDO_FONTE";

export const FRESHNESS_LABEL: Record<FreshnessState, string> = {
  ATUALIZADO: "ATUALIZADO",
  PARCIAL: "ATUALIZAÇÃO PARCIAL",
  DESATUALIZADO: "DADO DESATUALIZADO",
  FALHA: "FALHA NA CONSULTA",
  AGUARDANDO_FONTE: "AGUARDANDO FONTE",
};

/** Observations older than this are shown as DESATUALIZADO. */
export const STALE_AFTER_HOURS = 72;

export interface FreshnessInput {
  origin: string;
  observedAt?: string | undefined;
}

export interface Freshness {
  state: FreshnessState;
  label: string;
  /** Hours since the last observation; null when there is no source observation. */
  ageHours: number | null;
}

export function opportunityFreshness(item: FreshnessInput, nowMs: number, staleAfterHours = STALE_AFTER_HOURS): Freshness {
  if (item.origin !== "OBSERVADO" || !item.observedAt) {
    return { state: "AGUARDANDO_FONTE", label: FRESHNESS_LABEL.AGUARDANDO_FONTE, ageHours: null };
  }
  const t = Date.parse(item.observedAt);
  if (Number.isNaN(t)) return { state: "AGUARDANDO_FONTE", label: FRESHNESS_LABEL.AGUARDANDO_FONTE, ageHours: null };
  const ageHours = Math.max(0, (nowMs - t) / 3_600_000);
  const state: FreshnessState = ageHours > staleAfterHours ? "DESATUALIZADO" : "ATUALIZADO";
  return { state, label: FRESHNESS_LABEL[state], ageHours };
}

export interface SourceReading {
  id: string;
  label: string;
  ok: boolean;
  rows: number;
}

export interface RefreshSummary {
  state: FreshnessState;
  label: string;
  responded: string[];
  failed: string[];
}

/** All sources answered → ATUALIZADO; some failed → PARCIAL; all failed → FALHA; none read yet → AGUARDANDO_FONTE. */
export function refreshSummary(sources: SourceReading[]): RefreshSummary {
  const responded = sources.filter((s) => s.ok).map((s) => s.label);
  const failed = sources.filter((s) => !s.ok).map((s) => s.label);
  let state: FreshnessState;
  if (!sources.length) state = "AGUARDANDO_FONTE";
  else if (!failed.length) state = "ATUALIZADO";
  else if (responded.length) state = "PARCIAL";
  else state = "FALHA";
  return { state, label: FRESHNESS_LABEL[state], responded, failed };
}

/** Incremental loading ("Ver outras oportunidades"): the visible window only grows, so nothing repeats. */
export function takeVisible<T>(items: T[], visible: number, step = 24) {
  const safeStep = Math.max(1, Math.min(60, Math.floor(step)));
  const count = Math.max(safeStep, Math.floor(visible));
  const shown = items.slice(0, count);
  return { items: shown, remaining: Math.max(0, items.length - shown.length), nextVisible: count + safeStep };
}

/** Normalizes a source URL so the same product page seen by two providers counts once. */
export function normalizeSourceUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    const drop = [...u.searchParams.keys()].filter((k) => /^(utm_|fbclid|gclid|ref$|src$)/i.test(k));
    for (const k of drop) u.searchParams.delete(k);
    const path = u.pathname.replace(/\/+$/, "");
    const qs = u.searchParams.toString();
    return `${u.hostname.replace(/^www\./, "").toLowerCase()}${path}${qs ? `?${qs}` : ""}`;
  } catch {
    return null;
  }
}
