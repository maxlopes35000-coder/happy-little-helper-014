export type OfferLabInput = {
  productName: string;
  priceCents: number;
  clearPromise: boolean;
  uniqueMechanism: boolean;
  deliverableDefined: boolean;
  realProofAvailable: boolean;
  guaranteeDays: number;
};

export type OfferLabResult = {
  badge: "ESTIMADO";
  score: number;
  verdict: "PRONTA PARA TESTE" | "REFINAR ANTES DE ANUNCIAR" | "INCOMPLETA";
  strengths: string[];
  gaps: string[];
};

export function evaluateOfferLab(input: OfferLabInput): OfferLabResult {
  const strengths: string[] = [];
  const gaps: string[] = [];
  let score = 0;

  if (input.productName.trim().length >= 3) {
    score += 10;
    strengths.push("Nome da oferta definido.");
  } else {
    gaps.push("Defina um nome claro para a oferta (mínimo 3 caracteres).");
  }

  if (Number.isFinite(input.priceCents) && input.priceCents > 0) {
    score += 15;
    strengths.push("Preço positivo informado.");
  } else {
    gaps.push("Informe um preço maior que zero.");
  }

  if (input.clearPromise) {
    score += 20;
    strengths.push("Promessa específica e verificável.");
  } else {
    gaps.push("Escreva uma promessa objetiva sem exagero ou ganho garantido.");
  }

  if (input.uniqueMechanism) {
    score += 20;
    strengths.push("Mecanismo de entrega diferenciado.");
  } else {
    gaps.push("Explique como o método resolve a dor de forma prática.");
  }

  if (input.deliverableDefined) {
    score += 15;
    strengths.push("Entregável concreto pronto ou especificado.");
  } else {
    gaps.push("Defina exatamente o que o comprador recebe após o pagamento.");
  }

  if (input.realProofAvailable) {
    score += 10;
    strengths.push("Prova real ou demonstração verificável disponível.");
  } else {
    gaps.push("Adicione demonstração real do material (nunca invente depoimentos).");
  }

  if (Number.isFinite(input.guaranteeDays) && input.guaranteeDays >= 7) {
    score += 10;
    strengths.push(`Garantia de ${Math.floor(input.guaranteeDays)} dias reduz atrito.`);
  } else {
    gaps.push("Considere garantia mínima de 7 dias conforme regras de consumo.");
  }

  const verdict: OfferLabResult["verdict"] =
    score >= 80 && input.priceCents > 0 && input.deliverableDefined
      ? "PRONTA PARA TESTE"
      : score >= 50
        ? "REFINAR ANTES DE ANUNCIAR"
        : "INCOMPLETA";

  return { badge: "ESTIMADO", score, verdict, strengths, gaps };
}

export type CreativeHealthInput = {
  ctrPercent: number;
  frequency: number;
  daysRunning: number;
  conversions: number;
};

export type CreativeHealthResult = {
  badge: "ESTIMADO";
  fatigueLevel: "SAUDÁVEL" | "ATENÇÃO" | "FADIGA PROVÁVEL";
  reasons: string[];
  nextAngles: string[];
};

export function analyzeCreativeIntelligence(input: CreativeHealthInput): CreativeHealthResult {
  const ctr = Math.max(0, Number.isFinite(input.ctrPercent) ? input.ctrPercent : 0);
  const freq = Math.max(0, Number.isFinite(input.frequency) ? input.frequency : 0);
  const days = Math.max(0, Number.isFinite(input.daysRunning) ? input.daysRunning : 0);
  const conv = Math.max(0, Number.isFinite(input.conversions) ? input.conversions : 0);

  const reasons: string[] = [];
  let risk = 0;

  if (freq >= 3.5) {
    risk += 2;
    reasons.push(`Frequência alta (${freq.toFixed(1)}): o mesmo público já viu o anúncio repetidas vezes.`);
  } else if (freq >= 2.5) {
    risk += 1;
    reasons.push(`Frequência em subida (${freq.toFixed(1)}): prepare variações de gancho.`);
  }

  if (ctr < 0.8) {
    risk += 2;
    reasons.push(`CTR baixo (${ctr.toFixed(2)}%): os primeiros 3 segundos não estão retendo atenção.`);
  } else if (ctr < 1.3) {
    risk += 1;
    reasons.push(`CTR moderado (${ctr.toFixed(2)}%): há espaço para testar abertura mais direta.`);
  }

  if (days >= 14 && conv === 0) {
    risk += 2;
    reasons.push(`${days} dias no ar sem conversão registrada.`);
  }

  if (reasons.length === 0) {
    reasons.push("Frequência controlada e clique dentro de faixa saudável para continuar observando.");
  }

  const fatigueLevel: CreativeHealthResult["fatigueLevel"] =
    risk >= 3 ? "FADIGA PROVÁVEL" : risk >= 1 ? "ATENÇÃO" : "SAUDÁVEL";

  const nextAngles =
    fatigueLevel === "FADIGA PROVÁVEL"
      ? [
          "Troque os 3 primeiros segundos mantendo a mesma oferta (novo gancho visual).",
          "Teste formato contraste: demonstração prática do entregável por dentro.",
          "Teste ângulo de objeção direta (tempo, simplicidade ou erro comum).",
        ]
      : [
          "Duplique o criativo mantendo o gancho e variando apenas a chamada final.",
          "Crie versão em texto curto ou carrossel para comparar custo por clique.",
        ];

  return { badge: "ESTIMADO", fatigueLevel, reasons, nextAngles };
}

