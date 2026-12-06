import type { EffectsLevel } from "../lib/shell-preferences";

export type DeviceQualityTier = "alta" | "media" | "baixa" | "estatica";

export type Ninja3DDecisionInput = {
  effects: EffectsLevel;
  effectIntensity: number;
  scene3dOnDemand: boolean;
  userActivatedNow: boolean;
  prefersReducedMotion: boolean;
  quality: DeviceQualityTier;
  documentHidden: boolean;
  operationalCanvasVisible: boolean;
  webglFailed: boolean;
  /** Telas pequenas/touch: o ambiente 3D de fundo sai de cena para preservar bateria e fluidez. */
  compactDevice?: boolean;
};

export type Ninja3DMode = "webgl" | "standby" | "fallback" | "off";

export type Ninja3DDecision = {
  shouldRenderWebGL: boolean;
  mode: Ninja3DMode;
  reason: string;
  canActivateOnDemand: boolean;
};

export function resolveNinja3DState(input: Ninja3DDecisionInput): Ninja3DDecision {
  if (input.effects === "off" || input.effectIntensity <= 0) {
    return {
      shouldRenderWebGL: false,
      mode: "off",
      reason: "Efeitos visuais desligados nas preferências.",
      canActivateOnDemand: false,
    };
  }

  if (input.prefersReducedMotion) {
    return {
      shouldRenderWebGL: false,
      mode: "fallback",
      reason: "Movimento reduzido do sistema ativo (prefers-reduced-motion).",
      canActivateOnDemand: false,
    };
  }

  if (input.webglFailed) {
    return {
      shouldRenderWebGL: false,
      mode: "fallback",
      reason: "WebGL indisponível neste dispositivo; modo leve ativo.",
      canActivateOnDemand: false,
    };
  }

  if (input.quality === "baixa" || input.quality === "estatica" || input.effects === "reduced") {
    return {
      shouldRenderWebGL: false,
      mode: "fallback",
      reason: "Modo otimizado ativo para preservar fluidez e bateria.",
      canActivateOnDemand: false,
    };
  }

  if (input.compactDevice) {
    return {
      shouldRenderWebGL: false,
      mode: "fallback",
      reason: "Ambiente 3D desligado em telas pequenas; fundo leve animado assume.",
      canActivateOnDemand: false,
    };
  }

  if (input.documentHidden) {
    return {
      shouldRenderWebGL: false,
      mode: "standby",
      reason: "Pausado automaticamente enquanto a aba está em segundo plano.",
      canActivateOnDemand: true,
    };
  }

  if (input.operationalCanvasVisible) {
    return {
      shouldRenderWebGL: false,
      mode: "standby",
      reason: "Pausado automaticamente para priorizar o Globo 3D ou Editor aberto.",
      canActivateOnDemand: false,
    };
  }

  if (input.scene3dOnDemand && !input.userActivatedNow) {
    return {
      shouldRenderWebGL: false,
      mode: "standby",
      reason: "Modo sob demanda ativo: clique em 'Ativar cena 3D' quando quiser rodar.",
      canActivateOnDemand: true,
    };
  }

  return {
    shouldRenderWebGL: true,
    mode: "webgl",
    reason: "Cena Ninja 3D ativa com pausa automática em segundo plano.",
    canActivateOnDemand: true,
  };
}