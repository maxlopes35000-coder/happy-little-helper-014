import { describe, expect, it } from "vitest";
import { buildSeoPage, buildSitemapXml } from "./ninja-seo-auto";
import { buildDemandOpportunity, classifyDemandEvidence, hasValidatedOpportunity } from "./ninja-demand-finder";
import { approveAmplifierPlan, createAmplifierPlan, recordObservedSpend, requireExplicitApproval } from "./ninja-media-amplifier";

describe("NINJA Growth Engine", () => {
  it("builds SEO output without fabricating reviews and keeps official indexing semantics", () => {
    const page = buildSeoPage({ slug: "oferta", productName: "Produto", description: "Descrição real", canonicalUrl: "https://example.com/oferta", locale: "pt-BR", evidence: "OBSERVED", reviews: [] });
    expect(page.schema.aggregateRating).toBeUndefined();
    expect(page.warnings.some((item) => item.includes("AggregateRating"))).toBe(true);
    expect(buildSitemapXml(["https://example.com/oferta"])).toContain("<loc>https://example.com/oferta</loc>");
  });

  it("keeps real demand volume separate from trend signals", () => {
    expect(classifyDemandEvidence("google_keyword_planner")).toBe("real_volume");
    expect(classifyDemandEvidence("google_trends")).toBe("trend");
    const opportunity = buildDemandOpportunity("fitness", "BR", [
      { kind: "real_volume", source: "google_keyword_planner", value: 1000, evidenceStatus: "OBSERVED", collectedAt: "2026-09-17T00:00:00.000Z" },
      { kind: "pain", source: "reddit_api", value: 12, evidenceStatus: "OBSERVED", collectedAt: "2026-09-17T00:00:00.000Z" },
    ], ["offer-1"]);
    expect(opportunity.realVolume).toHaveLength(1);
    expect(opportunity.trends).toHaveLength(0);
    expect(hasValidatedOpportunity(opportunity)).toBe(true);
  });

  it("never spends before approval and pauses at the configured ceiling", () => {
    const plan = createAmplifierPlan({ id: "a1", channel: "google", budgetCents: 1000, spendingCeilingCents: 5000, targetSales: 3, windowDays: 7, evidence: "OBSERVED" });
    expect(requireExplicitApproval(plan)).toBe(true);
    const approved = approveAmplifierPlan(plan);
    expect(approved.state).toBe("approved");
    expect(recordObservedSpend({ ...approved, state: "active" }, 5000).state).toBe("paused_ceiling");
  });
});
