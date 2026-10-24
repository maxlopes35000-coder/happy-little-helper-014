import { describe, expect, it } from "vitest";
import {
  EMPTY_INPUTS,
  VALIDATION_CHECKLIST,
  calculateMargin,
  evaluateChecklist,
  evaluateRoiGate,
  type ChecklistAnswers,
  type ViabilityInputs,
} from "./ninja-viability";

const own: ViabilityInputs = {
  ...EMPTY_INPUTS,
  mode: "own",
  priceCents: 10_000,
  productCostCents: 3_000,
  commissionPct: 10,
  shippingCents: 1_500,
  paymentFeePct: 5,
  paymentFeeFixedCents: 100,
  taxPct: 6,
  refundRatePct: 4,
  cpaCents: 2_000,
  testBudgetCents: 20_000,
  evidence: "estimada",
};

const metric = (r: ReturnType<typeof calculateMargin>, key: string) => r.metrics.find((m) => m.key === key)!;

describe("calculadora de margem", () => {
  it("produto próprio: preço − deduções − custos variáveis", () => {
    const r = calculateMargin(own);
    expect(r.deductionsCents).toBe(1_600); // reembolso 400 + imposto 600 + taxa 500 + fixa 100
    expect(r.variableCostsCents).toBe(5_500); // custo 3000 + comissão 1000 + frete 1500
    expect(r.contributionBeforeAdsCents).toBe(2_900);
    expect(r.breakEvenCpaCents).toBe(2_900);
    expect(metric(r, "breakEvenRoas").value).toBe(3.45);
    expect(r.contributionAfterAdsCents).toBe(900);
    expect(metric(r, "afterAdsPct").value).toBe(9);
    expect(metric(r, "ordersInBudget").value).toBe(10);
  });

  it("campo vazio não vira zero escondido: aparece como componente excluído", () => {
    const r = calculateMargin(own);
    expect(metric(r, "contribution").excluded).toContain("Outros custos");
    expect(metric(r, "contribution").included).not.toContain("Outros custos");
  });

  it("afiliado: a receita é só a comissão recebida", () => {
    const r = calculateMargin({ ...EMPTY_INPUTS, mode: "affiliate", priceCents: 19_700, commissionPct: 50, refundRatePct: 10 });
    expect(r.revenuePerOrderCents).toBe(9_850);
    expect(r.contributionBeforeAdsCents).toBe(8_865);
  });

  it("sem preço ou sem custo do produto não calcula", () => {
    expect(calculateMargin({ ...own, priceCents: null }).ready).toBe(false);
    expect(calculateMargin({ ...own, productCostCents: null }).missingRequired).toContain("Custo do produto");
  });
});

