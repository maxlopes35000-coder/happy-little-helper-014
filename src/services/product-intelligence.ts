// Product Intelligence (pure): turns recorded evidence into an explained decision.
// Every line is tagged OBSERVADO / ESTIMATIVA / HIPÓTESE DA IA / INDISPONÍVEL. Thresholds below
// are NINJA internal decision rules (declared in RULES), not market benchmarks.
import { calculateMargin, MIN_SPEND_IN_BREAK_EVEN_CPAS, type MarginResult, type ViabilityInputs } from "./ninja-viability";

export type EvidenceKind = "observado" | "estimativa" | "hipotese" | "indisponivel";
export type EvidenceItem = { group: "demanda" | "concorrencia" | "publico" | "comercial" | "trafego" | "direitos"; label: string; value: string; kind: EvidenceKind; source: string };

export type Verdict = "promissora" | "mais_dados" | "teste_limitado" | "risco_elevado" | "nao_recomendado";
export const VERDICT_LABEL: Record<Verdict, string> = {
  promissora: "Oportunidade promissora",
  mais_dados: "Necessita de mais dados",
  teste_limitado: "Teste limitado recomendado",
  risco_elevado: "Risco comercial elevado",
  nao_recomendado: "Não recomendado",
};

/** Internal decision rules, shown to the person next to every verdict. */
export const RULES = {
  minMarginPct: 20,
  goodMarginPct: 40,
  goodMonthlySearches: 1000,
  lowMonthlySearches: 100,
  maxBreakEvenConversionPct: 10,
  goodBreakEvenConversionPct: 5,
  scenarioPriceStepPct: 20,
} as const;

export type DemandInput = {
  avgMonthlySearches: number | null;
  trend: "alta" | "estavel" | "baixa" | null;
  competition: "baixa" | "média" | "alta" | null;
  /** Top-of-page bid range from Google Ads, in cents of `bidCurrency`. Not a realized CPC. */
  lowBidCents: number | null;
  highBidCents: number | null;
  bidCurrency: string | null;
  term: string | null;
  country: string | null;
  collectedAt: string | null;
  /** Radar signals (last 30 days) matching the term. */
  radarSignals: number;
  radarCountries: string[];
};

export type CompetitionInput = {
  competitorsObserved: number | null;
  priceMinCents: number | null;
  priceMaxCents: number | null;
  priceCurrency: string | null;
  positioning: string | null;
  differentiation: string | null;
};

export type AudienceInput = {
  buyer: string | null;
  problem: string | null;
  transformation: string | null;
  objections: string[];
  questions: string[];
  benefits: string[];
  language: string | null;
  /** Who wrote the audience fields. */
  origin: "usuario" | "ia_hipotese" | null;
};

export type OwnTraffic = {
  /** Observed in the person's own GA4/Search Console snapshot, when connected. */
  searchClicks: number | null;
  searchImpressions: number | null;
  conversionsTracked: boolean;
  source: string | null;
};

export type AnalysisInput = {
  path: "original" | "revenda";
  rightsCanSell: boolean;
  rightsReasons: string[];
  demand: DemandInput;
  competition: CompetitionInput;
  audience: AudienceInput;
  economics: Omit<ViabilityInputs, "cpaCents" | "conversionRatePct" | "testBudgetCents" | "evidence">;
  riskCapCents: number | null;
  ownTraffic: OwnTraffic | null;
};

export type Scenario = { key: "conservador" | "intermediario" | "otimista"; label: string; priceCents: number; contributionCents: number | null; breakEvenConversionPct: number | null };

export type AnalysisResult = {
  verdict: Verdict;
  verdictLabel: string;
  reasons: string[];
  evidence: EvidenceItem[];
  missing: string[];
  margin: MarginResult;
  marginPct: number | null;
  breakEvenConversionPct: number | null;
  scenarios: Scenario[];
  suggestedTestBudgetCents: number | null;
  testBudgetBasis: string;
  answers: { q: string; a: string; kind: EvidenceKind }[];
  nextStep: string;
};

const fmtMoney = (cents: number, cur: string) => `${cur} ${(cents / 100).toFixed(2).replace(".", ",")}`;
const pct = (n: number) => `${(Math.round(n * 10) / 10).toString().replace(".", ",")}%`;
const nonEmpty = (s: string | null | undefined) => Boolean(s && s.trim());

