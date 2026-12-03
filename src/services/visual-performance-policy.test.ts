import { describe, expect, it } from "vitest";
import { resolveNinja3DState, type Ninja3DDecisionInput } from "./visual-performance-policy";

const base: Ninja3DDecisionInput = {
  effects: "full",
  effectIntensity: 100,
  scene3dOnDemand: true,
  userActivatedNow: false,
  prefersReducedMotion: false,
  quality: "alta",
  documentHidden: false,
  operationalCanvasVisible: false,
  webglFailed: false,
};

describe("visual-performance-policy", () => {
  it("mantém a cena 3D em espera no modo sob demanda até o usuário ativar", () => {
    const decision = resolveNinja3DState(base);
    expect(decision.shouldRenderWebGL).toBe(false);
    expect(decision.mode).toBe("standby");
    expect(decision.canActivateOnDemand).toBe(true);
  });

  it("ativa WebGL quando o usuário solicita sob demanda", () => {
    const decision = resolveNinja3DState({ ...base, userActivatedNow: true });
    expect(decision.shouldRenderWebGL).toBe(true);
    expect(decision.mode).toBe("webgl");
  });

  it("respeita prefers-reduced-motion mesmo com ativação manual", () => {
    const decision = resolveNinja3DState({ ...base, prefersReducedMotion: true, userActivatedNow: true, scene3dOnDemand: false });
    expect(decision.shouldRenderWebGL).toBe(false);
    expect(decision.mode).toBe("fallback");
    expect(decision.canActivateOnDemand).toBe(false);
  });

  it("pausa automaticamente quando a aba está oculta ou há canvas operacional visível", () => {
    expect(resolveNinja3DState({ ...base, userActivatedNow: true, documentHidden: true }).mode).toBe("standby");
    expect(resolveNinja3DState({ ...base, userActivatedNow: true, operationalCanvasVisible: true }).mode).toBe("standby");
  });

  it("desliga completamente quando effects é off ou intensidade é 0", () => {
    expect(resolveNinja3DState({ ...base, effects: "off", userActivatedNow: true }).mode).toBe("off");
    expect(resolveNinja3DState({ ...base, effectIntensity: 0, userActivatedNow: true }).mode).toBe("off");
  });

  it("usa fallback leve quando a qualidade do dispositivo é estatica", () => {
    expect(resolveNinja3DState({ ...base, quality: "estatica", userActivatedNow: true }).mode).toBe("fallback");
  });
});