export type ProfitSimulatorInput = {
  priceCents: number;
  units: number;
  gatewayFeePercent: number;
  unitCostCents: number;
  adSpendCents: number;
  fixedCostsCents: number;
};

export type ProfitSimulatorResult = {
  badge: "ESTIMADO";
  grossRevenueCents: number;
  gatewayFeesCents: number;
  variableCostsCents: number;
  netProfitCents: number;
  marginPercent: number | null;
  roasObservedInSim: number | null;
  breakEvenRoas: number | null;
  maxCpaCents: number | null;
  error: string | null;
};

export function simulateProfitScenario(input: ProfitSimulatorInput): ProfitSimulatorResult {
  const invalid =
    !Number.isFinite(input.priceCents) || input.priceCents < 0 ||
    !Number.isFinite(input.units) || input.units < 0 ||
    !Number.isFinite(input.gatewayFeePercent) || input.gatewayFeePercent < 0 || input.gatewayFeePercent > 100 ||
    !Number.isFinite(input.unitCostCents) || input.unitCostCents < 0 ||
    !Number.isFinite(input.adSpendCents) || input.adSpendCents < 0 ||
    !Number.isFinite(input.fixedCostsCents) || input.fixedCostsCents < 0;

  if (invalid) {
    return {
      badge: "ESTIMADO",
      grossRevenueCents: 0,
      gatewayFeesCents: 0,
      variableCostsCents: 0,
      netProfitCents: 0,
      marginPercent: null,
      roasObservedInSim: null,
      breakEvenRoas: null,
      maxCpaCents: null,
      error: "Informe apenas valores numéricos maiores ou iguais a zero (taxa entre 0% e 100%).",
    };
  }

  const grossRevenueCents = Math.round(input.priceCents * input.units);
  const gatewayFeesCents = Math.round(grossRevenueCents * (input.gatewayFeePercent / 100));
  const variableCostsCents = Math.round(input.unitCostCents * input.units);
  const netProfitCents =
    grossRevenueCents - gatewayFeesCents - variableCostsCents - Math.round(input.adSpendCents) - Math.round(input.fixedCostsCents);
  const unitContribution = input.priceCents * (1 - input.gatewayFeePercent / 100) - input.unitCostCents;
  const maxCpaCents = unitContribution > 0 ? Math.floor(unitContribution) : 0;
  const breakEvenRoas = unitContribution > 0 && input.priceCents > 0 ? Number((input.priceCents / unitContribution).toFixed(2)) : null;
  const roasObservedInSim = input.adSpendCents > 0 ? Number((grossRevenueCents / input.adSpendCents).toFixed(2)) : null;
  const marginPercent = grossRevenueCents > 0 ? Number(((netProfitCents / grossRevenueCents) * 100).toFixed(1)) : null;

  return {
    badge: "ESTIMADO",
    grossRevenueCents,
    gatewayFeesCents,
    variableCostsCents,
    netProfitCents,
    marginPercent,
    roasObservedInSim,
    breakEvenRoas,
    maxCpaCents,
    error: null,
  };
}

export type CampaignGuardInput = {
  dailySpendCents: number;
  dailyCapCents: number;
  currentRoas: number | null;
  minRoas: number;
  currentCpaCents: number | null;
  maxCpaCents: number;
};

