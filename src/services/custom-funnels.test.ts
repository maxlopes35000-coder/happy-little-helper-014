import { describe, expect, it } from "vitest";
import { biggestDrop, computeCustomFunnel, validateSteps, type TrackedEvent } from "./custom-funnels";

const ev = (event_name: string, visitor_id: string | null, minute: number, extra: Partial<TrackedEvent> = {}): TrackedEvent => ({
  event_name, visitor_id, session_id: null, url: null, data_kind: "OBSERVED", created_at: `2026-11-02T10:${String(minute).padStart(2, "0")}:00Z`, ...extra,
});
const steps = [{ label: "Visita", event_name: "page_view" }, { label: "Cadastro", event_name: "lead" }, { label: "Compra", event_name: "purchase" }];

describe("custom funnels", () => {
  it("conta a etapa só se a anterior aconteceu antes", () => {
    const r = computeCustomFunnel(steps, [
      ev("page_view", "v1", 1), ev("lead", "v1", 2), ev("purchase", "v1", 3),
      ev("page_view", "v2", 1), ev("lead", "v2", 2),
      ev("lead", "v3", 1), ev("page_view", "v3", 2), // cadastro antes da visita não conta
    ]);
    expect(r.steps.map((s) => s.people)).toEqual([3, 2, 1]);
    expect(r.steps[1].fromPrevious).toBeCloseTo(2 / 3);
    expect(r.steps[2].fromFirst).toBeCloseTo(1 / 3);
  });

  it("demonstração e eventos sem identificação ficam de fora e são contados", () => {
    const r = computeCustomFunnel(steps, [ev("page_view", "v1", 1, { data_kind: "DEMO" }), ev("page_view", null, 1)]);
    expect(r.excludedDemo).toBe(1);
    expect(r.excludedNoId).toBe(1);
    expect(r.measured).toBe(false);
  });

  it("primeira etapa vazia é não medida, nunca 0%", () => {
    const r = computeCustomFunnel(steps, []);
    expect(r.steps.every((s) => s.fromPrevious === null && s.fromFirst === null)).toBe(true);
    expect(biggestDrop(r)).toBeNull();
  });

  it("filtra pela parte do endereço", () => {
    const r = computeCustomFunnel([{ label: "Página de vendas", event_name: "page_view", url_contains: "/oferta" }, { label: "Cadastro", event_name: "lead" }], [
      ev("page_view", "v1", 1, { url: "https://site.com/blog" }), ev("lead", "v1", 2),
      ev("page_view", "v2", 1, { url: "https://site.com/OFERTA" }), ev("lead", "v2", 2),
    ]);
    expect(r.steps.map((s) => s.people)).toEqual([1, 1]);
  });

  it("aponta a etapa que mais perde gente", () => {
    const r = computeCustomFunnel(steps, [ev("page_view", "a", 1), ev("page_view", "b", 1), ev("page_view", "c", 1), ev("lead", "a", 2), ev("purchase", "a", 3)]);
    expect(biggestDrop(r)).toBe(1);
  });

  it("recusa menos de 2 ou mais de 8 etapas e evento com letras maiúsculas", () => {
    expect(validateSteps("F", steps.slice(0, 1), 30)).not.toBeNull();
    expect(validateSteps("F", Array.from({ length: 9 }, () => steps[0]), 30)).not.toBeNull();
    expect(validateSteps("F", [steps[0], { label: "X", event_name: "Lead" }], 30)).not.toBeNull();
    expect(validateSteps("F", steps, 30)).toBeNull();
  });
});
