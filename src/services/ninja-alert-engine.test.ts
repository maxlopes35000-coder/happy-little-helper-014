import { describe, expect, it } from "vitest";
import { evaluateNinjaAlertRules } from "./ninja-alert-engine";

describe("ninja alert engine", () => {
  it("detects ROAS and CTR drops from observed comparisons", () => {
    const alerts = evaluateNinjaAlertRules(
      { revenueCents: 8000, spendCents: 5000, roas: 1.6, ctr: 0.8, cpmCents: 1200, conversions: 2, trackingEvents: 10 },
      { revenueCents: 10000, spendCents: 5000, roas: 2, ctr: 1, cpmCents: 1000, conversions: 3, trackingEvents: 12 },
    );
    expect(alerts.map((item) => item.id)).toEqual(["roas_drop", "ctr_drop"]);
  });
  it("blocks false no-conversion alerts when there is no observed spend", () => {
    expect(evaluateNinjaAlertRules({ revenueCents: 0, spendCents: 0, roas: null, ctr: null, cpmCents: null, conversions: 0, trackingEvents: 0 }).map((item) => item.id))
      .toEqual(["tracking_stopped"]);
  });
});
