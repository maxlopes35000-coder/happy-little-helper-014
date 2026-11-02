/**
 * Funnels built by the user (pure). Each step is an event name (optionally filtered by a piece of the
 * page address). A person counts in step N only if they did step N-1 before, in order. People are
 * identified by visitor_id (or session_id); events without either are left out and counted.
 * DEMO events never enter. A first step with nobody is "não medida", never zero conversion.
 */
export type FunnelStepDef = { label: string; event_name: string; url_contains?: string | null };
export type TrackedEvent = { event_name: string; visitor_id: string | null; session_id: string | null; url: string | null; data_kind: string | null; created_at: string };

export type StepResult = { label: string; people: number; fromPrevious: number | null; fromFirst: number | null; dropped: number | null };
export type CustomFunnelResult = { steps: StepResult[]; measured: boolean; excludedNoId: number; excludedDemo: number; consideredEvents: number };

export const SUGGESTED_EVENTS = ["page_view", "landing_view", "lead", "checkout_start", "checkout_started", "purchase"];

export function validateSteps(name: string, steps: FunnelStepDef[], windowDays: number): string | null {
  if (!name.trim() || name.trim().length > 80) return "Dê um nome ao funil (até 80 caracteres).";
  if (!Number.isInteger(windowDays) || windowDays < 1 || windowDays > 90) return "Período entre 1 e 90 dias.";
  if (steps.length < 2 || steps.length > 8) return "Use de 2 a 8 etapas.";
  for (const [i, s] of steps.entries()) {
    if (!s.label.trim() || s.label.trim().length > 60) return `Etapa ${i + 1}: nome de 1 a 60 caracteres.`;
    if (!/^[a-z0-9_]{1,60}$/.test(s.event_name)) return `Etapa ${i + 1}: o evento usa só letras minúsculas, números e _.`;
    if (s.url_contains && s.url_contains.length > 200) return `Etapa ${i + 1}: trecho do endereço até 200 caracteres.`;
  }
  return null;
}

export function normalizeSteps(steps: FunnelStepDef[]): FunnelStepDef[] {
  return steps.map((s) => ({ label: s.label.trim(), event_name: s.event_name.trim().toLowerCase(), url_contains: s.url_contains?.trim() || null }));
}

const matches = (step: FunnelStepDef, e: TrackedEvent) =>
  e.event_name === step.event_name && (!step.url_contains || (e.url ?? "").toLowerCase().includes(step.url_contains.toLowerCase()));

export function computeCustomFunnel(steps: FunnelStepDef[], events: TrackedEvent[]): CustomFunnelResult {
  let excludedNoId = 0;
  let excludedDemo = 0;
  const byPerson = new Map<string, TrackedEvent[]>();
  for (const e of events) {
    if (e.data_kind === "DEMO") { excludedDemo++; continue; }
    const id = e.visitor_id || e.session_id;
    if (!id) { excludedNoId++; continue; }
    const list = byPerson.get(id);
    if (list) list.push(e); else byPerson.set(id, [e]);
  }
  const counts: number[] = steps.map(() => 0);
  const at = (i: number) => counts[i] ?? 0;
  for (const list of byPerson.values()) {
    list.sort((a, b) => a.created_at.localeCompare(b.created_at));
    let stepIdx = 0;
    for (const e of list) {
      const step = steps[stepIdx];
      if (!step) break;
      if (matches(step, e)) { counts[stepIdx] = at(stepIdx) + 1; stepIdx++; }
    }
  }
  const first = at(0);
  const measured = first > 0;
  const result: StepResult[] = steps.map((s, i) => {
    if (!measured) return { label: s.label, people: 0, fromPrevious: null, fromFirst: null, dropped: null };
    const prev = i === 0 ? null : at(i - 1);
    return {
      label: s.label,
      people: at(i),
      fromPrevious: prev === null ? null : prev > 0 ? at(i) / prev : null,
      fromFirst: i === 0 ? null : at(i) / first,
      dropped: prev === null ? null : prev - at(i),
    };
  });
  return { steps: result, measured, excludedNoId, excludedDemo, consideredEvents: events.length - excludedNoId - excludedDemo };
}

/** The step that loses the most people (absolute), only when the funnel was measured. */
export function biggestDrop(r: CustomFunnelResult): number | null {
  if (!r.measured) return null;
  let best: number | null = null;
  let bestDrop = 0;
  r.steps.forEach((s, i) => { if (s.dropped !== null && s.dropped > bestDrop) { best = i; bestDrop = s.dropped; } });
  return best;
}
