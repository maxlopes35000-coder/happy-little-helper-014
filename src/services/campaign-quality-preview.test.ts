import { describe, expect, it } from "vitest";
import { calculateCampaignQuality } from "./campaign-quality-preview";
describe("campaign quality preview", () => {
  const base = { channel: "google", audience: "gestores de tráfego para pequenas empresas", creativeText: "Gestão de tráfego para pequenas empresas", keywords: ["gestão de tráfego"], landingPageScore: 80 };
  it("uses the weighted internal formula with observed history", () => { const result = calculateCampaignQuality({ ...base, historicalCtrPercent: 2 }); expect(result.score).toBe(60); expect(result.components.ctr.source).toBe("OBSERVADO"); });
  it("uses conservative estimated CTR when history is insufficient", () => { const result = calculateCampaignQuality({ ...base, historicalCtrPercent: null }); expect(result.components.ctr.source).toBe("ESTIMADO"); expect(result.score).not.toBeNull(); });
  it("does not fabricate a score when required signals are missing", () => { const result = calculateCampaignQuality({ ...base, historicalCtrPercent: null, audience: "", creativeText: "", landingPageScore: null }); expect(result.score).toBeNull(); expect(result.components.relevance.source).toBe("SEM_DADOS"); expect(result.components.landing.source).toBe("SEM_DADOS"); });
  it("suggests improving weak relevance", () => { const result = calculateCampaignQuality({ ...base, historicalCtrPercent: 2, audience: "dentistas", creativeText: "marketing digital para restaurantes" }); expect(result.suggestions.some((item) => item.includes("relevância"))).toBe(true); });
});