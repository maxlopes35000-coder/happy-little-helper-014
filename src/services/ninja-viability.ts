/**
 * NINJA viability engine (pure): margin calculator (§12.2), ROI Gate (§21) and product
 * validation checklist (§9). Every number is a hypothesis typed by the user (ESTIMADO) or a
 * test result registered manually; nothing here is fetched, guessed or defaulted.
 * Missing inputs are reported as excluded components — never silently treated as zero.
 */

export type ViabilityMode = "own" | "affiliate";
export type EvidenceQuality = "nenhuma" | "estimada" | "observada";
export type TestStatus = "nao_iniciado" | "em_andamento" | "encerrado";

/** Money in cents, percentages as 0–100. `null` = not provided. */
export type ViabilityInputs = {
  mode: ViabilityMode;
  currency: string;
  priceCents: number | null;
  /** own: product/supplier cost per order. */
  productCostCents: number | null;
  /** own: commission paid to affiliates (%). affiliate: commission you earn (%). */
  commissionPct: number | null;
  shippingCents: number | null;
  paymentFeePct: number | null;
  paymentFeeFixedCents: number | null;
  taxPct: number | null;
  refundRatePct: number | null;
  otherCostsCents: number | null;
  /** Acquisition cost per order hypothesis (CPA). */
  cpaCents: number | null;
  conversionRatePct: number | null;
  testBudgetCents: number | null;
  evidence: EvidenceQuality;
};

export type TestResults = {
  status: TestStatus;
  spendCents: number | null;
  revenueCents: number | null;
  orders: number | null;
};

export const EMPTY_INPUTS: ViabilityInputs = {
  mode: "own", currency: "BRL", priceCents: null, productCostCents: null, commissionPct: null, shippingCents: null,
  paymentFeePct: null, paymentFeeFixedCents: null, taxPct: null, refundRatePct: null, otherCostsCents: null,
  cpaCents: null, conversionRatePct: null, testBudgetCents: null, evidence: "nenhuma",
};

export const EMPTY_TEST: TestResults = { status: "nao_iniciado", spendCents: null, revenueCents: null, orders: null };

/** Minimum sample before a finished test can be called positive or negative (§21.3: no decisions on small samples). */
export const MIN_TEST_ORDERS = 10;
/** A test with zero or few sales is only conclusive after spending this many break-even CPAs. */
export const MIN_SPEND_IN_BREAK_EVEN_CPAS = 3;

export type Metric = {
  key: string;
  label: string;
  value: number | null;
  unit: "money" | "pct" | "ratio" | "count";
  formula: string;
  included: string[];
  excluded: string[];
};

export type MarginResult = {
  ready: boolean;
  missingRequired: string[];
  revenuePerOrderCents: number | null;
  deductionsCents: number | null;
  variableCostsCents: number | null;
  contributionBeforeAdsCents: number | null;
  breakEvenCpaCents: number | null;
  contributionAfterAdsCents: number | null;
  metrics: Metric[];
};

const LABELS = {
  price: "Preço de venda",
  productCost: "Custo do produto",
  commission: "Comissão",
  shipping: "Frete",
  paymentFee: "Taxa de pagamento (%)",
  paymentFeeFixed: "Taxa fixa por pedido",
  tax: "Impostos estimados",
  refunds: "Reembolsos estimados",
  other: "Outros custos",
  cpa: "Custo de aquisição (CPA)",
  conversion: "Taxa de conversão",
  budget: "Orçamento de teste",
} as const;

const valid = (n: number | null | undefined): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;
const pctOf = (cents: number, pct: number) => Math.round((cents * pct) / 100);

function part(value: number | null, label: string, compute: (v: number) => number, inc: string[], exc: string[]) {
  if (!valid(value)) { exc.push(label); return 0; }
  inc.push(label);
  return compute(value);
}

