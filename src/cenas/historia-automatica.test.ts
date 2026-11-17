import { describe, expect, it } from "vitest";
import { modoInicialHistoria, progressoAutomatico } from "./historia-automatica";

describe("automatic overview introduction", () => {
  it("starts the story without a click when maximum effects are enabled", () => {
    expect(modoInicialHistoria("full", false)).toBe("historia");
  });
  it("respects optimized and disabled effects", () => {
    expect(modoInicialHistoria("reduced", false)).toBe("denso");
    expect(modoInicialHistoria("off", false)).toBe("denso");
  });
  it("respects the device reduced-motion preference", () => {
    expect(modoInicialHistoria("full", true)).toBe("denso");
  });
  it("advances through the whole presentation without pointer or scroll input", () => {
    expect(progressoAutomatico(0)).toBe(0);
    expect(progressoAutomatico(9000)).toBe(0.5);
    expect(progressoAutomatico(18000)).toBe(1);
    expect(progressoAutomatico(25000)).toBe(1);
  });
});