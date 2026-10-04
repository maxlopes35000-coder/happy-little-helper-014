export type QualitySource = "OBSERVADO" | "ESTIMADO" | "DEMONSTRAÇÃO";
export type QualityComponent = { value: number | null; source: QualitySource | "SEM_DADOS"; confidence: "alta" | "média" | "baixa"; detail: string };
export type CampaignQualityInput = { channel: string; audience: string; creativeText: string; keywords: string[]; historicalCtrPercent: number | null; landingPageScore: number | null };
export type CampaignQualityResult = { score: number | null; confidence: "alta" | "média" | "baixa"; components: { ctr: QualityComponent; relevance: QualityComponent; landing: QualityComponent }; suggestions: string[]; sourceLabel: "PREVISÃO INTERNA NINJA PROMAX" };
const conservativeCtrByChannel: Record<string, number> = { google: 1, meta: 0.8, tiktok: 0.6 };
function clamp(value: number, min = 0, max = 100) { return Math.min(max, Math.max(min, value)); }
function normalizeCtr(ctrPercent: number) { return clamp((ctrPercent / 5) * 100); }
function tokens(value: string) { return value.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((token) => token.length >= 3); }
function relevanceScore(audience: string, creativeText: string, keywords: string[]) { const a = new Set(tokens(audience)); const c = new Set(tokens([creativeText, ...keywords].join(" "))); if (!a.size || !c.size) return null; return clamp(([...a].filter((token) => c.has(token)).length / a.size) * 100); }
export function calculateCampaignQuality(input: CampaignQualityInput): CampaignQualityResult {
  const suggestions: string[] = [];
  const historical = input.historicalCtrPercent;
  const estimatedCtr = conservativeCtrByChannel[input.channel.toLowerCase()] ?? 0.7;
  const ctrValue = historical != null && Number.isFinite(historical) && historical >= 0 ? historical : estimatedCtr;
  const ctr: QualityComponent = { value: normalizeCtr(ctrValue), source: historical != null ? "OBSERVADO" : "ESTIMADO", confidence: historical != null ? "alta" : "baixa", detail: historical != null ? "CTR histórico observado: " + historical.toFixed(2) + "%." : "CTR conservador estimado: " + estimatedCtr.toFixed(2) + "%; histórico similar insuficiente." };
  if (historical == null) suggestions.push("Colete mais histórico real de campanhas similares para substituir a estimativa de CTR.");
  const relevanceValue = relevanceScore(input.audience, input.creativeText, input.keywords);
  const relevance: QualityComponent = relevanceValue == null ? { value: null, source: "SEM_DADOS", confidence: "baixa", detail: "Público e texto/criativo suficientes não foram informados." } : { value: relevanceValue, source: "OBSERVADO", confidence: "média", detail: "Calculada pelo alinhamento textual entre público, criativo e palavras-chave fornecidos." };
  if (relevanceValue == null) suggestions.push("Informe o público e o texto/criativo para medir a relevância antes da publicação."); else if (relevanceValue < 60) suggestions.push("Ajuste o texto/criativo para repetir com naturalidade os termos centrais do público escolhido.");
  const landing: QualityComponent = input.landingPageScore == null ? { value: null, source: "SEM_DADOS", confidence: "baixa", detail: "A experiência da página ainda não foi observada." } : { value: clamp(input.landingPageScore), source: "OBSERVADO", confidence: "média", detail: "Sinais técnicos observados na URL informada." };
  if (input.landingPageScore == null) suggestions.push("Informe uma URL pública para verificar sinais técnicos da página de destino."); else if (input.landingPageScore < 70) suggestions.push("Melhore velocidade, disponibilidade e clareza técnica da página de destino antes de publicar.");
  const values = [ctr.value, relevance.value, landing.value];
  const score = values.every((value) => value != null) ? Number((values[0]! * 0.5 + values[1]! * 0.25 + values[2]! * 0.25).toFixed(1)) : null;
  const confidence = score == null ? "baixa" : ctr.confidence === "alta" && relevance.confidence === "média" && landing.confidence === "média" ? "média" : "baixa";
  if (score != null && suggestions.length === 0) suggestions.push("Os sinais observados estão adequados para uma pré-qualificação; isso não representa a nota nem o leilão real do Google/Meta.");
  return { score, confidence, components: { ctr, relevance, landing }, suggestions, sourceLabel: "PREVISÃO INTERNA NINJA PROMAX" };
}