export function calculateMargin(input: ViabilityInputs): MarginResult {
  const missingRequired: string[] = [];
  if (!valid(input.priceCents) || input.priceCents === 0) missingRequired.push(LABELS.price);
  if (input.mode === "affiliate" && (!valid(input.commissionPct) || input.commissionPct === 0)) missingRequired.push(LABELS.commission);
  if (input.mode === "own" && !valid(input.productCostCents)) missingRequired.push(LABELS.productCost);

  if (missingRequired.length) {
    return {
      ready: false, missingRequired, revenuePerOrderCents: null, deductionsCents: null, variableCostsCents: null,
      contributionBeforeAdsCents: null, breakEvenCpaCents: null, contributionAfterAdsCents: null, metrics: [],
    };
  }

  const price = input.priceCents!;
  const inc: string[] = [];
  const exc: string[] = [];
  let revenue: number;
  let deductions = 0;
  let variable = 0;

  if (input.mode === "affiliate") {
    // Affiliate showcase: you receive only the commission; the platform charges fees, ships and handles taxes on the sale.
    revenue = pctOf(price, input.commissionPct!);
    inc.push(`${LABELS.commission} recebida`);
    deductions += part(input.refundRatePct, LABELS.refunds, (v) => pctOf(revenue, v), inc, exc);
    deductions += part(input.taxPct, LABELS.tax, (v) => pctOf(revenue, v), inc, exc);
    variable += part(input.otherCostsCents, LABELS.other, (v) => v, inc, exc);
  } else {
    revenue = price;
    inc.push(LABELS.price);
    deductions += part(input.refundRatePct, LABELS.refunds, (v) => pctOf(price, v), inc, exc);
    deductions += part(input.taxPct, LABELS.tax, (v) => pctOf(price, v), inc, exc);
    deductions += part(input.paymentFeePct, LABELS.paymentFee, (v) => pctOf(price, v), inc, exc);
    deductions += part(input.paymentFeeFixedCents, LABELS.paymentFeeFixed, (v) => v, inc, exc);
    variable += part(input.productCostCents, LABELS.productCost, (v) => v, inc, exc);
    variable += part(input.commissionPct, `${LABELS.commission} paga a afiliados`, (v) => pctOf(price, v), inc, exc);
    variable += part(input.shippingCents, LABELS.shipping, (v) => v, inc, exc);
    variable += part(input.otherCostsCents, LABELS.other, (v) => v, inc, exc);
  }

  const contribution = revenue - deductions - variable;
  const breakEvenCpa = contribution > 0 ? contribution : null;
  const hasCpa = valid(input.cpaCents);
  const after = hasCpa ? contribution - input.cpaCents! : null;
  const revenueLabel = input.mode === "affiliate" ? "comissão recebida" : "preço";

  const metrics: Metric[] = [
    {
      key: "contribution", label: "Margem de contribuição por pedido (antes da publicidade)", value: contribution, unit: "money",
      formula: `${revenueLabel} − deduções (reembolsos, impostos, taxas) − custos variáveis`, included: [...inc], excluded: [...exc],
    },
    {
      key: "breakEvenCpa", label: "CPA de equilíbrio aproximado", value: breakEvenCpa, unit: "money",
      formula: "igual à margem de contribuição antes da publicidade; acima disso cada venda dá prejuízo",
      included: [...inc], excluded: contribution > 0 ? [...exc] : [...exc, "margem positiva (não demonstrada)"],
    },
    {
      key: "breakEvenRoas", label: "ROAS mínimo para empatar", value: breakEvenCpa ? Math.round((price / breakEvenCpa) * 100) / 100 : null, unit: "ratio",
      formula: "preço de venda ÷ CPA de equilíbrio", included: [LABELS.price, "CPA de equilíbrio"], excluded: breakEvenCpa ? [] : ["margem positiva (não demonstrada)"],
    },
    {
      key: "afterAds", label: "Resultado por pedido após aquisição", value: after, unit: "money",
      formula: "margem de contribuição − CPA informado", included: hasCpa ? [...inc, LABELS.cpa] : [...inc], excluded: hasCpa ? [...exc] : [...exc, LABELS.cpa],
    },
    {
      key: "afterAdsPct", label: "Margem após aquisição sobre o preço", value: after !== null ? Math.round((after / price) * 10000) / 100 : null, unit: "pct",
      formula: "resultado por pedido após aquisição ÷ preço × 100", included: hasCpa ? [LABELS.price, LABELS.cpa] : [LABELS.price], excluded: hasCpa ? [] : [LABELS.cpa],
    },
    {
      key: "ordersInBudget", label: "Pedidos que o orçamento de teste compra", value: hasCpa && input.cpaCents! > 0 && valid(input.testBudgetCents) ? Math.floor(input.testBudgetCents! / input.cpaCents!) : null, unit: "count",
      formula: "orçamento de teste ÷ CPA informado (arredondado para baixo)",
      included: [LABELS.budget, LABELS.cpa].filter((l) => (l === LABELS.budget ? valid(input.testBudgetCents) : hasCpa)),
      excluded: [LABELS.budget, LABELS.cpa].filter((l) => (l === LABELS.budget ? !valid(input.testBudgetCents) : !hasCpa)),
    },
  ];

  return {
    ready: true, missingRequired: [], revenuePerOrderCents: revenue, deductionsCents: deductions, variableCostsCents: variable,
    contributionBeforeAdsCents: contribution, breakEvenCpaCents: breakEvenCpa, contributionAfterAdsCents: after, metrics,
  };
}

