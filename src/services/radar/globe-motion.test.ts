import { describe, expect, it } from "vitest";
import { clampZoom, parseCountryParam, parseSpeed, speedRadPerSec } from "./globe-motion";

describe("globe motion", () => {
  it("stops rotating when reduced motion is on", () => { expect(speedRadPerSec("rapida", true)).toBe(0); });
  it("Parado means no natural rotation", () => { expect(speedRadPerSec("parado", false)).toBe(0); });
  it("Rápida turns faster than Normal, Normal faster than Lenta", () => {
    expect(speedRadPerSec("rapida", false)).toBeGreaterThan(speedRadPerSec("normal", false));
    expect(speedRadPerSec("normal", false)).toBeGreaterThan(speedRadPerSec("lenta", false));
  });
  it("unknown speed falls back to Normal", () => { expect(parseSpeed("turbo")).toBe("normal"); });
  it("zoom stays between 0.5× and 1.45× of the planet distance", () => {
    expect(clampZoom(1, 4)).toBe(2);
    expect(clampZoom(100, 4)).toBeCloseTo(5.8);
    expect(clampZoom(3, 4)).toBe(3);
  });
  it("Ver no globo accepts only 2-letter country codes", () => {
    expect(parseCountryParam("br")).toBe("BR");
    expect(parseCountryParam("BRA")).toBeUndefined();
    expect(parseCountryParam("<script>")).toBeUndefined();
    expect(parseCountryParam(42)).toBeUndefined();
  });
});
