import { describe, expect, it } from "vitest";
import { evaluateValidated, librarySources } from "./ad-library-sources";

describe("librarySources", () => {
  it("API stays waiting until a real check says connected", () => {
    expect(librarySources({}).find((s) => s.id === "api_meta")?.state).toBe("aguardando");
    expect(librarySources({ metaLibraryConnected: true }).find((s) => s.id === "api_meta")?.state).toBe("conectada");
  });
  it("an error wins over connected", () => {
    expect(librarySources({ metaLibraryConnected: true, metaLibraryError: "x" })[0]?.state).toBe("erro");
  });
  it("API never claims Brazilian commercial ads", () => {
    expect(librarySources({})[0]?.doesNotCover).toMatch(/Brasil/);
  });
});

describe("evaluateValidated", () => {
  it("30 days + 3 variations + repeat = validated", () => {
    expect(evaluateValidated({ daysLive: 30, activeVariations: 3, repeatedElsewhere: true }).validated).toBe(true);
  });
  it("29 days is not validated", () => {
    expect(evaluateValidated({ daysLive: 29, activeVariations: 5, repeatedElsewhere: true }).validated).toBe(false);
  });
  it("unknown facts are never validated", () => {
    const r = evaluateValidated({ daysLive: 90, activeVariations: null, repeatedElsewhere: true });
    expect(r.validated).toBe(false);
    expect(r.conditions[1]?.met).toBeNull();
  });
});