/* ───────────────────────────── ROI Gate (§21) ───────────────────────────── */

export type GateDecision =
  | "dados_insuficientes"
  | "margem_nao_demonstrada"
  | "elegivel_teste_limitado"
  | "teste_em_andamento"
  | "resultado_inconclusivo"
  | "resultado_positivo"
  | "resultado_negativo"
  | "necessita_revisao";

export const GATE_LABEL: Record<GateDecision, string> = {
  dados_insuficientes: "Dados insuficientes",
  margem_nao_demonstrada: "Margem não demonstrada",
  elegivel_teste_limitado: "Elegível para teste limitado",
  teste_em_andamento: "Teste em andamento",
  resultado_inconclusivo: "Resultado inconclusivo",
  resultado_positivo: "Resultado positivo dentro das condições observadas",
  resultado_negativo: "Resultado negativo",
  necessita_revisao: "Necessita revisão",
};

export type GateResult = {
  decision: GateDecision;
  reasons: string[];
  nextStep: string;
  observedCpaCents: number | null;
  observedRoas: number | null;
  /** Revenue minus the costs included in the calculation for the registered test. */
  estimatedTestResultCents: number | null;
};

export function evaluateRoiGate(input: ViabilityInputs, test: TestResults = EMPTY_TEST): GateResult {
  const margin = calculateMargin(input);
  const spend = valid(test.spendCents) ? test.spendCents : null;
  const orders = valid(test.orders) ? Math.floor(test.orders) : null;
  const revenue = valid(test.revenueCents) ? test.revenueCents : null;
  const observedCpa = spend !== null && orders !== null && orders > 0 ? Math.round(spend / orders) : null;
  const observedRoas = spend !== null && spend > 0 && revenue !== null ? Math.round((revenue / spend) * 100) / 100 : null;
  const estimatedTestResult = margin.contributionBeforeAdsCents !== null && spend !== null && orders !== null
    ? margin.contributionBeforeAdsCents * orders - spend : null;
  const base = { observedCpaCents: observedCpa, observedRoas, estimatedTestResultCents: estimatedTestResult };

  if (!margin.ready) {
    return { ...base, decision: "dados_insuficientes", reasons: [`Faltam: ${margin.missingRequired.join(", ")}.`], nextStep: "Preencha os campos obrigatórios para calcular a margem." };
  }
  const contribution = margin.contributionBeforeAdsCents!;
  if (contribution <= 0) {
    return { ...base, decision: "margem_nao_demonstrada", reasons: ["Depois das deduções e custos variáveis, cada pedido não sobra margem para pagar a aquisição."], nextStep: "Revise preço, custos ou fornecedor antes de investir em anúncios." };
  }
  const breakEven = margin.breakEvenCpaCents!;
  const budget = valid(input.testBudgetCents) && input.testBudgetCents > 0 ? input.testBudgetCents : null;

  if (test.status === "em_andamento") {
    if (budget !== null && spend !== null && spend > budget) {
      return { ...base, decision: "necessita_revisao", reasons: ["O gasto registrado passou do orçamento de teste definido."], nextStep: "Pause o teste e revise o limite antes de continuar." };
    }
    return { ...base, decision: "teste_em_andamento", reasons: ["Teste registrado como em andamento."], nextStep: "Aguarde a amostra mínima antes de decidir; não aumente o orçamento com resultados de poucos dias." };
  }

  if (test.status === "encerrado") {
    if (spend === null || orders === null) {
      return { ...base, decision: "dados_insuficientes", reasons: ["Teste encerrado sem gasto e número de pedidos registrados."], nextStep: "Registre o gasto e os pedidos do teste." };
    }
    const enoughSpend = spend >= breakEven * MIN_SPEND_IN_BREAK_EVEN_CPAS;
    if (orders < MIN_TEST_ORDERS) {
      if (enoughSpend && (observedCpa === null || observedCpa > breakEven)) {
        return { ...base, decision: "resultado_negativo", reasons: [`Gasto de pelo menos ${MIN_SPEND_IN_BREAK_EVEN_CPAS}× o CPA de equilíbrio com custo por pedido acima do equilíbrio.`], nextStep: "Interrompa este teste e revise oferta, público ou criativo antes de um novo teste." };
      }
      return { ...base, decision: "resultado_inconclusivo", reasons: [`Amostra pequena: menos de ${MIN_TEST_ORDERS} pedidos.`], nextStep: "Não aumente a exposição; amplie a amostra dentro do mesmo limite ou encerre." };
    }
    if (observedCpa !== null && observedCpa <= breakEven) {
      return { ...base, decision: "resultado_positivo", reasons: ["Custo por pedido observado no teste ficou abaixo do CPA de equilíbrio."], nextStep: "Mantenha os limites; aumente aos poucos e acompanhe se o custo por pedido se sustenta." };
    }
    return { ...base, decision: "resultado_negativo", reasons: ["Custo por pedido observado no teste ficou acima do CPA de equilíbrio."], nextStep: "Não escale. Revise a oferta ou encerre." };
  }

  // Test not started.
  if (budget === null) {
    return { ...base, decision: "dados_insuficientes", reasons: ["Orçamento de teste não definido."], nextStep: "Defina um orçamento de teste que você pode perder sem comprometer o caixa." };
  }
  if (input.evidence === "nenhuma") {
    return { ...base, decision: "necessita_revisao", reasons: ["Não há evidência de demanda registrada para esta oportunidade."], nextStep: "Registre ao menos uma evidência de demanda antes de gastar." };
  }
  if (valid(input.cpaCents) && input.cpaCents >= breakEven) {
    return { ...base, decision: "margem_nao_demonstrada", reasons: ["O CPA estimado é igual ou maior que o CPA de equilíbrio."], nextStep: "Só teste se houver motivo concreto para um CPA menor; caso contrário revise preço e custos." };
  }
  if (budget < breakEven * MIN_SPEND_IN_BREAK_EVEN_CPAS) {
    return { ...base, decision: "necessita_revisao", reasons: [`Orçamento menor que ${MIN_SPEND_IN_BREAK_EVEN_CPAS}× o CPA de equilíbrio: o teste dificilmente terá resultado conclusivo.`], nextStep: "Aumente o orçamento de teste (se couber no caixa) ou escolha um canal gratuito para validar primeiro." };
  }
  return { ...base, decision: "elegivel_teste_limitado", reasons: ["Margem positiva sob as hipóteses informadas e orçamento de teste definido."], nextStep: "Faça um teste limitado ao orçamento definido, com regra de parada combinada antes de começar." };
}

