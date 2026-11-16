/** D3 · nível gráfico. Puro: decide a partir de sinais do aparelho. */
export type Qualidade = "alta" | "media" | "baixa" | "estatica";
export function escolherQualidade(s: { movimentoReduzido: boolean; nucleos?: number | undefined; memoriaGb?: number | undefined; efeitos?: string | undefined }): Qualidade {
  if (s.movimentoReduzido || s.efeitos === "off") return "estatica";
  if (s.efeitos === "low" || (s.nucleos ?? 8) <= 2 || (s.memoriaGb ?? 8) <= 2) return "baixa";
  if ((s.nucleos ?? 8) <= 4 || (s.memoriaGb ?? 8) <= 4) return "media";
  return "alta";
}
