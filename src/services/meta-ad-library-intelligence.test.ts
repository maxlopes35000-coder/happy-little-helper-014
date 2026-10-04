import { describe, expect, it } from "vitest";
import { buildOfferFingerprint, buildStructuredAdAnalysis, classifySaturation, normalizeSaturationConfig } from "./meta-ad-library-intelligence";

describe("Meta Ad Library intelligence", () => {
  it("uses the configurable 20-60 healthy range by default", () => {
    expect(classifySaturation(5).label).toBe("BAIXA CONCORRÊNCIA");
    expect(classifySaturation(20).label).toBe("FAIXA SAUDÁVEL");
    expect(classifySaturation(60).label).toBe("FAIXA SAUDÁVEL");
    expect(classifySaturation(61).label).toBe("SATURADO");
  });

  it("supports a custom healthy range", () => {
    expect(normalizeSaturationConfig({ healthyMin: 10, healthyMax: 30 })).toEqual({ healthyMin: 10, healthyMax: 30 });
    expect(classifySaturation(31, { healthyMin: 10, healthyMax: 30 }).label).toBe("SATURADO");
  });

  it("does not fabricate saturation without a count", () => {
    expect(classifySaturation(null).label).toBe("SEM BASE VERIFICÁVEL");
  });

  it("builds a stable public offer fingerprint", () => {
    expect(buildOfferFingerprint({ pageId: "123", pageName: "Marca", creativeLinkCaptions: ["Oferta X"] }))
      .toBe("public-fingerprint:123:oferta x");
  });

  it("returns structured analysis instead of a copy-ready ad", () => {
    const result = buildStructuredAdAnalysis({
      creativeBodies: ["Oferta limitada com desconto e resultado"],
      captions: ["Saiba mais"],
      platforms: ["facebook", "instagram"],
      deliveryStart: "2026-10-01",
    });
    expect(result.gatilhos).toContain("oferta");
    expect(result.aviso).toContain("não reproduz texto");
  });
});
