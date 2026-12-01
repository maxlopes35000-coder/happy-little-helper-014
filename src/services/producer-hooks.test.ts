import { describe, expect, it } from "vitest";
import { emptyBlocks } from "./offer-plan";
import { emptyKit } from "./deliverable-kit";
import {
  CREATIVE_BLUEPRINTS, EXPORT_FORMATS, SALES_HOOKS,
  buildCreativeScript, evaluateDeliverableQuality, evaluateOfferQuality, generateHookCombination,
} from "./producer-hooks";

describe("Ninja Produtora: ganchos, gerador e avaliação de qualidade", () => {
  it("disponibiliza 16 categorias de ganchos comerciais completos", () => {
    expect(SALES_HOOKS).toHaveLength(16);
    for (const h of SALES_HOOKS) {
      expect(h.titleExample.length).toBeGreaterThan(10);
      expect(h.safePromise.length).toBeGreaterThan(10);
      expect(h.misleadingRisks.length).toBeGreaterThan(0);
    }
  });

  it("gera combinação original e bloqueia promessas proibidas", () => {
    const ok = generateHookCombination({
      audience: "Autônomos", pain: "falta de organização", desire: "controlar a rotina",
      solution: "planejamento semanal em 15 minutos", format: "Checklist + guia", differential: "modelos prontos",
    });
    expect(ok.ok).toBe(true);
    expect(ok.headline).toContain("Autônomos");

    const blocked = generateHookCombination({
      audience: "Autônomos", pain: "falta de vendas", desire: "vender mais",
      solution: "método científico com garantia de resultado", format: "E-book", differential: "só hoje",
    });
    expect(blocked.ok).toBe(false);
    expect(blocked.blockedReason).toBeTruthy();
  });

  it("avalia qualidade da oferta e reprova promessas enganosas", () => {
    const emptyAudit = evaluateOfferQuality(emptyBlocks());
    expect(emptyAudit.status).toBe("VERMELHO");
    expect(emptyAudit.problems.length).toBeGreaterThan(0);

    const good = emptyBlocks();
    good.avatar = { seal: "MANUAL", data: { idade: "25-44", renda: "", ocupacao: "Autônomo", comportamento: "", gatilho: "", dor: "Rotina desorganizada", desejo: "Ter previsibilidade semanal", objecao: "", canais: "" } };
    good.mecanismo = { seal: "MANUAL", data: { nome: "Blocos de 15 min", explicacao: "Organize prioridades em blocos curtos com revisão diária e checklist prático." } };
    good.dores = { seal: "MANUAL", data: { itens: ["Falta de tempo", "Retrabalho", "Esquecer tarefas"] } };
    good.prova = { seal: "MANUAL", data: { itens: ["Páginas de amostra reais do guia"] } };
    good.preco = { seal: "MANUAL", data: { justificativa: "Material direto e acessível", garantia_dias: 7, garantia_texto: "Garantia legal de 7 dias", reembolso: "Solicitação simples" } };
    const goodAudit = evaluateOfferQuality(good);
    expect(goodAudit.status).toBe("VERDE");
    expect(goodAudit.score).toBeGreaterThanOrEqual(80);

    good.mecanismo = { seal: "MANUAL", data: { nome: "Segredo", explicacao: "Método científico com 10000 vendas comprovadas só hoje." } };
    const fakeAudit = evaluateOfferQuality(good);
    expect(fakeAudit.blockedByClaims).toBe(true);
    expect(fakeAudit.status).toBe("VERMELHO");
  });

  it("avalia profundidade do entregável e lista formatos de exportação reais", () => {
    const emptyAudit = evaluateDeliverableQuality(emptyKit("Kit vazio"), "");
    expect(emptyAudit.status).toBe("VERMELHO");
    expect(EXPORT_FORMATS.find((f) => f.id === "pdf")?.available).toBe(true);
    expect(EXPORT_FORMATS.find((f) => f.id === "epub")?.available).toBe(false);
    expect(EXPORT_FORMATS.find((f) => f.id === "docx")?.available).toBe(false);
  });

  it("oferece 12 estruturas de criativos com 6 etapas e aviso de teste real", () => {
    expect(CREATIVE_BLUEPRINTS).toHaveLength(12);
    const script = buildCreativeScript("reels", "Guia de Rotina", emptyBlocks());
    expect(script.steps).toHaveLength(6);
    expect(script.notice).toContain("sem teste real");
  });
});