/**
 * C1 — PREVISÃO INTERNA NINJA PROMAX (pré-qualificação de campanha).
 *
 * Modelo interno normalizado (0–100). NÃO é a nota de qualidade do Google/Meta/TikTok,
 * NÃO é Ad Rank e NÃO simula o leilão real.
 *
 *   Índice = CTR_estimado * 0.50 + Relevância_texto * 0.25 + Experiência_página * 0.25
 *
 * Cada componente é normalizado para 0–100 antes da ponderação. Se algum componente
 * não puder ser calculado honestamente, o índice NÃO é calculado (score = null).
 */

export type Origin = "OBSERVADO" | "ESTIMADO" | "DEMONSTRAÇÃO" | "SEM DADOS";
export type Channel = "google" | "meta" | "tiktok";

export const WEIGHTS = { ctr: 0.5, relevance: 0.25, landing: 0.25 } as const;
/** Mínimo de impressões observadas para tratar CTR histórico como OBSERVADO. */
export const MIN_HISTORY_IMPRESSIONS = 1000;
/** CTR de referência que corresponde a 100 pontos no componente (normalização interna). */
export const CTR_FULL_SCORE: Record<Channel, number> = { google: 0.06, meta: 0.02, tiktok: 0.015 };
/** Estimativa conservadora, usada apenas sem histórico suficiente — rotulada ESTIMADO. */
export const CONSERVATIVE_CTR: Record<Channel, number> = { google: 0.02, meta: 0.007, tiktok: 0.005 };

export type Component = { value: number | null; origin: Origin; detail: string };
export type HistoryInput = { impressions: number; clicks: number } | null;
export type LandingSignals = {
  reachable: boolean;
  status: number | null;
  responseMs: number | null;
  https: boolean;
  hasTitle: boolean;
  hasMetaDescription: boolean;
  text: string; // título + meta + h1 (minúsculas)
  error?: string;
} | null;

export type DraftInput = {
  channel: Channel;
  objective?: string;
  landingPageUrl?: string;
  keywords: string[];
  headlines: string[];
  descriptions: string[];
};

export type PrequalResult = {
  label: "PREVISÃO INTERNA NINJA PROMAX";
  score: number | null;
  confidence: "alta" | "média" | "baixa";
  estimated: boolean;
  ctr: Component & { ctr: number | null };
  relevance: Component;
  landing: Component;
  suggestions: string[];
  disclaimer: string;
};

export const DISCLAIMER =
  "Previsão interna NINJA PROMAX. Não é a nota do Google, Meta ou TikTok e não simula o leilão real. Pode ajudar a reduzir desperdício inicial; não garante vendas, ROAS ou desempenho.";

const clamp = (n: number) => Math.max(0, Math.min(100, n));
const words = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length > 2);

export function weightedIndex(ctr: number, relevance: number, landing: number): number {
  return Math.round(clamp(ctr) * WEIGHTS.ctr + clamp(relevance) * WEIGHTS.relevance + clamp(landing) * WEIGHTS.landing);
}

export function ctrComponent(channel: Channel, history: HistoryInput): Component & { ctr: number | null } {
  if (history && history.impressions >= MIN_HISTORY_IMPRESSIONS && history.clicks >= 0 && history.clicks <= history.impressions) {
    const ctr = history.clicks / history.impressions;
    return { ctr, value: Math.round(clamp((ctr / CTR_FULL_SCORE[channel]) * 100)), origin: "OBSERVADO", detail: `CTR observado de ${history.impressions} impressões do próprio projeto neste canal.` };
  }
  const ctr = CONSERVATIVE_CTR[channel];
  return { ctr, value: Math.round(clamp((ctr / CTR_FULL_SCORE[channel]) * 100)), origin: "ESTIMADO", detail: `Sem histórico suficiente (mínimo ${MIN_HISTORY_IMPRESSIONS} impressões). Estimativa conservadora interna.` };
}

export function relevanceComponent(d: DraftInput): Component {
  const terms = new Set([...d.keywords.flatMap(words), ...words(d.objective ?? "")]);
  const copy = [...d.headlines, ...d.descriptions];
  if (terms.size === 0 || copy.length === 0) return { value: null, origin: "SEM DADOS", detail: "Faltam palavras-chave/objetivo ou títulos/descrições para comparar." };
  const copyWords = new Set(copy.flatMap(words));
  const covered = [...terms].filter((t) => copyWords.has(t)).length;
  const coverage = covered / terms.size;
  const headlineHit = d.headlines.filter((h) => words(h).some((w) => terms.has(w))).length / Math.max(1, d.headlines.length);
  return { value: Math.round(clamp(coverage * 70 + headlineHit * 30)), origin: "OBSERVADO", detail: `${covered}/${terms.size} termos do rascunho aparecem nos textos.` };
}

