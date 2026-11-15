import { describe, expect, it } from "vitest";
import { summarizeSalesEvents } from "./sales-page-tracking";
describe("A22 rastreio", () => {
  it("conta visitas, quiz e cliques; taxa = cliques/visitas", () => {
    expect(summarizeSalesEvents([{ kind: "view" }, { kind: "view" }, { kind: "view" }, { kind: "view" }, { kind: "cta_click" }, { kind: "quiz_complete" }]))
      .toEqual({ views: 4, quizCompletions: 1, ctaClicks: 1, ctaRatePct: 25 });
  });
  it("sem visitas a taxa não existe", () => { expect(summarizeSalesEvents([{ kind: "cta_click" }]).ctaRatePct).toBeNull(); });
});
