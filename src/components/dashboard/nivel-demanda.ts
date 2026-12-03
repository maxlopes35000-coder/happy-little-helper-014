/** D6 · nível de demanda a partir da nota real (0–100). Sem nota = sem demanda medida. */
export function nivelDemanda(nota: number | null | undefined): "alta" | "média" | "baixa" | null {
  if (nota == null || !Number.isFinite(nota)) return null;
  return nota >= 70 ? "alta" : nota >= 40 ? "média" : "baixa";
}
