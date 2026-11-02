/**
 * Notification preferences (pure): which alerts reach the panel (bell counter) for each person.
 * Alerts are always kept in the alerts log; preferences only decide what is counted/highlighted.
 * E-mail is not offered until e-mail sending is configured — never shown as active.
 */
export type Severity = "info" | "warning" | "critical";
export type AlertCategory = "desempenho" | "conversao" | "rastreamento" | "ia" | "outros";

export const SEVERITY_RANK: Record<Severity, number> = { info: 0, warning: 1, critical: 2 };
export const SEVERITY_LABEL: Record<Severity, string> = { info: "Informação", warning: "Atenção", critical: "Crítico" };
export const isSeverity = (v: unknown): v is Severity => v === "info" || v === "warning" || v === "critical";

export const CATEGORIES: Record<AlertCategory, { label: string; hint: string }> = {
  desempenho: { label: "Desempenho dos anúncios", hint: "ROAS, taxa de cliques, CPM ou receita caíram/subiram além do limite." },
  conversao: { label: "Gasto sem venda", hint: "Houve gasto em anúncio e nenhuma conversão registrada." },
  rastreamento: { label: "Rastreamento parado", hint: "Nenhum evento de rastreamento chegou no período." },
  ia: { label: "Alertas criados pela Ninja AI", hint: "Alertas que você aplicou a partir das recomendações." },
  outros: { label: "Outros alertas", hint: "Alertas criados à mão ou por outras rotinas." },
};
export const CATEGORY_ORDER: AlertCategory[] = ["desempenho", "conversao", "rastreamento", "ia", "outros"];

const RULE_CATEGORY: Record<string, AlertCategory> = {
  roas_drop: "desempenho", ctr_drop: "desempenho", cpm_spike: "desempenho", revenue_drop: "desempenho",
  no_conversion: "conversao", tracking_stopped: "rastreamento",
};

export type AlertLike = { severity: string | null; rule_id?: string | null; source?: string | null };

export function categorize(a: AlertLike): AlertCategory {
  if (a.rule_id && RULE_CATEGORY[a.rule_id]) return RULE_CATEGORY[a.rule_id]!;
  if (a.source === "ninja_ai_recommendation") return "ia";
  return "outros";
}

/** Unknown severities are treated as the most serious so nothing important is hidden by mistake. */
export const severityOf = (s: string | null): Severity => (isSeverity(s) ? s : "critical");

export type Preference = { panel: boolean; min_severity: Severity };
export const DEFAULT_PREFERENCE: Preference = { panel: true, min_severity: "info" };
export type Preferences = Partial<Record<AlertCategory, Preference>>;

export function preferenceFor(prefs: Preferences, c: AlertCategory): Preference {
  return prefs[c] ?? DEFAULT_PREFERENCE;
}

export function showsInPanel(a: AlertLike, prefs: Preferences): boolean {
  const p = preferenceFor(prefs, categorize(a));
  return p.panel && SEVERITY_RANK[severityOf(a.severity)] >= SEVERITY_RANK[p.min_severity];
}

/** Counts open alerts for the bell, and how many were muted by the person's choices. */
export function panelCount(alerts: AlertLike[], prefs: Preferences): { shown: number; muted: number } {
  let shown = 0;
  for (const a of alerts) if (showsInPanel(a, prefs)) shown += 1;
  return { shown, muted: alerts.length - shown };
}

export function parsePreferences(rows: Array<{ category: string; panel: boolean; min_severity: string }>): Preferences {
  const out: Preferences = {};
  for (const r of rows) {
    if (!(r.category in CATEGORIES)) continue;
    out[r.category as AlertCategory] = { panel: r.panel, min_severity: isSeverity(r.min_severity) ? r.min_severity : "info" };
  }
  return out;
}
