/**
 * NINJA CREATIVE & OFFER INTELLIGENCE ENGINE (camada central pura e compartilhada).
 * Unifica contexto de produto, público, oferta, evidências, seleção explicável dos 20 formatos,
 * gerador profissional de prompts de imagem (21 itens + entrega A–K), engenharia de ofertas,
 * avaliação explicável em 12 dimensões, classificação de anúncios observados e aprendizado real.
 *
 * Regra de ouro: nenhum dado é inventado; toda métrica carrega origem e lacunas explícitas.
 */
import {
  CREATIVE_ASPECT_SPECS,
  CREATIVE_FORMATS_20,
  type CreativeAspectRatio,
  type CreativeFormat,
  type FunnelStage,
  type ProductKind,
} from "./creative-formats-20";
import { calculateMargin, EMPTY_INPUTS } from "./ninja-viability";
import { adGatekeeper } from "./ad-creatives";

export type DataSeal = "OBSERVADO" | "ESTIMADO" | "HIPÓTESE" | "DEMONSTRAÇÃO" | "SEM DADOS";

export interface EvidenceRecord {
  id: string;
  kind: "depoimento" | "avaliacao" | "captura" | "demonstracao" | "foto" | "estudo_caso" | "resultado" | "pesquisa";
  summary: string;
  source: string;
  collectedAt: string;
  authorized: boolean;
  seal: DataSeal;
}

export interface AudienceContext {
  primaryAudience: string;
  secondarySegments: string[];
  needs: string[];
  pains: string[];
  desires: string[];
  objections: string[];
  frequentQuestions: string[];
  knowledgeLevel: "iniciante" | "intermediario" | "avancado" | "nao_informado";
  awarenessLevel: "inconsciente" | "problema" | "solucao" | "produto" | "mais_consciente" | "nao_informado";
  usageSituations: string[];
  purchaseBlockers: string[];
}

export interface OfferPlanItem {
  id: string;
  name: string;
  tier: "simples" | "completo" | "unico" | "recorrente";
  priceCents: number | null;
  previousPriceCents?: number | null;
  previousPriceVerified?: boolean;
  deliverables: string[];
  bonuses: string[];
  checkoutUrl?: string | null;
  highlighted?: boolean;
}

export interface OfferContext {
  problemSolved: string;
  solutionPresented: string;
  mainBenefit: string;
  secondaryBenefits: string[];
  differentials: string[];
  mechanism: string;
  deliverables: string[];
  realBonuses: string[];
  limitations: string[];
  requirements: string[];
  priceCents: number | null;
  costCents: number | null;
  commissionPct: number | null;
  paymentFeePct: number | null;
  taxPct: number | null;
  shippingCents: number | null;
  refundRatePct: number | null;
  riskCeilingCents: number | null;
  guaranteeDays: number | null;
  guaranteeConditions: string;
  realDeadlineIso: string | null;
  checkoutUrl: string | null;
  plans: OfferPlanItem[];
  hasAuthorityFigure: boolean;
  authorityName: string;
  authorityCredentials: string;
  regulatedSegment: "nenhum" | "saude" | "financas";
}

export interface ProductContext {
  id: string;
  name: string;
  category: string;
  niche: string;
  subniche: string;
  productKind: ProductKind;
  deliveryFormat: string;
  country: string;
  language: string;
  currency: "BRL" | "USD" | "EUR" | "GBP" | "CAD" | "MXN";
  stage: "validacao" | "lancamento" | "ativo" | "escala";
  salesChannel: string;
  seal: DataSeal;
  sourceLabel: string;
  audience: AudienceContext;
  offer: OfferContext;
  evidences: EvidenceRecord[];
  missingFields: string[];
}

export interface CreativeRecommendation {
  format: CreativeFormat;
  score: number;
  funnelStage: FunnelStage;
  justification: string;
  visualConcept: string;
  headline: string;
  supportCopy: string;
  warnings: string[];
  originSeal: DataSeal;
}

export interface CreativePromptPackage {
  // Entrega A–K
  concept: string;
  format: CreativeFormat;
  strategicJustification: string;
  headline: string;
  artCopy: string;
  fullVisualPrompt: string;
  negativeRestrictions: string[];
  recommendedRatio: CreativeAspectRatio;
  compositionInstructions: string[];
  abVariations: { label: string; headline: string; angle: string }[];
  qualityChecklist: string[];
  textInImageMode: "com_texto_curto" | "sem_texto_para_editor";
  gatekeeperIssues: string[];
  // 21 itens estruturados
  fields21: Record<string, string>;
  originSeal: DataSeal;
}

export interface OfferEngineeringResult {
  recommendedModel: "plano_unico" | "dois_planos" | "assinatura" | "consultivo";
  commercialRationale: string;
  suggestedPlans: OfferPlanItem[];
  marginSummary: {
    seal: DataSeal;
    marginCents: number | null;
    marginPct: number | null;
    excludedComponents: string[];
    sourceNote: string;
  };
  warnings: string[];
}

export interface EvaluationDimension {
  id: string;
  label: string;
  status: "forte" | "parcial" | "lacuna" | "inconclusivo";
  justification: string;
  evidences: string[];
  gaps: string[];
  nextAction: string;
}

export interface ReadinessEvaluation {
  inconclusive: boolean;
  headline: string;
  dimensions: EvaluationDimension[];
  summaryNote: string;
}

export interface PerformanceRecord {
  id: string;
  creativeName: string;
  formatId: string | null;
  version: string;
  platform: string;
  accountId: string;
  windowLabel: string;
  currency: string;
  audience: string;
  attributionMethod: string;
  source: string;
  collectedAt: string;
  seal: DataSeal;
  impressions: number;
  reach: number;
  clicks: number;
  conversions: number;
  spendCents: number;
  revenueCents: number;
  refunds: number;
}

export interface PerformanceInsightSummary {
  seal: DataSeal;
  totalRecords: number;
  byCurrency: {
    currency: string;
    impressions: number;
    clicks: number;
    conversions: number;
    spendCents: number;
    revenueCents: number;
    ctrPct: number | null;
    cpcCents: number | null;
    cpaCents: number | null;
    roas: number | null;
  }[];
  topObservedCreatives: { creativeName: string; formatId: string | null; ctrPct: number | null; conversions: number; note: string }[];
  fatigueSignals: string[];
  warnings: string[];
}

