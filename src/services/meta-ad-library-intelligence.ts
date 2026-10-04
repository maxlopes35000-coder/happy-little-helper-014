export type SaturationLabel = "BAIXA CONCORRÊNCIA" | "FAIXA SAUDÁVEL" | "SATURADO" | "SEM BASE VERIFICÁVEL";

export type SaturationConfig = { healthyMin: number; healthyMax: number };

export function normalizeSaturationConfig(config?: { healthyMin?: number | undefined; healthyMax?: number | undefined }): SaturationConfig {
  const healthyMin = Math.max(1, Math.floor(Number(config?.healthyMin ?? 20)));
  const healthyMax = Math.max(healthyMin, Math.floor(Number(config?.healthyMax ?? 60)));
  return { healthyMin, healthyMax };
}

export function classifySaturation(activeDistinctAds: number | null, config?: Partial<SaturationConfig>) {
  if (activeDistinctAds === null || !Number.isFinite(activeDistinctAds)) {
    return { label: "SEM BASE VERIFICÁVEL" as SaturationLabel, index: null, explanation: "Não existe contagem pública verificável para esta oferta." };
  }
  const { healthyMin, healthyMax } = normalizeSaturationConfig(config);
  const label: SaturationLabel =
    activeDistinctAds < healthyMin ? "BAIXA CONCORRÊNCIA" :
    activeDistinctAds <= healthyMax ? "FAIXA SAUDÁVEL" : "SATURADO";
  return {
    label,
    index: activeDistinctAds,
    explanation:
      label === "BAIXA CONCORRÊNCIA"
        ? "Poucos anúncios ativos. Pode ser oportunidade, mas também pode indicar pouca validação."
        : label === "FAIXA SAUDÁVEL"
          ? `Referência configurada em ${healthyMin}–${healthyMax} anúncios ativos.`
          : `Acima da faixa configurada (${healthyMin}–${healthyMax}); trate como sinal de competição elevada e possível pressão de CPM, não como métrica oficial da Meta.`,
  };
}

export function buildOfferFingerprint(candidate: {
  pageId?: string | undefined;
  pageName?: string | undefined;
  creativeLinkCaptions: string[];
  creativeLinkTitles?: string[];
  destinationUrl?: string;
}) {
  const destination = candidate.destinationUrl?.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/[#?].*$/, "").replace(/\/+$/, "");
  if (destination) return `destination:${destination}`;
  const page = candidate.pageId || candidate.pageName || "unknown-page";
  const offerHint = [...candidate.creativeLinkCaptions, ...(candidate.creativeLinkTitles ?? [])]
    .map((value) => value.trim().toLowerCase().replace(/\s+/g, " "))
    .filter(Boolean)
    .sort()
    .join("|");
  return `public-fingerprint:${page}:${offerHint || "sem-titulo"}`;
}

export function buildStructuredAdAnalysis(input: {
  creativeBodies: string[];
  captions: string[];
  platforms: string[];
  deliveryStart?: string | undefined;
}) {
  const text = [...input.creativeBodies, ...input.captions].join(" ").toLowerCase();
  const hooks = [
    ["dor/problema", /problema|dor|cansad|difícil|frustra/],
    ["benefício", /resultado|transforma|aprenda|aumente|melhore|economize/],
    ["urgência", /agora|hoje|limitad|últim|prazo/],
    ["oferta", /desconto|oferta|grátis|gratuito|condição/],
    ["prova", /depoimento|cliente|resultado|caso|avalia/],
  ];
  const detected = hooks.filter(([, pattern]) => pattern instanceof RegExp && pattern.test(text)).map(([name]) => name);
  return {
    gatilhos: detected.length ? detected : ["não inferido com segurança"],
    formatoCriativo: input.platforms.length > 1 ? "variações/distribuição multiplataforma observada" : "formato não determinado pela API",
    estruturaOferta: detected.includes("oferta") ? "oferta/promessa identificada; detalhes devem ser verificados na página pública" : "não determinada",
    estruturaPagina: "não determinada pela resposta da Ad Library; abrir página pública para análise sem copiar conteúdo",
    entrega: input.deliveryStart ? "anúncio com data pública de início observada" : "data de início não informada",
    aviso: "ANÁLISE ESTRUTURADA — ESTIMATIVA NINJA baseada em sinais públicos; não reproduz texto ou arquivo do anúncio.",
  };
}