export type CampaignGuardResult = {
  decision: "MANTER" | "ALERTAR" | "PAUSAR COM CONFIRMAÇÃO";
  triggers: string[];
  utilizationPercent: number | null;
};

export function evaluateCampaignGuard(input: CampaignGuardInput): CampaignGuardResult {
  const triggers: string[] = [];
  let severity = 0;
  const utilizationPercent =
    input.dailyCapCents > 0 ? Number(((input.dailySpendCents / input.dailyCapCents) * 100).toFixed(1)) : null;

  if (input.dailyCapCents > 0 && input.dailySpendCents >= input.dailyCapCents) {
    severity = Math.max(severity, 2);
    triggers.push(`Teto diário atingido (${utilizationPercent}% do limite).`);
  } else if (utilizationPercent !== null && utilizationPercent >= 80) {
    severity = Math.max(severity, 1);
    triggers.push(`Gasto diário em ${utilizationPercent}% do teto.`);
  }

  if (input.currentRoas !== null && input.minRoas > 0 && input.currentRoas < input.minRoas) {
    severity = Math.max(severity, 2);
    triggers.push(`ROAS atual (${input.currentRoas}x) abaixo do mínimo (${input.minRoas}x).`);
  }

  if (input.currentCpaCents !== null && input.maxCpaCents > 0 && input.currentCpaCents > input.maxCpaCents) {
    severity = Math.max(severity, 2);
    triggers.push("CPA atual acima do teto definido.");
  }

  if (triggers.length === 0) {
    triggers.push("Campanha dentro dos limites configurados.");
  }

  const decision: CampaignGuardResult["decision"] =
    severity >= 2 ? "PAUSAR COM CONFIRMAÇÃO" : severity === 1 ? "ALERTAR" : "MANTER";

  return { decision, triggers, utilizationPercent };
}

export type SourceHealthItem = {
  id: string;
  name: string;
  status: "connected" | "waiting" | "error";
  detail: string;
};

export type SourceHealthSummary = {
  connected: number;
  waiting: number;
  error: number;
  overall: "SAUDÁVEL" | "ATENÇÃO" | "AGUARDANDO CONEXÃO";
};

export function summarizeSourceHealth(items: readonly SourceHealthItem[]): SourceHealthSummary {
  const connected = items.filter((i) => i.status === "connected").length;
  const waiting = items.filter((i) => i.status === "waiting").length;
  const error = items.filter((i) => i.status === "error").length;
  const overall: SourceHealthSummary["overall"] =
    error > 0 ? "ATENÇÃO" : connected > 0 ? "SAUDÁVEL" : "AGUARDANDO CONEXÃO";
  return { connected, waiting, error, overall };
}

export type LearningLoopEntry = {
  id: string;
  hypothesis: string;
  outcome: "acertou" | "errou" | "inconclusivo" | null;
  learning: string | null;
};

export type LearningLoopSummary = {
  badge: "MANUAL";
  total: number;
  documented: number;
  wins: number;
  losses: number;
  inconclusive: number;
  hitRatePercent: number | null;
  nextRecommendation: string;
};

export function summarizeLearningLoop(entries: readonly LearningLoopEntry[]): LearningLoopSummary {
  const total = entries.length;
  const documented = entries.filter((e) => Boolean(e.learning?.trim())).length;
  const wins = entries.filter((e) => e.outcome === "acertou").length;
  const losses = entries.filter((e) => e.outcome === "errou").length;
  const inconclusive = entries.filter((e) => e.outcome === "inconclusivo").length;
  const decisive = wins + losses;
  const hitRatePercent = decisive > 0 ? Math.round((wins / decisive) * 100) : null;

  const nextRecommendation =
    total === 0
      ? "Registre o primeiro plano de teste no Laboratório para iniciar o ciclo de aprendizado."
      : documented < total
        ? `Faltam lições escritas em ${total - documented} teste(s): documente o aprendizado antes de abrir novas apostas.`
        : hitRatePercent !== null && hitRatePercent >= 50
          ? "Taxa de acerto igual ou acima de 50% nos testes decisivos: replique a estrutura vencedora em nova variação controlada."
          : "Revise hipótese e critério de parada antes de escalar verba.";

  return {
    badge: "MANUAL",
    total,
    documented,
    wins,
    losses,
    inconclusive,
    hitRatePercent,
    nextRecommendation,
  };
}