const clean = (v: string | null | undefined) => (v ?? "").trim();
const uniq = (list: (string | null | undefined)[] | undefined) =>
  [...new Set((list ?? []).map((x) => clean(x)).filter(Boolean))];

export function detectRegulatedSegment(text: string): "nenhum" | "saude" | "financas" {
  const s = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (/(emagrec|saude|suplement|medic|clinica|dieta|estetica|pele|cabelo|terapia|ansiedade)/.test(s)) return "saude";
  if (/(invest|renda extra|cripto|trade|forex|credito|emprestimo|financas pessoais|dinheiro)/.test(s)) return "financas";
  return "nenhum";
}

export function inferProductKind(rawType?: string | null, description?: string | null): ProductKind {
  const s = `${rawType ?? ""} ${description ?? ""}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (/planilha/.test(s)) return "planilha";
  if (/template|molde|canva|pack/.test(s)) return "pack_templates";
  if (/curso|aula|modulo/.test(s)) return "curso";
  if (/mentoria|consultoria/.test(s)) return "mentoria";
  if (/comunidade|clube/.test(s)) return "comunidade";
  if (/software|saas|app|ferramenta/.test(s)) return "software";
  if (/assinatura|mensal/.test(s)) return "assinatura";
  if (/servico|agencia|gestao/.test(s)) return "servico";
  if (/fisico|frete|embalagem|camiseta|cosmetico/.test(s)) return "produto_fisico";
  if (/kit/.test(s)) return "kit";
  if (/combo/.test(s)) return "combo";
  if (/afiliad/.test(s)) return "afiliado";
  if (/e-?book/.test(s)) return "ebook";
  if (/guia/.test(s)) return "guia_digital";
  return "pdf";
}

export interface UnifiedContextInput {
  id?: string;
  name?: string | null;
  category?: string | null;
  niche?: string | null;
  subniche?: string | null;
  productKind?: ProductKind;
  deliveryFormat?: string | null;
  country?: string | null;
  language?: string | null;
  currency?: string | null;
  stage?: ProductContext["stage"];
  salesChannel?: string | null;
  sourceLabel?: string;
  seal?: DataSeal;
  description?: string | null;
  audience?: Partial<AudienceContext>;
  offer?: Partial<OfferContext>;
  evidences?: EvidenceRecord[];
}

export function buildUnifiedProductContext(input: UnifiedContextInput): ProductContext {
  const name = clean(input.name);
  const description = clean(input.description);
  const productKind = input.productKind ?? inferProductKind(input.category, `${name} ${description}`);
  const allowedCurrencies = new Set(["BRL", "USD", "EUR", "GBP", "CAD", "MXN"]);
  const currency = (allowedCurrencies.has((input.currency ?? "").toUpperCase())
    ? (input.currency ?? "BRL").toUpperCase()
    : "BRL") as ProductContext["currency"];

  const audience: AudienceContext = {
    primaryAudience: clean(input.audience?.primaryAudience),
    secondarySegments: uniq(input.audience?.secondarySegments),
    needs: uniq(input.audience?.needs),
    pains: uniq(input.audience?.pains),
    desires: uniq(input.audience?.desires),
    objections: uniq(input.audience?.objections),
    frequentQuestions: uniq(input.audience?.frequentQuestions),
    knowledgeLevel: input.audience?.knowledgeLevel ?? "nao_informado",
    awarenessLevel: input.audience?.awarenessLevel ?? "nao_informado",
    usageSituations: uniq(input.audience?.usageSituations),
    purchaseBlockers: uniq(input.audience?.purchaseBlockers),
  };

  const offer: OfferContext = {
    problemSolved: clean(input.offer?.problemSolved),
    solutionPresented: clean(input.offer?.solutionPresented) || description,
    mainBenefit: clean(input.offer?.mainBenefit),
    secondaryBenefits: uniq(input.offer?.secondaryBenefits),
    differentials: uniq(input.offer?.differentials),
    mechanism: clean(input.offer?.mechanism),
    deliverables: uniq(input.offer?.deliverables),
    realBonuses: uniq(input.offer?.realBonuses),
    limitations: uniq(input.offer?.limitations),
    requirements: uniq(input.offer?.requirements),
    priceCents: typeof input.offer?.priceCents === "number" && input.offer.priceCents > 0 ? Math.round(input.offer.priceCents) : null,
    costCents: typeof input.offer?.costCents === "number" && input.offer.costCents >= 0 ? Math.round(input.offer.costCents) : null,
    commissionPct: typeof input.offer?.commissionPct === "number" ? input.offer.commissionPct : null,
    paymentFeePct: typeof input.offer?.paymentFeePct === "number" ? input.offer.paymentFeePct : null,
    taxPct: typeof input.offer?.taxPct === "number" ? input.offer.taxPct : null,
    shippingCents: typeof input.offer?.shippingCents === "number" ? Math.round(input.offer.shippingCents) : null,
    refundRatePct: typeof input.offer?.refundRatePct === "number" ? input.offer.refundRatePct : null,
    riskCeilingCents: typeof input.offer?.riskCeilingCents === "number" ? Math.round(input.offer.riskCeilingCents) : null,
    guaranteeDays: typeof input.offer?.guaranteeDays === "number" && input.offer.guaranteeDays > 0 ? Math.round(input.offer.guaranteeDays) : null,
    guaranteeConditions: clean(input.offer?.guaranteeConditions),
    realDeadlineIso: clean(input.offer?.realDeadlineIso) || null,
    checkoutUrl: clean(input.offer?.checkoutUrl) || null,
    plans: input.offer?.plans ?? [],
    hasAuthorityFigure: Boolean(input.offer?.hasAuthorityFigure && clean(input.offer?.authorityName)),
    authorityName: clean(input.offer?.authorityName),
    authorityCredentials: clean(input.offer?.authorityCredentials),
    regulatedSegment:
      input.offer?.regulatedSegment ??
      detectRegulatedSegment(`${name} ${input.niche ?? ""} ${description} ${offer_text(input.offer)}`),
  };

  const evidences = input.evidences ?? [];
  const missingFields: string[] = [];
  if (!name) missingFields.push("Nome do produto");
  if (!clean(input.niche)) missingFields.push("Nicho de mercado");
  if (!audience.primaryAudience) missingFields.push("Público principal");
  if (audience.pains.length === 0) missingFields.push("Dores reais do público");
  if (audience.objections.length === 0) missingFields.push("Objeções de compra");
  if (!offer.mainBenefit) missingFields.push("Benefício principal");
  if (offer.deliverables.length === 0) missingFields.push("Lista de entregáveis reais");
  if (offer.priceCents === null) missingFields.push("Preço de venda");
  if (!offer.checkoutUrl) missingFields.push("Link HTTPS do checkout");
  if (!evidences.some((e) => e.authorized && e.seal === "OBSERVADO")) {
    missingFields.push("Evidências ou depoimentos reais autorizados");
  }

  return {
    id: input.id ?? "contexto-atual",
    name: name || "Produto sem nome",
    category: clean(input.category) || "Digital",
    niche: clean(input.niche) || "Não informado",
    subniche: clean(input.subniche),
    productKind,
    deliveryFormat: clean(input.deliveryFormat) || (productKind === "produto_fisico" ? "Envio físico" : "Acesso digital"),
    country: clean(input.country) || "BR",
    language: clean(input.language) || "pt-BR",
    currency,
    stage: input.stage ?? "validacao",
    salesChannel: clean(input.salesChannel) || "Página de vendas",
    seal: input.seal ?? (name ? "ESTIMADO" : "SEM DADOS"),
    sourceLabel: input.sourceLabel ?? "Contexto central NINJA PROMAX",
    audience,
    offer,
    evidences,
    missingFields,
  };
}

function offer_text(o?: Partial<OfferContext>): string {
  return `${o?.problemSolved ?? ""} ${o?.mainBenefit ?? ""} ${(o?.deliverables ?? []).join(" ")}`;
}

export function recommendCreativeFormats(
  ctx: ProductContext,
  opts: { funnelStage?: FunnelStage; goal?: "descoberta" | "consideracao" | "conversao"; channel?: string; limit?: number } = {},
): CreativeRecommendation[] {
  const stage: FunnelStage =
    opts.funnelStage ?? (opts.goal === "conversao" ? "FUNDO" : opts.goal === "consideracao" ? "MEIO" : "TOPO");
  const limit = Math.min(5, Math.max(3, opts.limit ?? 5));
  const hasRealProof = ctx.evidences.some((e) => e.authorized && (e.kind === "depoimento" || e.kind === "avaliacao" || e.kind === "resultado"));
  const hasRealOfferPrice = ctx.offer.priceCents !== null;
  const hasDeliverables = ctx.offer.deliverables.length >= 2;
  const hasObjections = ctx.audience.objections.length > 0;
  const hasDifferentials = ctx.offer.differentials.length > 0;

  const scored = CREATIVE_FORMATS_20.map((format) => {
    let score = 20;
    const reasons: string[] = [];
    const warnings: string[] = [];

    if (format.funnelStages.includes(stage)) {
      score += 30;
      reasons.push(`Alinhado à etapa ${stage} do funil.`);
    } else {
      score -= 10;
    }

    if (format.compatibleProductTypes.includes(ctx.productKind)) {
      score += 20;
      reasons.push(`Compatível com produto do tipo ${ctx.productKind.replace("_", " ")}.`);
    }

    if (format.id === "o-que-voce-recebe-unboxing" && hasDeliverables) {
      score += 24;
      reasons.push(`O produto possui ${ctx.offer.deliverables.length} entregáveis reais para tangibilizar.`);
    }
    if (format.id === "destaque-de-beneficios-callouts" && (hasDifferentials || ctx.offer.secondaryBenefits.length >= 2)) {
      score += 18;
      reasons.push("Há diferenciais/benefícios claros para destacar em chamadas visuais.");
    }
    if (format.id === "tabuleiro-quatro-quadros" && (hasDeliverables || ctx.offer.secondaryBenefits.length >= 2)) {
      score += 16;
      reasons.push("Permite exibir benefício, produto e uso real na mesma peça.");
    }
    if (format.id === "print-de-conversa" && hasObjections) {
      score += 18;
      reasons.push(`Responde diretamente à objeção cadastrada: “${ctx.audience.objections[0]}”.`);
      warnings.push("Identificar como ilustração caso o diálogo seja dramatizado.");
    }
    if (format.id === "nos-vs-eles" && hasDifferentials) {
      score += 16;
      reasons.push("Destaca diferenciais objetivos sem citar concorrentes pelo nome.");
    }
    if (format.id === "banner-de-oferta") {
      if (hasRealOfferPrice && stage === "FUNDO") {
        score += 22;
        reasons.push("Preço real cadastrado permite oferta direta para fundo de funil.");
      } else if (!hasRealOfferPrice) {
        score -= 35;
        warnings.push("Preço não informado: não usar banner de oferta sem valor real.");
      }
    }
    if (format.evidenceRequirements.requiresRealProof) {
      if (hasRealProof) {
        score += 25;
        reasons.push("Há prova social real e autorizada cadastrada nas evidências.");
      } else {
        score -= 60;
        warnings.push("Bloqueado por falta de depoimento/avaliação real autorizada.");
      }
    }
    if (format.evidenceRequirements.requiresAuthority) {
      if (ctx.offer.hasAuthorityFigure) {
        score += 22;
        reasons.push(`Conta com especialista real identificado (${ctx.offer.authorityName}).`);
      } else {
        score -= 55;
        warnings.push("Exige especialista ou fundador real com foto e credenciais autorizadas.");
      }
    }
    if (format.id === "antes-e-depois" && ctx.offer.regulatedSegment === "saude") {
      score -= 45;
      warnings.push("Segmento de saúde: políticas de anúncios restringem antes/depois corporal.");
    }
    if (ctx.offer.regulatedSegment !== "nenhum") {
      warnings.push(`Segmento regulado (${ctx.offer.regulatedSegment}): revisar afirmações antes de anunciar.`);
    }

    const pain = ctx.audience.pains[0];
    const benefit = ctx.offer.mainBenefit || ctx.offer.solutionPresented || ctx.name;
    const headline = buildContextualHeadline(format, ctx, pain, benefit);
    const supportCopy = buildContextualSupportCopy(format, ctx);
    const visualConcept = `${format.name} para ${ctx.name} (${ctx.deliveryFormat}), focado em ${
      ctx.audience.primaryAudience || "público informado"
    }, seguindo a estrutura: ${format.visualStructure.slice(0, 3).join("; ")}.`;

    return {
      format,
      score,
      funnelStage: stage,
      justification: reasons.join(" ") || `Formato adequado para testar ângulos de ${stage} sem depender de provas ainda ausentes.`,
      visualConcept,
      headline,
      supportCopy,
      warnings: uniq(warnings),
      originSeal: ctx.missingFields.length > 5 ? ("HIPÓTESE" as DataSeal) : ("ESTIMADO" as DataSeal),
    };
  });

  // Never recommend formats blocked by missing mandatory proof/authority
  const eligible = scored.filter((item) => {
    if (item.format.evidenceRequirements.requiresRealProof && !hasRealProof) return false;
    if (item.format.evidenceRequirements.requiresAuthority && !ctx.offer.hasAuthorityFigure) return false;
    return true;
  });

  return eligible.sort((a, b) => b.score - a.score).slice(0, limit);
}

function buildContextualHeadline(format: CreativeFormat, ctx: ProductContext, pain: string | undefined, benefit: string): string {
  const shortBenefit = benefit.split(/[.!?]/)[0]?.trim().slice(0, 75) || ctx.name;
  switch (format.id) {
    case "banner-de-oferta":
      return ctx.offer.priceCents
        ? `${ctx.name} por ${formatMoney(ctx.offer.priceCents, ctx.currency)}`
        : `Conheça a oferta de ${ctx.name}`;
    case "o-que-voce-recebe-unboxing":
      return ctx.offer.deliverables.length
        ? `Tudo o que vem no ${ctx.name} (${ctx.offer.deliverables.length} entregas)`
        : `Veja o que você recebe em ${ctx.name}`;
    case "depoimento-em-destaque": {
      const proof = ctx.evidences.find((e) => e.authorized && e.kind === "depoimento");
      return proof ? `“${proof.summary.slice(0, 90)}”` : `[Inserir depoimento real autorizado sobre ${ctx.name}]`;
    }
    case "endosso-de-autoridade":
      return ctx.offer.authorityName
        ? `${ctx.offer.authorityName}: ${shortBenefit}`
        : shortBenefit;
    case "nos-vs-eles":
      return `Jeito improvisado vs. ${ctx.name}`;
    case "listicle-lista-numerada":
      return `${Math.max(3, Math.min(5, ctx.offer.deliverables.length || 3))} razões práticas para usar ${ctx.name}`;
    case "print-de-conversa":
      return ctx.audience.objections[0] ? `“${ctx.audience.objections[0]}”` : `Dúvida comum sobre ${ctx.name}`;
    case "uma-ideia-so-tipografia":
      return pain ? pain.slice(0, 75) : shortBenefit;
    case "anti-anuncio":
      return `Não escolha ${ctx.name} se você busca fórmula mágica.`;
    default:
      return shortBenefit;
  }
}

function buildContextualSupportCopy(format: CreativeFormat, ctx: ProductContext): string {
  const parts: string[] = [];
  if (ctx.audience.primaryAudience) parts.push(`Pensado para ${ctx.audience.primaryAudience}.`);
  if (ctx.offer.deliverables.length) parts.push(`Inclui: ${ctx.offer.deliverables.slice(0, 3).join(", ")}.`);
  if (ctx.offer.guaranteeDays) parts.push(`Garantia declarada de ${ctx.offer.guaranteeDays} dias.`);
  if (!parts.length) parts.push(`${ctx.name} (${ctx.deliveryFormat}) — preencha público e entregáveis para refinar a copy.`);
  if (format.id === "print-de-conversa") parts.push("(Diálogo ilustrativo baseado em dúvida real do público.)");
  return parts.join(" ");
}

export function generateCreativePromptPackage(
  ctx: ProductContext,
  format: CreativeFormat,
  opts: {
    ratio?: CreativeAspectRatio;
    funnelStage?: FunnelStage;
    goal?: string;
    textInImageMode?: "com_texto_curto" | "sem_texto_para_editor";
    palette?: string;
  } = {},
): CreativePromptPackage {
  const ratio: CreativeAspectRatio = opts.ratio ?? format.recommendedRatios[0] ?? "4:5";
  const spec = CREATIVE_ASPECT_SPECS[ratio];
  const funnelStage: FunnelStage = opts.funnelStage ?? format.funnelStages[0] ?? "TOPO";
  const textInImageMode = opts.textInImageMode ?? "sem_texto_para_editor";
  const goal = clean(opts.goal) || format.objective;
  const palette = clean(opts.palette) || "Preto carbono (#050508), grafite (#0D0E12), prata metálico e contraste branco nítido";
  const pain = ctx.audience.pains[0];
  const benefit = ctx.offer.mainBenefit || ctx.offer.solutionPresented || ctx.name;
  const headline = buildContextualHeadline(format, ctx, pain, benefit);
  const artCopy = buildContextualSupportCopy(format, ctx);

  const fidelityRule =
    ctx.productKind === "pdf" || ctx.productKind === "ebook" || ctx.productKind === "guia_digital"
      ? "Representar fielmente como material digital/PDF legível; NÃO inventar interface de software ou aplicativo inexistente."
      : ctx.productKind === "produto_fisico"
        ? "Preservar fielmente embalagem, dimensões e características reais do produto físico."
        : `Representar fielmente o formato real (${ctx.deliveryFormat}), sem inventar módulos ou recursos.`;

  const textRule =
    textInImageMode === "sem_texto_para_editor"
      ? "GERAR IMAGEM SEM TEXTO EMBUtIDO: reservar área limpa no terço superior para aplicar a headline no editor do NINJA PROMAX, evitando letras distorcidas."
      : `Inserir apenas headline ultra-curta e legível (“${headline}”), com alto contraste no terço superior.`;

  const negativeRestrictions = [
    "Sem textos ilegíveis, letras deformadas ou marcas d'água",
    "Sem depoimentos, avaliações, selos de 'mais vendido' ou números inventados",
    "Sem logotipos de terceiros, personagens protegidos ou imitação enganosa de apps oficiais",
    "Sem promessas garantidas de ganho financeiro ou transformações corporais proibidas",
    fidelityRule,
  ];

  const compositionInstructions = [
    `Proporção ${ratio} (${spec.width}×${spec.height}px) — ${spec.placement}.`,
    spec.safeAreaNote,
    `Hierarquia visual: ${format.infoHierarchy.join(" → ")}.`,
    `Estrutura obrigatória do formato: ${format.visualStructure.join("; ")}.`,
    textRule,
  ];

  const fields21: Record<string, string> = {
    "1. Contexto do produto": `${ctx.name} (${ctx.productKind.replace("_", " ")} · ${ctx.deliveryFormat} · nicho: ${ctx.niche})`,
    "2. Objetivo do anúncio": goal,
    "3. Público": ctx.audience.primaryAudience || "Público principal não informado (preencher antes de rodar)",
    "4. Etapa do funil": funnelStage,
    "5. Formato selecionado": `${format.number}. ${format.name}`,
    "6. Justificativa estratégica": format.whyItWorks,
    "7. Conceito criativo": `${format.name} destacando ${benefit} sem exageros comerciais.`,
    "8. Headline": headline,
    "9. Texto complementar": artCopy,
    "10. Composição": format.visualStructure.join(" | "),
    "11. Enquadramento": ratio === "9:16" ? "Vertical imersivo com respiro no topo e base" : "Vertical/quadrado equilibrado com foco no centro e gancho no terço superior",
    "12. Cenário": format.id === "anuncio-feio-foto-caseira" ? "Ambiente cotidiano realista em luz natural" : "Ambiente limpo, coerente com o uso real do produto",
    "13. Iluminação": format.id === "anuncio-feio-foto-caseira" ? "Luz natural suave de janela" : "Iluminação direcional limpa com contraste legível",
    "14. Paleta de cores": palette,
    "15. Estilo visual": format.id === "anuncio-feio-foto-caseira" ? "Fotografia espontânea autêntica" : "Editorial comercial limpo e contemporâneo",
    "16. Elementos obrigatórios": ctx.offer.deliverables.length ? ctx.offer.deliverables.slice(0, 4).join(", ") : `Identidade real de ${ctx.name}`,
    "17. Dimensões": `${spec.width} × ${spec.height} px`,
    "18. Proporção": ratio,
    "19. Áreas seguras": spec.safeAreaNote,
    "20. Restrições": negativeRestrictions.join("; "),
    "21. Resultado esperado": `Peça pronta para ${spec.placement}, legível em 1 segundo e fiel ao produto real.`,
  };

  const fullVisualPrompt = [
    `[FORMATO #${String(format.number).padStart(2, "0")} — ${format.name.toUpperCase()} | ${ratio} (${spec.width}x${spec.height})]`,
    `PRODUTO REAL: ${ctx.name} (${ctx.productKind.replace("_", " ")}, entrega: ${ctx.deliveryFormat}, nicho: ${ctx.niche}).`,
    `PÚBLICO E FUNIL: ${ctx.audience.primaryAudience || "Público do nicho"} | Etapa: ${funnelStage} | Objetivo: ${goal}.`,
    `DIREÇÃO VISUAL BASE: ${format.basePrompt}`,
    `COMPOSIÇÃO E HIERARQUIA: ${format.visualStructure.join(". ")}. ${spec.safeAreaNote}`,
    `PALETA E LUZ: ${palette}.`,
    `FIDELIDADE DO PRODUTO: ${fidelityRule}`,
    `REGRA DE TEXTO NA IMAGEM: ${textRule}`,
    `COPY SEPARADA PARA SOBREPOSIÇÃO: Headline: "${headline}" | Apoio: "${artCopy}"`,
    `RESTRIÇÕES NEGATIVAS: ${negativeRestrictions.join(" | ")}.`,
  ].join("\n\n");

  const abVariations = [
    { label: "Variação A (Benefício direto)", headline, angle: "Foco no benefício principal comprovável" },
    {
      label: "Variação B (Dor do público)",
      headline: pain ? pain.slice(0, 75) : `Resolva o travamento com ${ctx.name}`,
      angle: "Foco na dor cotidiana descrita pelo público",
    },
    {
      label: "Variação C (Objeção / clareza)",
      headline: ctx.audience.objections[0] ? `Dúvida: ${ctx.audience.objections[0].slice(0, 65)}` : `Veja por dentro: ${ctx.name}`,
      angle: "Quebra de objeção antes do clique",
    },
  ];

  const qualityChecklist = [
    "Gancho principal posicionado no terço superior com leitura imediata.",
    "Produto representado com fidelidade (sem inventar software, bônus ou embalagem).",
    "Nenhuma prova social, nota, desconto ou urgência inventada.",
    `Proporção ${ratio} e áreas seguras respeitadas.`,
    textInImageMode === "sem_texto_para_editor"
      ? "Imagem gerada sem texto para aplicar tipografia nítida no Editor."
      : "Texto revisado para garantir 100% de legibilidade sem distorções.",
  ];

  const gatekeeperIssues = adGatekeeper(`${headline}\n${artCopy}`);

  return {
    concept: fields21["7. Conceito criativo"]!,
    format,
    strategicJustification: format.whyItWorks,
    headline,
    artCopy,
    fullVisualPrompt,
    negativeRestrictions,
    recommendedRatio: ratio,
    compositionInstructions,
    abVariations,
    qualityChecklist,
    textInImageMode,
    gatekeeperIssues,
    fields21,
    originSeal: ctx.missingFields.length > 5 ? "HIPÓTESE" : "ESTIMADO",
  };
}