function marginInputs(e: AnalysisInput["economics"], priceCents: number | null): ViabilityInputs {
  return { ...e, priceCents, cpaCents: null, conversionRatePct: null, testBudgetCents: null, evidence: "estimada" };
}

/** Conversion (sales per 100 clicks) needed to break even when each click costs `bidCents`. */
export function breakEvenConversion(contributionCents: number | null, bidCents: number | null): number | null {
  if (contributionCents == null || contributionCents <= 0 || bidCents == null || bidCents <= 0) return null;
  return Math.round((bidCents / contributionCents) * 10000) / 100;
}

export function analyzeOpportunity(input: AnalysisInput): AnalysisResult {
  const { demand: d, competition: c, audience: a, economics: e } = input;
  const evidence: EvidenceItem[] = [];
  const missing: string[] = [];
  const reasons: string[] = [];
  const adsSrc = d.collectedAt ? `Planejador do Google Ads (${d.country ?? "?"}, ${d.collectedAt.slice(0, 10)})` : "Planejador do Google Ads";

  // A. Demand
  if (d.avgMonthlySearches != null) evidence.push({ group: "demanda", label: `Buscas por mês${d.term ? ` — “${d.term}”` : ""}`, value: d.avgMonthlySearches.toLocaleString("pt-BR"), kind: "observado", source: adsSrc });
  else { evidence.push({ group: "demanda", label: "Buscas por mês", value: "DADO NÃO DISPONÍVEL", kind: "indisponivel", source: "—" }); missing.push("Volume de busca (Google Ads)"); }
  if (d.trend) evidence.push({ group: "demanda", label: "Tendência (12 meses)", value: d.trend, kind: "observado", source: adsSrc });
  evidence.push(
    d.radarSignals > 0
      ? { group: "demanda", label: "Sinais no Radar (30 dias)", value: `${d.radarSignals} sinais em ${d.radarCountries.length} país(es)`, kind: "observado", source: "Radar de Mercado" }
      : { group: "demanda", label: "Sinais no Radar (30 dias)", value: "nenhum sinal encontrado para o termo", kind: "indisponivel", source: "Radar de Mercado" },
  );

  // B. Competition
  if (c.competitorsObserved != null) evidence.push({ group: "concorrencia", label: "Concorrentes identificados", value: String(c.competitorsObserved), kind: "observado", source: "Registrados por você" });
  else { evidence.push({ group: "concorrencia", label: "Concorrentes identificados", value: "DADO NÃO DISPONÍVEL", kind: "indisponivel", source: "—" }); missing.push("Concorrentes observados"); }
  if (c.priceMinCents != null && c.priceMaxCents != null && c.priceCurrency) evidence.push({ group: "concorrencia", label: "Faixa de preço observada", value: `${fmtMoney(c.priceMinCents, c.priceCurrency)} – ${fmtMoney(c.priceMaxCents, c.priceCurrency)}`, kind: "observado", source: "Preços registrados nos candidatos" });
  else evidence.push({ group: "concorrencia", label: "Faixa de preço observada", value: "DADO NÃO DISPONÍVEL", kind: "indisponivel", source: "—" });
  if (d.competition) evidence.push({ group: "concorrencia", label: "Concorrência em anúncios", value: d.competition, kind: "observado", source: adsSrc });

  // C. Audience (always hypotheses unless the person wrote them)
  const audKind: EvidenceKind = a.origin === "usuario" ? "estimativa" : "hipotese";
  const audSrc = a.origin === "usuario" ? "Escrito por você" : "Hipótese da IA — confirmar com o público";
  if (nonEmpty(a.buyer)) evidence.push({ group: "publico", label: "Quem compraria", value: a.buyer!, kind: audKind, source: audSrc });
  if (nonEmpty(a.problem)) evidence.push({ group: "publico", label: "Problema", value: a.problem!, kind: audKind, source: audSrc });
  if (nonEmpty(a.transformation)) evidence.push({ group: "publico", label: "Transformação buscada", value: a.transformation!, kind: audKind, source: audSrc });
  if (a.objections.length) evidence.push({ group: "publico", label: "Objeções", value: a.objections.join(" · "), kind: audKind, source: audSrc });
  if (!nonEmpty(a.problem)) missing.push("Problema que o público quer resolver");

  // D. Economics
  const margin = calculateMargin(marginInputs(e, e.priceCents));
  const contribution = margin.contributionBeforeAdsCents;
  const marginPct = contribution != null && e.priceCents ? Math.round((contribution / e.priceCents) * 1000) / 10 : null;
  if (!margin.ready) missing.push(...margin.missingRequired);
  else {
    evidence.push({ group: "comercial", label: "Margem de contribuição por venda (antes de anúncios)", value: `${fmtMoney(contribution!, e.currency)}${marginPct != null ? ` (${pct(marginPct)} do preço)` : ""}`, kind: "estimativa", source: "Calculadora de margem com os valores que você informou" });
    const excluded = margin.metrics.find((m) => m.key === "contribution")?.excluded ?? [];
    if (excluded.length) evidence.push({ group: "comercial", label: "Fora da conta (não informado)", value: excluded.join(", "), kind: "indisponivel", source: "—" });
  }

  // E. Traffic
  const sameCurrency = d.bidCurrency != null && d.bidCurrency === e.currency;
  const bid = sameCurrency ? d.highBidCents : null;
  const beConv = breakEvenConversion(contribution, bid);
  if (d.lowBidCents != null && d.highBidCents != null && d.bidCurrency) evidence.push({ group: "trafego", label: "Lance estimado no topo da página", value: `${fmtMoney(d.lowBidCents, d.bidCurrency)} – ${fmtMoney(d.highBidCents, d.bidCurrency)}`, kind: "observado", source: `${adsSrc} — estimativa do Google, não é o custo real` });
  else evidence.push({ group: "trafego", label: "Custo por clique", value: "DADO NÃO DISPONÍVEL", kind: "indisponivel", source: "—" });
  if (d.highBidCents != null && d.bidCurrency && !sameCurrency) evidence.push({ group: "trafego", label: "Conversão de equilíbrio", value: `não calculada: lance em ${d.bidCurrency} e preço em ${e.currency} (não convertemos moedas)`, kind: "indisponivel", source: "—" });
  if (beConv != null) evidence.push({ group: "trafego", label: "Para empatar pagando o lance alto", value: `${pct(beConv)} dos cliques precisam comprar`, kind: "estimativa", source: "Margem ÷ lance alto" });
  if (input.ownTraffic) {
    const t = input.ownTraffic;
    if (t.searchClicks != null) evidence.push({ group: "trafego", label: "Cliques do Google no seu site (28 dias)", value: String(t.searchClicks), kind: "observado", source: t.source ?? "Search Console" });
    evidence.push({ group: "trafego", label: "Conversões rastreadas", value: t.conversionsTracked ? "sim" : "não há conversões rastreadas na integração", kind: t.conversionsTracked ? "observado" : "indisponivel", source: t.source ?? "Google Analytics" });
  }

  // Rights
  evidence.push({ group: "direitos", label: input.path === "revenda" ? "Direito de revenda" : "Caminho", value: input.path === "revenda" ? (input.rightsCanSell ? "comprovado" : "não comprovado") : "produto original (criação própria)", kind: input.path === "revenda" ? (input.rightsCanSell ? "observado" : "indisponivel") : "estimativa", source: input.path === "revenda" ? "Evidência de direitos registrada" : "Product Factory" });

  // Scenarios (only the price varies)
  const step = RULES.scenarioPriceStepPct / 100;
  const scenarios: Scenario[] = e.priceCents && margin.ready
    ? ([["conservador", `Conservador (preço −${RULES.scenarioPriceStepPct}%)`, 1 - step], ["intermediario", "Intermediário (preço planejado)", 1], ["otimista", `Otimista (preço +${RULES.scenarioPriceStepPct}%)`, 1 + step]] as const).map(([key, label, f]) => {
        const p = Math.round(e.priceCents! * f);
        const m = calculateMargin(marginInputs(e, p));
        return { key, label, priceCents: p, contributionCents: m.contributionBeforeAdsCents, breakEvenConversionPct: breakEvenConversion(m.contributionBeforeAdsCents, bid) };
      })
    : [];

  // Test budget: enough spend to read a result (3 break-even CPAs), never above the risk cap.
  let suggestedTestBudgetCents: number | null = null;
  let testBudgetBasis = "Informe preço e custos para calcular.";
  if (contribution != null && contribution > 0) {
    const need = contribution * MIN_SPEND_IN_BREAK_EVEN_CPAS;
    if (input.riskCapCents != null) {
      suggestedTestBudgetCents = Math.min(need, input.riskCapCents);
      testBudgetBasis = need > input.riskCapCents
        ? `Limitado pelo seu Teto de Risco (${fmtMoney(input.riskCapCents, e.currency)}). Com esse valor o teste pode não ser conclusivo.`
        : `${MIN_SPEND_IN_BREAK_EVEN_CPAS}× o custo por venda de equilíbrio, dentro do seu Teto de Risco.`;
    } else {
      testBudgetBasis = `Configure o Teto de Risco no Radar. Referência: ${MIN_SPEND_IN_BREAK_EVEN_CPAS}× o custo por venda de equilíbrio = ${fmtMoney(need, e.currency)}.`;
    }
  }

  // Decision
  const demandKnown = d.avgMonthlySearches != null || d.radarSignals > 0;
  let verdict: Verdict;
  if (input.path === "revenda" && !input.rightsCanSell) {
    verdict = "nao_recomendado";
    reasons.push("Não há direito de revenda comprovado. Analise como referência e, se quiser vender, crie um produto original.", ...input.rightsReasons);
  } else if (margin.ready && (contribution ?? 0) <= 0) {
    verdict = "nao_recomendado";
    reasons.push("Com os valores informados, cada venda dá prejuízo antes mesmo dos anúncios.");
  } else if (!margin.ready || !demandKnown) {
    verdict = "mais_dados";
    if (!margin.ready) reasons.push(`Faltam dados para a margem: ${margin.missingRequired.join(", ")}.`);
    if (!demandKnown) reasons.push("Não há sinal de demanda registrado (busca no Google Ads ou sinais do Radar).");
  } else {
    const risks: string[] = [];
    if (marginPct != null && marginPct < RULES.minMarginPct) risks.push(`Margem de ${pct(marginPct)} — abaixo da regra mínima de ${RULES.minMarginPct}%.`);
    if (d.trend === "baixa" && (d.avgMonthlySearches ?? 0) < RULES.lowMonthlySearches) risks.push(`Busca em queda e abaixo de ${RULES.lowMonthlySearches} por mês.`);
    if (beConv != null && beConv > RULES.maxBreakEvenConversionPct) risks.push(`Para empatar seria preciso converter ${pct(beConv)} dos cliques (regra: até ${RULES.maxBreakEvenConversionPct}%).`);
    if (risks.length) { verdict = "risco_elevado"; reasons.push(...risks); }
    else {
      const strong = (d.avgMonthlySearches ?? 0) >= RULES.goodMonthlySearches && d.trend !== "baixa" && (marginPct ?? 0) >= RULES.goodMarginPct && c.competitorsObserved != null && (beConv == null || beConv <= RULES.goodBreakEvenConversionPct);
      verdict = strong ? "promissora" : "teste_limitado";
      if (strong) reasons.push(`Busca de ${d.avgMonthlySearches!.toLocaleString("pt-BR")}/mês, margem de ${pct(marginPct!)} e concorrência mapeada.`);
      else {
        reasons.push("Há sinais positivos, mas não todos os critérios de oportunidade forte.");
        if ((d.avgMonthlySearches ?? 0) < RULES.goodMonthlySearches) reasons.push(`Busca abaixo de ${RULES.goodMonthlySearches.toLocaleString("pt-BR")}/mês ou não medida.`);
        if ((marginPct ?? 0) < RULES.goodMarginPct) reasons.push(`Margem abaixo de ${RULES.goodMarginPct}%.`);
        if (c.competitorsObserved == null) reasons.push("Concorrência ainda não mapeada.");
      }
    }
  }
  reasons.push("Nenhuma análise garante vendas ou lucro.");

  const answers: AnalysisResult["answers"] = [
    { q: "Que problema resolve?", a: a.problem?.trim() || "DADO NÃO DISPONÍVEL", kind: nonEmpty(a.problem) ? audKind : "indisponivel" },
    { q: "Quem tem maior probabilidade de comprar?", a: a.buyer?.trim() || "DADO NÃO DISPONÍVEL", kind: nonEmpty(a.buyer) ? audKind : "indisponivel" },
    { q: "Por que alguém pagaria?", a: a.transformation?.trim() || "DADO NÃO DISPONÍVEL", kind: nonEmpty(a.transformation) ? audKind : "indisponivel" },
    { q: "Que evidências sustentam?", a: evidence.filter((x) => x.kind === "observado").map((x) => `${x.label}: ${x.value}`).join(" · ") || "Nenhuma evidência observada ainda.", kind: evidence.some((x) => x.kind === "observado") ? "observado" : "indisponivel" },
    { q: "Principais objeções?", a: a.objections.join(" · ") || "DADO NÃO DISPONÍVEL", kind: a.objections.length ? audKind : "indisponivel" },
    { q: "Quais concorrentes existem?", a: c.competitorsObserved != null ? `${c.competitorsObserved} registrados${c.positioning ? ` — ${c.positioning}` : ""}` : "DADO NÃO DISPONÍVEL", kind: c.competitorsObserved != null ? "observado" : "indisponivel" },
    { q: "Como diferenciar?", a: c.differentiation?.trim() || "DADO NÃO DISPONÍVEL", kind: nonEmpty(c.differentiation) ? "estimativa" : "indisponivel" },
    { q: "Qual preço testar?", a: scenarios.length ? scenarios.map((s) => `${s.label}: ${fmtMoney(s.priceCents, e.currency)}`).join(" · ") : "Informe um preço planejado.", kind: scenarios.length ? "estimativa" : "indisponivel" },
    { q: "Qual canal faz mais sentido?", a: d.avgMonthlySearches != null && d.avgMonthlySearches >= RULES.lowMonthlySearches ? "Busca do Google (há pessoas procurando o tema)." : d.radarSignals > 0 ? "Conteúdo/vídeo (há interesse no Radar, mas pouca busca medida)." : "DADO NÃO DISPONÍVEL", kind: demandKnown ? "estimativa" : "indisponivel" },
    { q: "Quanto gastar sem passar do risco?", a: suggestedTestBudgetCents != null ? `${fmtMoney(suggestedTestBudgetCents, e.currency)} — ${testBudgetBasis}` : testBudgetBasis, kind: suggestedTestBudgetCents != null ? "estimativa" : "indisponivel" },
    { q: "Cenário de equilíbrio?", a: contribution != null && contribution > 0 ? `Cada venda pode custar até ${fmtMoney(contribution, e.currency)} em anúncios${beConv != null ? `; pagando o lance alto, ${pct(beConv)} dos cliques precisam comprar` : ""}.` : "DADO NÃO DISPONÍVEL", kind: contribution != null && contribution > 0 ? "estimativa" : "indisponivel" },
    { q: "O que ainda falta?", a: missing.length ? missing.join(", ") : "Nada essencial.", kind: missing.length ? "indisponivel" : "estimativa" },
  ];

  const nextStep =
    verdict === "nao_recomendado" ? (input.path === "revenda" && !input.rightsCanSell ? "Criar um produto original na Fábrica a partir das necessidades do público." : "Rever preço e custos antes de seguir.")
    : verdict === "mais_dados" ? `Completar: ${missing.slice(0, 3).join(", ")}.`
    : verdict === "risco_elevado" ? "Só seguir com teste pequeno, dentro do Teto de Risco, depois de melhorar a margem."
    : verdict === "teste_limitado" ? "Criar o produto e fazer um teste pequeno dentro do Teto de Risco."
    : "Criar o produto e preparar o lançamento (sempre com sua aprovação).";
  answers.push({ q: "Próximo passo recomendado?", a: nextStep, kind: "estimativa" });

  return { verdict, verdictLabel: VERDICT_LABEL[verdict], reasons, evidence, missing: [...new Set(missing)], margin, marginPct, breakEvenConversionPct: beConv, scenarios, suggestedTestBudgetCents, testBudgetBasis, answers, nextStep };
}