/* ─────────────────────── Product validation checklist (§9) ─────────────────────── */

export type ChecklistAnswer = "sim" | "nao" | "nao_sei";
export type ChecklistItem = { id: string; text: string; critical: boolean };

export const VALIDATION_CHECKLIST: ChecklistItem[] = [
  { id: "fonte", text: "Existe uma fonte real para o produto?", critical: true },
  { id: "disponivel", text: "O produto está disponível?", critical: true },
  { id: "legitima", text: "A oferta é legítima?", critical: true },
  { id: "fornecedor", text: "O fornecedor ou programa de afiliados é identificável?", critical: true },
  { id: "comissao", text: "A comissão está documentada?", critical: false },
  { id: "preco", text: "O preço está atualizado?", critical: false },
  { id: "custos", text: "Os custos estão estimados com metodologia clara?", critical: false },
  { id: "margem", text: "A margem é positiva sob as hipóteses usadas?", critical: true },
  { id: "restricoes", text: "Restrições legais e de plataforma foram verificadas e não impedem a venda?", critical: true },
  { id: "logistica", text: "A logística é viável?", critical: false },
  { id: "devolucao", text: "Existe política de devolução?", critical: false },
  { id: "publico", text: "O público está definido?", critical: false },
  { id: "aquisicao", text: "Existe uma hipótese de aquisição?", critical: false },
  { id: "demanda", text: "Há evidência de demanda?", critical: false },
  { id: "concorrencia", text: "A concorrência foi analisada?", critical: false },
  { id: "diferenciacao", text: "Existe uma diferenciação possível?", critical: false },
  { id: "rastreamento", text: "O rastreamento pode ser configurado?", critical: false },
  { id: "orcamento", text: "O orçamento de teste é compatível com os seus recursos?", critical: false },
  { id: "fraude", text: "O risco de fraude ou reembolso foi considerado?", critical: false },
  { id: "parada", text: "Existe um plano para interromper o teste se as condições não forem cumpridas?", critical: true },
];