function computeOfferMargin(ctx: ProductContext): { marginCents: number | null; marginPct: number | null; excluded: string[] } {
  const res = calculateMargin({
    ...EMPTY_INPUTS,
    mode: ctx.productKind === "afiliado" ? "affiliate" : "own",
    currency: ctx.currency,
    priceCents: ctx.offer.priceCents,
    productCostCents: ctx.offer.costCents,
    commissionPct: ctx.offer.commissionPct,
    shippingCents: ctx.offer.shippingCents,
    paymentFeePct: ctx.offer.paymentFeePct,
    taxPct: ctx.offer.taxPct,
    refundRatePct: ctx.offer.refundRatePct,
    evidence: ctx.seal === "OBSERVADO" ? "observada" : ctx.offer.priceCents ? "estimada" : "nenhuma",
  });
  const marginCents = res.contributionBeforeAdsCents;
  const marginPct =
    marginCents !== null && ctx.offer.priceCents && ctx.offer.priceCents > 0
      ? Math.round((marginCents / ctx.offer.priceCents) * 1000) / 10
      : null;
  const excluded = [...new Set([...res.missingRequired, ...res.metrics.flatMap((m) => m.excluded)])];
  return { marginCents, marginPct, excluded };
}

export function analyzeOfferEngineering(ctx: ProductContext): OfferEngineeringResult {
  const warnings: string[] = [];
  const price = ctx.offer.priceCents;

  const margin = computeOfferMargin(ctx);

  if (price === null) warnings.push("Preço de venda ausente: nenhum preço ou desconto foi sugerido automaticamente.");
  if (ctx.offer.deliverables.length === 0) warnings.push("Entregáveis ausentes: cadastre os itens reais antes de dividir planos.");
  if (margin.marginCents !== null && margin.marginCents <= 0) {
    warnings.push("Margem estimada zerada ou negativa com os custos atuais — revise custos/preço antes de anunciar.");
  }

  let recommendedModel: OfferEngineeringResult["recommendedModel"] = "plano_unico";
  let commercialRationale = "Um plano único e direto reduz fricção quando o produto possui entrega enxuta ou ainda está em validação.";

  if (ctx.productKind === "assinatura" || ctx.productKind === "software") {
    recommendedModel = "assinatura";
    commercialRationale = "Software/assinatura pede clareza de plano, limites e recorrência explícita (sem cobrança oculta).";
  } else if (ctx.productKind === "mentoria" || ctx.productKind === "servico" || (price !== null && price >= 49700)) {
    recommendedModel = "consultivo";
    commercialRationale = "Ticket médio/alto ou serviço exige explicação aprofundada, escopo claro e, quando aplicável, aplicação/diagnóstico.";
  } else if (
    price !== null &&
    price <= 9700 &&
    (ctx.offer.deliverables.length >= 2 || ctx.offer.realBonuses.length >= 1)
  ) {
    recommendedModel = "dois_planos";
    commercialRationale =
      "Oferta low ticket com múltiplos entregáveis/bônus reais pode testar 2 planos (Simples vs. Completo) para elevar o ticket médio com transparência.";
  }

  const suggestedPlans: OfferPlanItem[] =
    ctx.offer.plans.length > 0
      ? ctx.offer.plans
      : recommendedModel === "dois_planos"
        ? [
            {
              id: "plano-simples",
              name: "Plano Simples (essencial)",
              tier: "simples",
              priceCents: null,
              deliverables: ctx.offer.deliverables.slice(0, Math.max(1, Math.ceil(ctx.offer.deliverables.length / 2))),
              bonuses: [],
              checkoutUrl: null,
              highlighted: false,
            },
            {
              id: "plano-completo",
              name: "Plano Completo",
              tier: "completo",
              priceCents: price,
              deliverables: ctx.offer.deliverables,
              bonuses: ctx.offer.realBonuses,
              checkoutUrl: ctx.offer.checkoutUrl,
              highlighted: true,
            },
          ]
        : [
            {
              id: "plano-unico",
              name: ctx.name,
              tier: recommendedModel === "assinatura" ? "recorrente" : "unico",
              priceCents: price,
              deliverables: ctx.offer.deliverables,
              bonuses: ctx.offer.realBonuses,
              checkoutUrl: ctx.offer.checkoutUrl,
              highlighted: true,
            },
          ];

  return {
    recommendedModel,
    commercialRationale,
    suggestedPlans,
    marginSummary: {
      seal: price !== null ? "ESTIMADO" : "SEM DADOS",
      marginCents: margin.marginCents,
      marginPct: margin.marginPct,
      excludedComponents: margin.excluded,
      sourceNote: "Calculado por src/services/ninja-viability.ts sobre os custos declarados; componentes ausentes ficam listados como excluídos.",
    },
    warnings,
  };
}

