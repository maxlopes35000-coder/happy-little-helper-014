/** D5 · regras puras da história do Núcleo (testadas). p vai de 0 a 1 conforme a rolagem. */
export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const suave = (a: number, b: number, p: number) => { const t = clamp01((p - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Quanto o núcleo está aberto (0 montado, 1 aberto). Monta → abre → remonta: reversível. */
export function abertura(p: number): number { return suave(0.15, 0.5, p) * (1 - suave(0.8, 1, p)); }
/** Distância da câmera: mergulha entre 0,5 e 0,8 e recua no fim. */
export function distanciaCamera(p: number, longe = 9, perto = 4.2): number { const m = suave(0.5, 0.8, p) * (1 - suave(0.85, 1, p)); return longe + (perto - longe) * m; }
/** Amortecimento independente de FPS (≈0,08 por quadro a 60 fps). */
export function amortecer(atual: number, alvo: number, dtMs: number, fator60 = 0.08): number { const k = 1 - Math.pow(1 - fator60, dtMs / (1000 / 60)); return atual + (alvo - atual) * k; }
/** Etapa (0..5) ativa para p. */
export const ETAPAS = ["nucleo", "fontes", "vendas", "radar", "ninja", "sistema"] as const;
export function etapaDe(p: number): number { return Math.min(ETAPAS.length - 1, Math.floor(clamp01(p) * ETAPAS.length)); }
/** Pixel ratio máximo por nível; null = sem 3D. */
export function pixelRatioMax(q: "alta" | "media" | "baixa" | "estatica"): number | null { return q === "alta" ? 1.5 : q === "media" ? 1 : null; }
/** Governador de FPS: só desce. */
export function proximoNivel(q: "alta" | "media", fpsMedio: number): "alta" | "media" | "baixa" { return fpsMedio >= 45 ? q : q === "alta" ? "media" : "baixa"; }
