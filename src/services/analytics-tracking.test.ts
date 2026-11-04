import { describe, expect, it } from "vitest";
import { isValidMeasurementId, shouldTrackHost, trackablePagePath } from "./analytics-tracking";

describe("analytics tracking rules", () => {
  it("accepts only GA4 measurement ids", () => {
    expect(isValidMeasurementId("G-AB12CD34")).toBe(true);
    expect(isValidMeasurementId("UA-12345-1")).toBe(false);
    expect(isValidMeasurementId("")).toBe(false);
    expect(isValidMeasurementId(undefined)).toBe(false);
  });

  it("tracks the published site only", () => {
    expect(shouldTrackHost({ hostname: "happy-little-helper-014.lovable.app", isDev: false, inIframe: false })).toBe(true);
    expect(shouldTrackHost({ hostname: "id-preview--abc.lovable.app", isDev: false, inIframe: false })).toBe(false);
    expect(shouldTrackHost({ hostname: "abc.lovableproject.com", isDev: false, inIframe: false })).toBe(false);
    expect(shouldTrackHost({ hostname: "localhost", isDev: false, inIframe: false })).toBe(false);
    expect(shouldTrackHost({ hostname: "happy-little-helper-014.lovable.app", isDev: false, inIframe: true })).toBe(false);
    expect(shouldTrackHost({ hostname: "happy-little-helper-014.lovable.app", isDev: true, inIframe: false })).toBe(false);
  });

  it("never sends query strings or hashes (they can hold reset tokens)", () => {
    expect(trackablePagePath("/reset-password?token=abc")).toBe("/reset-password");
    expect(trackablePagePath("/auth#access_token=xyz")).toBe("/auth");
    expect(trackablePagePath("/radar")).toBe("/radar");
  });
});
