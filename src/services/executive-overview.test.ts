import { describe, expect, it } from "vitest";
import { buildExecutiveBreakdown, buildExecutiveInsights, type ExecCampaignRow } from "./executive-overview";

const camp = (over: Partial<ExecCampaignRow>): ExecCampaignRow => ({
  id: "c1", name: "Campanha 1", channel: "meta", status: "active", spend_cents: 0, clicks: 0, conversions: 0, impressions: 0, ...over,
});
const money = (c: number) => `R$ ${(c / 100).toFixed(2)}`;

describe("executive overview", () => {
  it("counts only paid orders as revenue", () => {
    const b = buildExecutiveBreakdown([], [
      { campaign_id: null, amount_cents: 10000, status: "paid" },
      { campaign_id: null, amount_cents: 5000, status: "pending" },
      { campaign_id: null, amount_cents: 7000, status: "refunded" },
    ]);
    expect(b.revenueCents).toBe(10000);
    expect(b.paidOrders).toBe(1);
  });

  it("ROAS is null without spend and CPA is null without conversions", () => {
    const b = buildExecutiveBreakdown([camp({ spend_cents: 0, conversions: 3 }), camp({ id: "c2", spend_cents: 2000, conversions: 0 })], []);
    expect(b.campaigns.find((c) => c.id === "c1")!.roas).toBeNull();
    expect(b.campaigns.find((c) => c.id === "c2")!.cpaCents).toBeNull();
  });

  it("attributes paid revenue to its campaign and computes ROAS", () => {
    const b = buildExecutiveBreakdown([camp({ spend_cents: 10000, conversions: 4 })], [{ campaign_id: "c1", amount_cents: 30000, status: "approved" }]);
    expect(b.campaigns[0]!.revenueCents).toBe(30000);
    expect(b.campaigns[0]!.roas).toBe(3);
    expect(b.campaigns[0]!.cpaCents).toBe(2500);
  });

  it("revenue linked to a campaign outside the list stays unattributed", () => {
    const b = buildExecutiveBreakdown([camp({})], [{ campaign_id: "outra", amount_cents: 4000, status: "paid" }]);
    expect(b.unattributedRevenueCents).toBe(4000);
    expect(b.attributedRevenueCents).toBe(0);
  });

  it("flags a campaign that spent without converting", () => {
    const b = buildExecutiveBreakdown([camp({ spend_cents: 5000, clicks: 40, conversions: 0 })], []);
    const ids = buildExecutiveInsights(b, money).map((i) => i.id);
    expect(ids).toContain("gasto-sem-conversao");
    expect(ids).toContain("gasto-sem-receita");
  });

  it("returns only the no-data insight when there is nothing in the period", () => {
    expect(buildExecutiveInsights(buildExecutiveBreakdown([], []), money).map((i) => i.id)).toEqual(["sem-dados"]);
  });
});