export function evaluateOfferAndCreativeReadiness(
  ctx: ProductContext,
  opts: { selectedFormat?: CreativeFormat | null; hasPageBlueprint?: boolean; hasCheckoutConnected?: boolean } = {},
): ReadinessEvaluation {
  const realEvidences = ctx.evidences.filter((e) => e.authorized);
  const margin = computeOfferMargin(ctx);

  const coreMissing =
    ctx.name === "Produto sem nome" ||
    (!ctx.audience.primaryAudience && !ctx.offer.mainBenefit && ctx.offer.deliverables.length === 0);

  const dim = (
    id: string,
    label: string,
    status: EvaluationDimension["status"],
    justification: string,
    evidences: string[],
    gaps: string[],
    nextAction: string,
  ): EvaluationDimension => ({ id, label, status, justification, evidences, gaps, nextAction });

  const dimensions: EvaluationDimension[] = [
    dim(
      "clareza_oferta",
      "1. Clareza da oferta",
      ctx.offer.solutionPresented && ctx.offer.deliverables.length > 0 ? "forte" : ctx.offer.solutionPresented ? "parcial" : "lacuna",
      ctx.offer.solutionPresented ? "A proposta apresenta o que é o produto." : "Falta descrever claramente o que o comprador recebe.",
      ctx.offer.deliverables.length ? [`${ctx.offer.deliverables.length} entregável(is) listado(s)`] : [],
      ctx.offer.deliverables.length ? [] : ["Entregáveis reais não cadastrados"],
      "Detalhar o que é o produto e cada entregável real.",
    ),
    dim(
      "aderencia_publico",
      "2. Aderência produto-público",
      ctx.audience.primaryAudience && ctx.audience.pains.length > 0 ? "forte" : ctx.audience.primaryAudience ? "parcial" : "lacuna",
      ctx.audience.primaryAudience ? `Público principal definido: ${ctx.audience.primaryAudience}.` : "Público principal ainda não definido.",
      ctx.audience.pains.length ? [`${ctx.audience.pains.length} dor(es) registrada(s)`] : [],
      !ctx.audience.primaryAudience ? ["Público principal ausente"] : ctx.audience.pains.length ? [] : ["Dores do público ausentes"],
      "Registrar público principal e dores na linguagem do cliente.",
    ),
    dim(
      "clareza_promessa",
      "3. Clareza da promessa",
      ctx.offer.mainBenefit ? "forte" : "lacuna",
      ctx.offer.mainBenefit ? "Benefício principal preenchido." : "Sem benefício principal definido.",
      ctx.offer.mainBenefit ? [ctx.offer.mainBenefit] : [],
      ctx.offer.mainBenefit ? [] : ["Benefício principal ausente"],
      "Escrever uma promessa específica de resultado + facilidade, sem exageros.",
    ),
    dim(
      "qualidade_evidencias",
      "4. Qualidade das evidências",
      realEvidences.length >= 2 ? "forte" : realEvidences.length === 1 ? "parcial" : "lacuna",
      realEvidences.length ? `${realEvidences.length} evidência(s) autorizada(s) disponível(is).` : "Nenhuma prova real autorizada cadastrada ainda.",
      realEvidences.map((e) => `${e.kind} (${e.source})`),
      realEvidences.length ? [] : ["Sem depoimentos/prints reais autorizados"],
      "Anexar demonstrações reais do produto ou depoimentos autorizados; não inventar provas.",
    ),
    dim(
      "tangibilidade",
      "5. Tangibilidade dos entregáveis",
      ctx.offer.deliverables.length >= 2 ? "forte" : ctx.offer.deliverables.length === 1 ? "parcial" : "lacuna",
      ctx.offer.deliverables.length ? `${ctx.offer.deliverables.length} item(ns) concreto(s) descrito(s).` : "Entregáveis não tangibilizados.",
      ctx.offer.deliverables.slice(0, 3),
      ctx.offer.deliverables.length ? [] : ["Faltam entregáveis concretos"],
      "Listar itens, formato de entrega e amostras reais.",
    ),
    dim(
      "adequacao_formato",
      "6. Adequação do formato criativo",
      opts.selectedFormat ? "forte" : "inconclusivo",
      opts.selectedFormat ? `Formato selecionado: ${opts.selectedFormat.name}.` : "Nenhum formato criativo selecionado ainda.",
      opts.selectedFormat ? [opts.selectedFormat.name] : [],
      opts.selectedFormat ? [] : ["Escolher formato na Biblioteca dos 20 Formatos"],
      "Selecionar 3 formatos compatíveis para teste comparativo.",
    ),
    dim(
      "adequacao_funil",
      "7. Adequação ao funil",
      opts.selectedFormat ? "forte" : "inconclusivo",
      opts.selectedFormat ? `Cobre etapas: ${opts.selectedFormat.funnelStages.join(", ")}.` : "Etapa do funil ainda não vinculada a um formato.",
      opts.selectedFormat ? opts.selectedFormat.funnelStages : [],
      opts.selectedFormat ? [] : ["Definir etapa de funil (Topo, Meio ou Fundo)"],
      "Alinhar criativo e página à etapa atual do público.",
    ),
    dim(
      "tratamento_objecoes",
      "8. Tratamento das objeções",
      ctx.audience.objections.length >= 2 ? "forte" : ctx.audience.objections.length === 1 ? "parcial" : "lacuna",
      ctx.audience.objections.length ? `${ctx.audience.objections.length} objeção(ões) mapeada(s).` : "Nenhuma objeção cadastrada.",
      ctx.audience.objections.slice(0, 3),
      ctx.audience.objections.length ? [] : ["Objeções do público não cadastradas"],
      "Mapear as principais dúvidas para FAQ e criativos de meio de funil.",
    ),
    dim(
      "qualidade_pagina",
      "9. Qualidade da página",
      opts.hasPageBlueprint ? "forte" : "parcial",
      opts.hasPageBlueprint ? "Arquitetura de página selecionada conforme modelo de negócio." : "Estrutura de página ainda não gerada.",
      opts.hasPageBlueprint ? ["Blueprint de página pronto"] : [],
      opts.hasPageBlueprint ? [] : ["Gerar estrutura na aba Geradora de Páginas"],
      "Revisar seções e gerar rascunho interno ou prompt exportável.",
    ),
    dim(
      "friccao_checkout",
      "10. Fricção do checkout",
      opts.hasCheckoutConnected || Boolean(ctx.offer.checkoutUrl) ? "forte" : "lacuna",
      ctx.offer.checkoutUrl ? "Link de checkout informado." : "Checkout ainda não conectado.",
      ctx.offer.checkoutUrl ? ["Checkout configurado"] : [],
      ctx.offer.checkoutUrl ? [] : ["Falta link HTTPS do checkout"],
      "Conectar link HTTPS de checkout válido (com PIX quando suportado pelo provedor).",
    ),
    dim(
      "conformidade",
      "11. Conformidade",
      ctx.offer.regulatedSegment === "nenhum" ? "forte" : "parcial",
      ctx.offer.regulatedSegment === "nenhum"
        ? "Sem sinal de segmento regulado crítico; manter regra zero provas inventadas."
        : `Segmento regulado (${ctx.offer.regulatedSegment}): exige revisão reforçada de políticas.`,
      [],
      ctx.offer.regulatedSegment === "nenhum" ? [] : ["Revisão adicional de políticas obrigatória"],
      "Validar copy no porteiro comercial antes de publicar.",
    ),
    dim(
      "viabilidade_economica",
      "12. Viabilidade econômica",
      ctx.offer.priceCents === null
        ? "inconclusivo"
        : margin.marginCents !== null && margin.marginCents > 0
          ? "forte"
          : "lacuna",
      ctx.offer.priceCents === null
        ? "Preço ausente — margem não pode ser calculada."
        : `Margem estimada: ${margin.marginCents !== null ? formatMoney(margin.marginCents, ctx.currency) : "não calculada"}.`,
      ctx.offer.priceCents !== null ? [`Preço: ${formatMoney(ctx.offer.priceCents, ctx.currency)}`] : [],
      margin.excluded.length ? [`Custos não informados: ${margin.excluded.join(", ")}`] : [],
      "Preencher preço e custos reais na Viabilidade antes de definir verba.",
    ),
  ];

  return {
    inconclusive: coreMissing,
    headline: coreMissing
      ? "AVALIAÇÃO INCONCLUSIVA — DADOS INSUFICIENTES."
      : "Avaliação estrutural explicável (não representa probabilidade de venda)",
    dimensions,
    summaryNote:
      "Esta leitura mede prontidão estrutural e lacunas documentadas. Nunca interpreta pontuação como previsão garantida de vendas.",
  };
}