describe("portão de viabilidade (ROI Gate)", () => {
  it("margem positiva, evidência e orçamento ≥ 3× CPA de equilíbrio → elegível para teste limitado", () => {
    expect(evaluateRoiGate(own).decision).toBe("elegivel_teste_limitado");
  });
  it("sem preço → dados insuficientes", () => {
    expect(evaluateRoiGate({ ...own, priceCents: null }).decision).toBe("dados_insuficientes");
  });
  it("custos maiores que a receita → margem não demonstrada", () => {
    expect(evaluateRoiGate({ ...own, productCostCents: 9_000 }).decision).toBe("margem_nao_demonstrada");
  });
  it("CPA estimado igual ou acima do equilíbrio → margem não demonstrada", () => {
    expect(evaluateRoiGate({ ...own, cpaCents: 2_900 }).decision).toBe("margem_nao_demonstrada");
  });
  it("sem orçamento de teste → dados insuficientes", () => {
    expect(evaluateRoiGate({ ...own, testBudgetCents: null }).decision).toBe("dados_insuficientes");
  });
  it("sem evidência de demanda → necessita revisão", () => {
    expect(evaluateRoiGate({ ...own, evidence: "nenhuma" }).decision).toBe("necessita_revisao");
  });
  it("orçamento abaixo de 3× o CPA de equilíbrio (8.700) → necessita revisão", () => {
    expect(evaluateRoiGate({ ...own, testBudgetCents: 8_699 }).decision).toBe("necessita_revisao");
  });
  it("teste em andamento que passou do orçamento → necessita revisão", () => {
    expect(evaluateRoiGate(own, { status: "em_andamento", spendCents: 20_001, revenueCents: null, orders: 3 }).decision).toBe("necessita_revisao");
    expect(evaluateRoiGate(own, { status: "em_andamento", spendCents: 5_000, revenueCents: null, orders: 3 }).decision).toBe("teste_em_andamento");
  });
  it("teste encerrado com 10+ pedidos e CPA observado abaixo do equilíbrio → positivo", () => {
    const r = evaluateRoiGate(own, { status: "encerrado", spendCents: 24_000, revenueCents: 120_000, orders: 12 });
    expect(r.decision).toBe("resultado_positivo");
    expect(r.observedCpaCents).toBe(2_000);
    expect(r.observedRoas).toBe(5);
    expect(r.estimatedTestResultCents).toBe(2_900 * 12 - 24_000);
  });
  it("menos de 10 pedidos com gasto pequeno → inconclusivo (não decide com amostra pequena)", () => {
    expect(evaluateRoiGate(own, { status: "encerrado", spendCents: 6_000, revenueCents: 50_000, orders: 5 }).decision).toBe("resultado_inconclusivo");
  });
  it("gasto ≥ 3× equilíbrio e CPA acima do equilíbrio → negativo", () => {
    expect(evaluateRoiGate(own, { status: "encerrado", spendCents: 9_000, revenueCents: 20_000, orders: 2 }).decision).toBe("resultado_negativo");
    expect(evaluateRoiGate(own, { status: "encerrado", spendCents: 40_000, revenueCents: 120_000, orders: 12 }).decision).toBe("resultado_negativo");
  });
});

const allYes = (): ChecklistAnswers => Object.fromEntries(VALIDATION_CHECKLIST.map((i) => [i.id, "sim"]));

describe("checklist de validação de produto", () => {
  it("tem os 20 itens do blueprint", () => {
    expect(VALIDATION_CHECKLIST).toHaveLength(20);
  });
  it("sem respostas → não avaliado", () => {
    expect(evaluateChecklist({}).status).toBe("nao_avaliado");
  });
  it("item crítico com Não → reprovado", () => {
    expect(evaluateChecklist({ ...allYes(), legitima: "nao" }).status).toBe("reprovado");
  });
  it("item crítico com Não sei → dados insuficientes", () => {
    expect(evaluateChecklist({ ...allYes(), margem: "nao_sei" }).status).toBe("dados_insuficientes");
  });
  it("item não crítico pendente → em investigação", () => {
    expect(evaluateChecklist({ ...allYes(), comissao: "nao" }).status).toBe("em_investigacao");
  });
  it("todos confirmados → elegível para teste controlado", () => {
    expect(evaluateChecklist(allYes()).status).toBe("elegivel_teste_controlado");
  });
  it("validado exige critério e período", () => {
    const sem = evaluateChecklist(allYes(), { stage: "validado_criterio", criterion: "", period: "" });
    expect(sem.status).toBe("elegivel_teste_controlado");
    expect(sem.stageRejected).toBeTruthy();
    expect(evaluateChecklist(allYes(), { stage: "validado_criterio", criterion: "CPA ≤ R$ 29", period: "1–14 out" }).status).toBe("validado_criterio");
  });
  it("em teste só depois do checklist completo; suspenso a qualquer momento", () => {
    expect(evaluateChecklist({ fonte: "sim" }, { stage: "em_teste" }).status).toBe("dados_insuficientes");
    expect(evaluateChecklist({ fonte: "sim" }, { stage: "suspenso" }).status).toBe("suspenso");
  });
});
