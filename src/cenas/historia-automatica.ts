/** Initial overview presentation is automatic only when effects allow movement. */
export const DURACAO_HISTORIA_MS = 18000;
export function modoInicialHistoria(effects: "full" | "reduced" | "off", reduzido: boolean): "historia" | "denso" {
  return effects === "full" && !reduzido ? "historia" : "denso";
}
export function progressoAutomatico(ms: number): number {
  return Math.min(1, Math.max(0, ms / DURACAO_HISTORIA_MS));
}