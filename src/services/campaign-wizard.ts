/**
 * Campaign creation wizard (pure). Drafts are saved in campaign_drafts; the forecast is the existing
 * PREVISÃO INTERNA (campaign-prequalification.ts) written by the server and cleared by the database when
 * the ad content changes. Sending needs a connected ad account, which is not offered here yet.
 */
export type WizardChannel = "meta" | "google" | "tiktok";
export type Objective = "sales" | "leads" | "traffic";

export const CHANNEL_LABEL: Record<WizardChannel, string> = { meta: "Meta (Facebook e Instagram)", google: "Google (Pesquisa)", tiktok: "TikTok" };
export const OBJECTIVE_LABEL: Record<Objective, string> = { sales: "Vendas", leads: "Contatos (leads)", traffic: "Visitas no site" };

export type DraftForm = {
  name: string; channel: WizardChannel; objective: Objective; product_id: string | null; landing_url: string;
  countries: string; daily_budget: string; currency: string; audience_note: string;
  keywords: string; headlines: string; descriptions: string;
};

export const splitLines = (s: string, max: number, maxLen: number) => s.split("\n").map((v) => v.trim()).filter(Boolean).slice(0, max).map((v) => v.slice(0, maxLen));
export const splitCountries = (s: string) => [...new Set(s.split(/[,\s]+/).map((v) => v.trim().toUpperCase()).filter((v) => /^[A-Z]{2}$/.test(v)))].slice(0, 50);

/** "12,50" → 1250. Null when empty/invalid. */
export function parseMoneyToCents(s: string): number | null {
  const t = s.trim().replace(/\./g, "").replace(",", ".");
  if (!t) return null;
  const n = Number(t);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100);
}

export type StepId = "canal" | "pagina" | "orcamento" | "anuncio";
export const STEPS: { id: StepId; label: string }[] = [
  { id: "canal", label: "Objetivo e canal" },
  { id: "pagina", label: "Produto e página" },
  { id: "orcamento", label: "Público e orçamento" },
  { id: "anuncio", label: "Anúncio" },
];

/** Errors per step. Budget above the project's daily cap (Teto de gasto) is refused. */
export function validateStep(step: StepId, f: DraftForm, capCents: number | null): Record<string, string> {
  const e: Record<string, string> = {};
  if (step === "canal") {
    if (!f.name.trim()) e.name = "Dê um nome à campanha.";
    else if (f.name.trim().length > 120) e.name = "Use até 120 caracteres.";
  }
  if (step === "pagina") {
    const url = f.landing_url.trim();
    if (!url) e.landing_url = "Informe a página para onde o anúncio leva.";
    else { try { if (new URL(url).protocol !== "https:") e.landing_url = "Use https://"; } catch { e.landing_url = "Endereço inválido."; } }
  }
  if (step === "orcamento") {
    if (!splitCountries(f.countries).length) e.countries = "Informe pelo menos um país (ex.: BR, PT).";
    const cents = parseMoneyToCents(f.daily_budget);
    if (cents === null) e.daily_budget = "Informe o orçamento por dia.";
    else if (cents < 100) e.daily_budget = "Mínimo de 1,00 por dia.";
    else if (capCents !== null && cents > capCents) e.daily_budget = `Acima do seu teto de gasto diário (${(capCents / 100).toFixed(2).replace(".", ",")}).`;
    if (!/^[A-Z]{3}$/.test(f.currency.trim().toUpperCase())) e.currency = "Moeda com 3 letras (ex.: BRL).";
  }
  if (step === "anuncio") {
    const h = splitLines(f.headlines, 15, 200);
    if (!h.length) e.headlines = "Escreva pelo menos um título.";
    if (f.channel === "google") {
      if (h.length < 3) e.headlines = "O Google pede pelo menos 3 títulos.";
      if (h.some((x) => x.length > 30)) e.headlines = "No Google, cada título tem até 30 caracteres.";
      const d = splitLines(f.descriptions, 5, 300);
      if (d.length < 2) e.descriptions = "O Google pede pelo menos 2 descrições.";
      else if (d.some((x) => x.length > 90)) e.descriptions = "No Google, cada descrição tem até 90 caracteres.";
      if (!splitLines(f.keywords, 200, 200).length) e.keywords = "Informe as palavras-chave.";
    }
  }
  return e;
}

export function firstInvalidStep(f: DraftForm, capCents: number | null): StepId | null {
  for (const s of STEPS) if (Object.keys(validateStep(s.id, f, capCents)).length) return s.id;
  return null;
}

/** Ready = every step valid and a forecast computed for the current content. */
export function readiness(f: DraftForm, capCents: number | null, hasForecast: boolean): { ready: boolean; missing: string[] } {
  const missing = STEPS.filter((s) => Object.keys(validateStep(s.id, f, capCents)).length).map((s) => s.label);
  if (!hasForecast) missing.push("Previsão de qualidade");
  return { ready: missing.length === 0, missing };
}

/** Lowest daily cap among the project's guardrails (null = no cap configured). */
export function dailyCap(guardrails: { max_daily_budget_cents: number | null; max_daily_spend_cents: number | null }[]): number | null {
  const caps = guardrails.flatMap((g) => [g.max_daily_budget_cents, g.max_daily_spend_cents]).filter((v): v is number => typeof v === "number" && v > 0);
  return caps.length ? Math.min(...caps) : null;
}