/** Classifica um anúncio observado da Biblioteca de Anúncios em um dos 20 formatos (leitura estrutural, sem copiar texto de terceiros). */
export function classifyAdIntoCreativeFormat(input: {
  observedText?: string;
  formatHint?: string;
  triggers?: string[];
}): { formatId: string; formatName: string; confidenceNote: string } {
  const text = `${input.observedText ?? ""} ${input.formatHint ?? ""} ${(input.triggers ?? []).join(" ")}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  const pick = (id: string, reason: string) => {
    const f = CREATIVE_FORMATS_20.find((x) => x.id === id) ?? CREATIVE_FORMATS_20[14]!;
    return { formatId: f.id, formatName: `${f.number}. ${f.name}`, confidenceNote: reason };
  };

  if (/(desconto|off|por apenas|oferta|promocao|cupom|r\$\s?\d+)/.test(text)) {
    return pick("banner-de-oferta", "Sinais estruturais de oferta comercial/preço em destaque.");
  }
  if (/(recebe|kit|bonus|incluso|unboxing|pacote|modelos)/.test(text)) {
    return pick("o-que-voce-recebe-unboxing", "Ênfase em lista de entregáveis ou pacote completo.");
  }
  if (/(depoimento|avaliacao|estrela|cliente disse|prova social)/.test(text)) {
    return pick("depoimento-em-destaque", "Estrutura centrada em relato de cliente.");
  }
  if (/(especialista|medico|professor|autoridade|fundador|erro numero 1)/.test(text)) {
    return pick("endosso-de-autoridade", "Posicionamento baseado em especialista/autoridade.");
  }
  if (/(antes|depois|transformacao|comparacao)/.test(text)) {
    return pick("antes-e-depois", "Estrutura de contraste entre estado inicial e final.");
  }
  if (/(vs\.?|versus|diferente de|jeito comum|enquanto outros)/.test(text)) {
    return pick("nos-vs-eles", "Estrutura comparativa em duas colunas/abordagens.");
  }
  if (/\b[3-9]\s*(motivos|sinais|passos|erros|dicas|razoes)\b/.test(text)) {
    return pick("listicle-lista-numerada", "Headline numerada típica de listicle.");
  }
  if (/(whatsapp|conversa|mensagem|direct|amiga)/.test(text)) {
    return pick("print-de-conversa", "Formato em diálogo/conversa.");
  }
  if (/(post-?it|lembrete|bloco de notas)/.test(text)) {
    return pick("post-it", "Referência visual de nota/lembrete cotidiano.");
  }
  if (/(meme|humor|expectativa|realidade)/.test(text)) {
    return pick("meme", "Abordagem contextual de humor.");
  }
  return pick("uma-ideia-so-tipografia", "Classificação estrutural padrão para criativo focado em uma ideia central.");
}

export function summarizeCreativePerformance(records: PerformanceRecord[]): PerformanceInsightSummary {
  if (!records.length) {
    return {
      seal: "SEM DADOS",
      totalRecords: 0,
      byCurrency: [],
      topObservedCreatives: [],
      fatigueSignals: [],
      warnings: ["Nenhum registro de desempenho observado disponível. Conecte contas ou registre resultados reais."],
    };
  }

  const warnings: string[] = [];
  const accountIds = new Set(records.map((r) => r.accountId));
  if (accountIds.size > 1) {
    warnings.push(`Há dados de ${accountIds.size} contas diferentes: mantenha a leitura separada por conta antes de decidir.`);
  }

  const map = new Map<string, PerformanceInsightSummary["byCurrency"][number]>();
  for (const r of records) {
    const cur = r.currency || "BRL";
    const row = map.get(cur) ?? {
      currency: cur,
      impressions: 0,
      clicks: 0,
      conversions: 0,
      spendCents: 0,
      revenueCents: 0,
      ctrPct: null,
      cpcCents: null,
      cpaCents: null,
      roas: null,
    };
    row.impressions += r.impressions;
    row.clicks += r.clicks;
    row.conversions += r.conversions;
    row.spendCents += r.spendCents;
    row.revenueCents += r.revenueCents;
    map.set(cur, row);
  }

  const byCurrency = [...map.values()].map((row) => ({
    ...row,
    ctrPct: row.impressions > 0 ? Math.round((row.clicks / row.impressions) * 10000) / 100 : null,
    cpcCents: row.clicks > 0 ? Math.round(row.spendCents / row.clicks) : null,
    cpaCents: row.conversions > 0 ? Math.round(row.spendCents / row.conversions) : null,
    roas: row.spendCents > 0 ? Math.round((row.revenueCents / row.spendCents) * 100) / 100 : null,
  }));

  const fatigueSignals: string[] = [];
  const topObservedCreatives = records
    .map((r) => {
      const ctrPct = r.impressions > 0 ? Math.round((r.clicks / r.impressions) * 10000) / 100 : null;
      if (r.impressions >= 3000 && ctrPct !== null && ctrPct < 0.7) {
        fatigueSignals.push(`${r.creativeName} (${r.platform}): CTR observado de ${ctrPct}% com ${r.impressions} impressões — investigar fadiga criativa.`);
      }
      return {
        creativeName: r.creativeName,
        formatId: r.formatId,
        ctrPct,
        conversions: r.conversions,
        note: `${r.seal} · ${r.platform} · ${r.windowLabel}`,
      };
    })
    .sort((a, b) => b.conversions - a.conversions || (b.ctrPct ?? 0) - (a.ctrPct ?? 0))
    .slice(0, 5);

  warnings.push("Correlação observada não prova causalidade isolada; valide com testes controlados.");

  return {
    seal: records.every((r) => r.seal === "OBSERVADO") ? "OBSERVADO" : "ESTIMADO",
    totalRecords: records.length,
    byCurrency,
    topObservedCreatives,
    fatigueSignals,
    warnings,
  };
}

export function formatMoney(cents: number, currency = "BRL"): string {
  try {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(cents / 100);
  } catch {
    return `${currency} ${(cents / 100).toFixed(2)}`;
  }
}