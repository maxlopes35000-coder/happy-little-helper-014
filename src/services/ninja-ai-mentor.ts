export type MentorEvidenceStatus = "OBSERVED" | "ESTIMATED" | "DEMO" | "INSUFFICIENT_DATA" | "NOT_CONNECTED";

export type MentorMetrics = {
  revenueCents: number;
  spendCents: number;
  profitCents: number;
  conversions: number;
  trackedConversions: number;
  clicks: number;
  impressions: number;
  roas: number;
  cpaCents: number | null;
};

export type MentorContext = {
  metrics: MentorMetrics | null;
  evidence: MentorEvidenceStatus;
  demandValidated: boolean;
  offerMatches: number;
  seoIndexed: boolean | null;
  mediaAmplifierState: "not_connected" | "awaiting_approval" | "active" | "paused_ceiling" | "error";
  sourceTimestamp: string;
};

export type MentorRecommendation = {
  priority: "high" | "medium" | "low";
  title: string;
  action: string;
  reason: string;
  evidence: MentorEvidenceStatus;
};

export type MentorInsight = {
  headline: string;
  recommendations: MentorRecommendation[];
  score: number | null;
  proactiveSignals: string[];
  sources: string[];
  generatedAt: string;
};

export type MentorProvider = "openai" | "anthropic";
export type MentorProviderStatus = {
  provider: MentorProvider;
  state: "connected" | "not_connected" | "error";
  checkedAt: string;
  detail: string;
};

export const MENTOR_DATA_SOURCES = [
  "daily_metrics",
  "campaigns",
  "orders",
  "subscriptions",
  "demand_finder",
  "offer_harvester",
  "seo_auto",
  "media_amplifier",
] as const;

export const MENTOR_FUNCTIONS = [
  "get_project_metrics",
  "get_campaign_performance",
  "get_orders_summary",
  "get_subscription_summary",
  "get_demand_opportunity",
  "get_offer_matches",
  "get_seo_indexing_status",
  "get_media_amplifier_status",
] as const;

export function createMentorInsight(context: MentorContext, generatedAt = new Date().toISOString()): MentorInsight {
  if (context.evidence !== "OBSERVED" || !context.metrics) {
    return {
      headline: "Dados insuficientes para uma recomendação operacional.",
      recommendations: [],
      score: null,
      proactiveSignals: [],
      sources: context.evidence === "NOT_CONNECTED" ? ["conexões reais ainda não estabelecidas"] : MENTOR_DATA_SOURCES.slice(),
      generatedAt,
    };
  }

  const m = context.metrics;
  const recommendations: MentorRecommendation[] = [];
  const proactiveSignals: string[] = [];

  if (m.spendCents > 0 && m.conversions + m.trackedConversions === 0) {
    recommendations.push({
      priority: "high",
      title: "Corrigir conversão antes de escalar",
      action: "Verifique o tracking de lead/checkout/purchase e a passagem de dados entre campanha, oferta e checkout antes de aumentar orçamento.",
      reason: "Existe gasto observado sem conversões observadas.",
      evidence: "OBSERVED",
    });
    proactiveSignals.push("gasto observado sem conversão observada");
  }

  if (m.cpaCents !== null && m.cpaCents > 0 && m.roas < 1 && m.spendCents > 0) {
    recommendations.push({
      priority: "high",
      title: "Revisar eficiência de aquisição",
      action: "Compare campanha, criativo, público e página; não aumente o teto de gasto enquanto a eficiência observada estiver abaixo do ponto de equilíbrio.",
      reason: "ROAS observado abaixo de 1 com CPA observado disponível.",
      evidence: "OBSERVED",
    });
    proactiveSignals.push("ROAS observado abaixo de 1");
  }

  if (m.clicks > 0 && m.conversions + m.trackedConversions > 0) {
    recommendations.push({
      priority: "medium",
      title: "Executar próximo teste controlado",
      action: "Altere uma única variável por vez e compare conversão e CPA observados antes de realocar orçamento.",
      reason: "Há tráfego e conversões observados suficientes para formular um teste mensurável.",
      evidence: "OBSERVED",
    });
  }

  if (context.demandValidated && context.offerMatches > 0) {
    recommendations.push({
      priority: "medium",
      title: "Explorar oportunidade validada",
      action: "Revise o nicho e as ofertas cruzadas do Demand Finder/Offer Harvester e, se fizer sentido, prepare uma página SEO antes de ativar mídia paga.",
      reason: "O contexto contém oportunidade validada e correspondência de oferta observadas.",
      evidence: "OBSERVED",
    });
    proactiveSignals.push("oportunidade validada disponível");
  }

  if (context.seoIndexed === false) {
    recommendations.push({
      priority: "medium",
      title: "Verificar indexação",
      action: "Revise sitemap, Search Console e o estado da página antes de interpretar ausência de tráfego orgânico como falta de demanda.",
      reason: "O status informado indica que a página ainda não está indexada.",
      evidence: "OBSERVED",
    });
    proactiveSignals.push("página SEO não indexada");
  }

  const score = Math.max(0, Math.min(100, Math.round(
    (m.roas >= 1 ? 35 : Math.max(0, m.roas * 35)) +
    ((m.conversions + m.trackedConversions) > 0 ? 30 : 0) +
    (m.clicks > 0 ? 20 : 0) +
    (m.spendCents > 0 ? 15 : 0),
  )));

  return {
    headline: recommendations[0]?.title ?? "Operação sem sinal crítico detectado.",
    recommendations,
    score,
    proactiveSignals,
    sources: ["daily_metrics", "campaigns", "orders"],
    generatedAt,
  };
}

export function buildMentorSystemPolicy(): string {
  return [
    "Você é o NINJA AI Mentor Estratégico.",
    "Seja direto, específico e orientado à ação.",
    "Use somente evidência OBSERVED fornecida pelas funções autorizadas.",
    "Nunca invente métricas, resultados, clientes, tendências ou integrações.",
    "Separe fato observado de estimativa e dado indisponível.",
    "Não prometa resultado garantido.",
    "Não forneça aconselhamento financeiro, fiscal ou regulado como se fosse profissional.",
    "Não execute gasto, alteração de campanha ou publicação externa sem confirmação e autorização exigidas pelo fluxo.",
    "Respeite os termos e limites dos provedores conectados.",
  ].join("\n");
}

export function buildMentorToolDefinitions() {
  return MENTOR_FUNCTIONS.map((name) => ({
    name,
    description: `Consulta somente dados do projeto autenticado: ${name.replaceAll("_", " ")}.`,
    readOnly: true,
  }));
}

export function mentorProviderReadiness(values: Record<string, string | undefined>): MentorProviderStatus[] {
  const checkedAt = new Date().toISOString();
  return [
    {
      provider: "openai",
      state: values.OPENAI_API_KEY?.trim() ? "connected" : "not_connected",
      checkedAt,
      detail: values.OPENAI_API_KEY?.trim() ? "Credencial presente no ambiente; validação de chamada ainda é necessária." : "OPENAI_API_KEY não configurada.",
    },
    {
      provider: "anthropic",
      state: values.ANTHROPIC_API_KEY?.trim() ? "connected" : "not_connected",
      checkedAt,
      detail: values.ANTHROPIC_API_KEY?.trim() ? "Credencial presente no ambiente; validação de chamada ainda é necessária." : "ANTHROPIC_API_KEY não configurada.",
    },
  ];
}

export function shouldNotifyProactively(insight: MentorInsight): boolean {
  return insight.proactiveSignals.length > 0 && insight.recommendations.length > 0;
}