export type ValidationStatus =
  | "nao_avaliado"
  | "dados_insuficientes"
  | "em_investigacao"
  | "elegivel_teste_controlado"
  | "em_teste"
  | "validado_criterio"
  | "reprovado"
  | "suspenso";

export const VALIDATION_LABEL: Record<ValidationStatus, string> = {
  nao_avaliado: "Não avaliado",
  dados_insuficientes: "Dados insuficientes",
  em_investigacao: "Em investigação",
  elegivel_teste_controlado: "Elegível para teste controlado",
  em_teste: "Em teste",
  validado_criterio: "Validado para o critério definido",
  reprovado: "Reprovado",
  suspenso: "Suspenso",
};

export type ManualStage = "em_teste" | "validado_criterio" | "suspenso";
export type ChecklistAnswers = Partial<Record<string, ChecklistAnswer>>;

export type ValidationResult = {
  status: ValidationStatus;
  answered: number;
  total: number;
  blockers: string[];
  pending: string[];
  /** Why a manual stage was not accepted. */
  stageRejected: string | null;
};

/** Keeps only known item ids and known answers (data loaded from the database is untrusted). */
export function sanitizeAnswers(raw: unknown): ChecklistAnswers {
  const out: ChecklistAnswers = {};
  if (!raw || typeof raw !== "object") return out;
  for (const item of VALIDATION_CHECKLIST) {
    const v = (raw as Record<string, unknown>)[item.id];
    if (v === "sim" || v === "nao" || v === "nao_sei") out[item.id] = v;
  }
  return out;
}

export function evaluateChecklist(
  answers: ChecklistAnswers,
  manual: { stage: ManualStage | null; criterion?: string | null; period?: string | null } = { stage: null },
): ValidationResult {
  const clean = sanitizeAnswers(answers);
  const total = VALIDATION_CHECKLIST.length;
  const answered = VALIDATION_CHECKLIST.filter((i) => clean[i.id]).length;
  const blockers = VALIDATION_CHECKLIST.filter((i) => i.critical && clean[i.id] === "nao").map((i) => i.text);
  const pending = VALIDATION_CHECKLIST.filter((i) => clean[i.id] !== "sim").map((i) => i.text);
  const criticalUnknown = VALIDATION_CHECKLIST.some((i) => i.critical && clean[i.id] !== "sim" && clean[i.id] !== "nao");

  let computed: ValidationStatus;
  if (answered === 0) computed = "nao_avaliado";
  else if (blockers.length) computed = "reprovado";
  else if (criticalUnknown) computed = "dados_insuficientes";
  else if (pending.length) computed = "em_investigacao";
  else computed = "elegivel_teste_controlado";

  const result = { answered, total, blockers, pending, stageRejected: null as string | null };
  if (!manual.stage) return { ...result, status: computed };
  if (manual.stage === "suspenso") return { ...result, status: "suspenso" };
  if (computed !== "elegivel_teste_controlado") {
    return { ...result, status: computed, stageRejected: "Só é possível marcar Em teste ou Validado quando todos os itens do checklist estiverem confirmados." };
  }
  if (manual.stage === "validado_criterio") {
    if (!manual.criterion?.trim() || !manual.period?.trim()) {
      return { ...result, status: computed, stageRejected: "Para marcar como validado, informe o critério usado e o período observado." };
    }
    return { ...result, status: "validado_criterio" };
  }
  return { ...result, status: "em_teste" };
}
