import { describe, expect, it } from "vitest";
import { buildRecommendations, pickApplicable, RULES, type RecCampaign, type RecInput } from "./ninja-ai-recommendations";

const now = new Date("2026-11-01T12:00:00Z");
const camp = (over: Partial<RecCampaign> = {}): RecCampaign => ({ id: "c1", name: "Black Friday", channel: "meta", status: "active", spend_cents: 0, clicks: 0, conversions: 0, daily_budget_cents: 0, data_kind: "OBSERVED", ...over });
const base = (over: Partial<RecInput> = {}): RecInput => ({ campaigns: [], guardedCampaignIds: [], products: [], orders: [], openAlertTitles: [], currency: "BRL", now, ...over });

describe("Ninja AI recomendações", () => {
  it("sem dados, não recomenda nada", () => {
    expect(buildRecommendations(base())).toEqual([]);
  });

  it("campanha ativa sem teto recebe teto igual ao orçamento diário", () => {
    const recs = buildRecommendations(base({ campaigns: [camp({ daily_budget_cents: 5000 })] }));
    expect(recs).toHaveLength(1);
    expect(recs[0].action).toEqual({ kind: "set_spend_cap", campaignId: "c1", capCents: 5000 });
  });

  it("campanha que já tem teto, pausada ou de demonstração não recebe cartão de teto", () => {
    expect(buildRecommendations(base({ campaigns: [camp({ daily_budget_cents: 5000 })], guardedCampaignIds: ["c1"] }))).toEqual([]);
    expect(buildRecommendations(base({ campaigns: [camp({ daily_budget_cents: 5000, status: "paused" })] }))).toEqual([]);
    expect(buildRecommendations(base({ campaigns: [camp({ daily_budget_cents: 5000, data_kind: "DEMO" })] }))).toEqual([]);
  });

  it("revisão só a partir do limite de cliques sem conversão", () => {
    const at = buildRecommendations(base({ campaigns: [camp({ spend_cents: 1000, clicks: RULES.minClicksWithoutConversion })] }));
    expect(at.map((r) => r.id)).toEqual(["noconv:c1"]);
    expect(buildRecommendations(base({ campaigns: [camp({ spend_cents: 1000, clicks: RULES.minClicksWithoutConversion - 1 })] }))).toEqual([]);
    expect(buildRecommendations(base({ campaigns: [camp({ spend_cents: 1000, clicks: 500, conversions: 1 })] }))).toEqual([]);
  });

  it("produto com preço abaixo do custo vira alerta crítico e vem primeiro", () => {
    const recs = buildRecommendations(base({
      campaigns: [camp({ daily_budget_cents: 5000 })],
      products: [{ id: "p1", name: "Curso", status: "active", price_cents: 1000, cost_cents: 1500, currency: "BRL" }],
    }));
    expect(recs[0].id).toBe("belowcost:p1");
    expect(recs[0].action).toMatchObject({ kind: "create_alert", severity: "crítico" });
  });

  it("produtos sem custo geram um único lembrete", () => {
    const recs = buildRecommendations(base({ products: [
      { id: "p1", name: "A", status: "active", price_cents: 1000, cost_cents: 0, currency: "BRL" },
      { id: "p2", name: "B", status: "active", price_cents: 1000, cost_cents: null, currency: "BRL" },
      { id: "p3", name: "C", status: "archived", price_cents: 1000, cost_cents: 0, currency: "BRL" },
    ] }));
    expect(recs.map((r) => r.id)).toEqual(["nocost"]);
    expect(recs[0].title).toBe("Informar o custo de 2 produtos");
  });

  it("pedido pendente só conta depois do prazo", () => {
    const old = new Date(now.getTime() - (RULES.pendingOrderHours + 1) * 3600_000).toISOString();
    const fresh = new Date(now.getTime() - 3600_000).toISOString();
    const recs = buildRecommendations(base({ orders: [{ status: "pending", created_at: old, data_kind: "OBSERVED" }, { status: "pending", created_at: fresh, data_kind: "OBSERVED" }] }));
    expect(recs.map((r) => r.title)).toEqual([`1 pedido pendente há mais de ${RULES.pendingOrderHours}h`]);
  });

  it("lembrete já aberto fica marcado como feito e não pode ser aplicado de novo", () => {
    const input = base({ products: [{ id: "p1", name: "A", status: "active", price_cents: 1000, cost_cents: 0, currency: "BRL" }] });
    const title = buildRecommendations(input)[0].title;
    const recs = buildRecommendations({ ...input, openAlertTitles: [title] });
    expect(recs[0].alreadyDone).toBe(true);
    expect(pickApplicable(recs, "nocost")).toBeNull();
  });

  it("id que não está recomendado agora é recusado", () => {
    const recs = buildRecommendations(base({ campaigns: [camp({ daily_budget_cents: 5000 })] }));
    expect(pickApplicable(recs, "cap:c1")?.id).toBe("cap:c1");
    expect(pickApplicable(recs, "cap:outra")).toBeNull();
  });
});
