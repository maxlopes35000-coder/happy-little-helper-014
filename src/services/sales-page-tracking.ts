export type SalesEventKind = "view" | "quiz_complete" | "cta_click";
export type SalesPageStats = { views: number; quizCompletions: number; ctaClicks: number; ctaRatePct: number | null };
/** Contagem OBSERVADA; taxa só existe com visitas registradas (nunca divide por zero nem inventa). */
export function summarizeSalesEvents(rows: { kind: string }[]): SalesPageStats {
  const c = (k: SalesEventKind) => rows.filter(r => r.kind === k).length;
  const views = c("view"), ctaClicks = c("cta_click");
  return { views, quizCompletions: c("quiz_complete"), ctaClicks, ctaRatePct: views > 0 ? Math.round((ctaClicks / views) * 1000) / 10 : null };
}
