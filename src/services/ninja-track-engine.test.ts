import { describe, expect, it } from "vitest";
import { createNinjaTrackSignal, extractNinjaUtm } from "./ninja-track-engine";
import { normalizeTrackingEventName } from "../lib/ninja-track";

describe("Ninja Track Engine", () => {
  it("extracts first-party UTM parameters", () => {
    expect(extractNinjaUtm("https://ninja.test/?utm_source=meta&utm_medium=cpc&utm_campaign=alpha")).toEqual({
      source: "meta", medium: "cpc", campaign: "alpha", content: undefined, term: undefined,
    });
  });

  it("normalizes standard event names to the database contract", () => {
    expect(normalizeTrackingEventName("PageView")).toBe("page_view");
    expect(normalizeTrackingEventName("InitiateCheckout")).toBe("checkout_start");
    expect(normalizeTrackingEventName("custom_business_event")).toBe("custom_event");
  });

  it("creates a validated tracking signal without fabricating attribution", () => {
    const signal = createNinjaTrackSignal({
      id: "evt-1",
      type: "page_view",
      sessionId: "session-1",
      landingUrl: "https://ninja.test/?utm_source=organic",
    });
    expect(signal.source).toBe("organic");
    expect(signal.campaignId).toBeUndefined();
    expect(signal.utm.source).toBe("organic");
  });
});