export function landingComponent(s: LandingSignals, keywords: string[]): Component {
  if (!s || !s.reachable) return { value: null, origin: "SEM DADOS", detail: s?.error ? `Página não verificada: ${s.error}.` : "Página não verificada." };
  let v = 0;
  if (s.status !== null && s.status >= 200 && s.status < 300) v += 35;
  if (s.https) v += 15;
  if (s.responseMs !== null) v += s.responseMs <= 1500 ? 20 : s.responseMs <= 4000 ? 10 : 0;
  if (s.hasTitle) v += 10;
  if (s.hasMetaDescription) v += 10;
  const kw = new Set(keywords.flatMap(words));
  if (kw.size && words(s.text).some((w) => kw.has(w))) v += 10;
  return { value: clamp(v), origin: "OBSERVADO", detail: `HTTP ${s.status ?? "?"}, resposta em ${s.responseMs ?? "?"} ms (medido pelo servidor, uma amostra).` };
}

export function buildSuggestions(d: DraftInput, ctr: Component, rel: Component, land: Component, s: LandingSignals): string[] {
  const out: string[] = [];
  if (!d.landingPageUrl) out.push("Informe a URL final da página para medir a experiência da página.");
  else if (land.value === null) out.push("A página não respondeu com segurança; confirme que ela está publicada e acessível publicamente.");
  if (s && s.reachable) {
    if (!s.https) out.push("Use HTTPS na página de destino.");
    if (s.responseMs !== null && s.responseMs > 1500) out.push("A página demorou a responder; reduza peso de imagens e scripts.");
    if (!s.hasTitle) out.push("Adicione um <title> claro na página.");
    if (!s.hasMetaDescription) out.push("Adicione uma meta description alinhada à oferta.");
  }
  if (d.keywords.length === 0) out.push("Adicione palavras-chave/termos de público para avaliar relevância.");
  if (d.headlines.length < 3) out.push("Escreva pelo menos 3 títulos.");
  if (d.descriptions.length < 2) out.push("Escreva pelo menos 2 descrições.");
  if (rel.value !== null && rel.value < 60) out.push("Inclua as palavras-chave principais nos títulos e descrições.");
  if (ctr.origin === "ESTIMADO") out.push("CTR é estimado: comece com orçamento conservador e reavalie após dados observados.");
  return out;
}

export function prequalify(d: DraftInput, history: HistoryInput, landing: LandingSignals): PrequalResult {
  const ctr = ctrComponent(d.channel, history);
  const relevance = relevanceComponent(d);
  const land = landingComponent(landing, d.keywords);
  const score = relevance.value === null || land.value === null || ctr.value === null ? null : weightedIndex(ctr.value, relevance.value, land.value);
  const estimated = ctr.origin !== "OBSERVADO";
  const confidence = score === null ? "baixa" : estimated ? "média" : "alta";
  return { label: "PREVISÃO INTERNA NINJA PROMAX", score, confidence, estimated, ctr, relevance, landing: land, suggestions: buildSuggestions(d, ctr, relevance, land, landing), disclaimer: DISCLAIMER };
}

/* ---------------- Segurança de URL (anti-SSRF) ---------------- */

function ipv4Private(h: string): boolean {
  const m = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}

export function checkPublicUrl(raw: string): { ok: true; url: URL } | { ok: false; reason: string } {
  let url: URL;
  try { url = new URL(raw); } catch { return { ok: false, reason: "URL inválida" }; }
  if (url.protocol !== "http:" && url.protocol !== "https:") return { ok: false, reason: "esquema não permitido" };
  if (url.username || url.password) return { ok: false, reason: "credenciais na URL não permitidas" };
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) return { ok: false, reason: "host local bloqueado" };
  if (host.includes(":")) return { ok: false, reason: "IPv6 literal bloqueado" };
  if (/^\d+$/.test(host) || /^0x/i.test(host)) return { ok: false, reason: "host numérico bloqueado" };
  if (ipv4Private(host)) return { ok: false, reason: "IP privado/reservado bloqueado" };
  if (!host.includes(".")) return { ok: false, reason: "host sem domínio público" };
  if (url.port && !["80", "443"].includes(url.port)) return { ok: false, reason: "porta não permitida" };
  return { ok: true, url };
}
