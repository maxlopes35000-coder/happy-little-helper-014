import { describe, expect, it } from "vitest";
import { buildUnifiedProductContext } from "./creative-offer-engine";
import {
  blueprintToSalesDocument,
  buildExportableLandingPagePrompt,
  buildSalesPageBlueprint,
  routeSalesPageModel,
} from "./sales-page-architect";

describe("Engenharia Inteligente de Páginas de Vendas", () => {
  it("roteia corretamente entre Low Ticket, Ticket Médio, Ticket Alto, E-commerce, Serviços, Software e Validação", () => {
    expect(routeSalesPageModel(buildUnifiedProductContext({ name: "Kit PDF", productKind: "pack_templates", offer: { priceCents: 3700 } })).model).toBe("LOW_TICKET");
    expect(routeSalesPageModel(buildUnifiedProductContext({ name: "Curso Completo", productKind: "curso", offer: { priceCents: 29700 } })).model).toBe("MEDIUM_TICKET");
    expect(routeSalesPageModel(buildUnifiedProductContext({ name: "Mentoria 1:1", productKind: "mentoria", offer: { priceCents: 250000 } })).model).toBe("HIGH_TICKET");
    expect(routeSalesPageModel(buildUnifiedProductContext({ name: "Caneca Térmica", productKind: "produto_fisico", salesChannel: "Loja E-commerce" })).model).toBe("ECOMMERCE");
    expect(routeSalesPageModel(buildUnifiedProductContext({ name: "Consultoria SEO", productKind: "servico" })).model).toBe("SERVICES");
    expect(routeSalesPageModel(buildUnifiedProductContext({ name: "App Gestão", productKind: "software", offer: { priceCents: 9900 } })).model).toBe("SOFTWARE_SUBSCRIPTION");
    expect(routeSalesPageModel(buildUnifiedProductContext({ name: "Ideia Nova", stage: "validacao" })).model).toBe("VALIDATION");
  });

  it("monta arquitetura Low Ticket Raio-X com 13 seções visuais + checkout separado e sem cronômetro falso", () => {
    const ctx = buildUnifiedProductContext({
      name: "Kit Natal Animado",
      productKind: "pack_templates",
      audience: { primaryAudience: "Famílias e professores", pains: ["Não sabe editar do zero"] },
      offer: {
        mainBenefit: "Criar figurinhas personalizadas em minutos",
        deliverables: ["200 modelos editáveis", "Acesso imediato"],
        priceCents: 3700,
        guaranteeDays: 7,
        checkoutUrl: "https://pay.exemplo.com/kit",
      },
    });

    const bp = buildSalesPageBlueprint(ctx);
    expect(bp.model).toBe("LOW_TICKET");
    expect(bp.sections).toHaveLength(13);
    expect(bp.checkout.separateStage).toBe(true);
    expect(bp.checkout.plans[0]?.status).toBe("conectado");
    expect(bp.sections[0]?.content).toContain("cronômetro DESATIVADO");
    expect(bp.sections[7]?.placeholder).toBe(true); // Prova social ausente -> placeholder
    expect(bp.upsellPopupOption?.ethicalRules.length).toBeGreaterThan(0);
  });

  it("rejeita link de checkout inválido e gera Modo A + Modo B sem inventar provas", () => {
    const ctx = buildUnifiedProductContext({
      name: "Guia Prático",
      productKind: "pdf",
      offer: {
        mainBenefit: "Organizar a semana sem complicação",
        solutionPresented: "Guia prático em PDF para organização pessoal semanal.",
        deliverables: ["Guia PDF"],
        priceCents: 2700,
        checkoutUrl: "http://localhost:3000/inseguro",
      },
    });
    const bp = buildSalesPageBlueprint(ctx);
    expect(bp.warnings.some((w) => w.includes("HTTPS"))).toBe(true);
    expect(bp.checkout.plans[0]?.checkoutUrl).toBeNull();

    const modeA = blueprintToSalesDocument(ctx, bp, { contact: "suporte@exemplo.com" });
    expect(modeA.document.checkoutUrl).toBeNull();
    expect(modeA.gatekeeperResult.block.some((b) => b.includes("HTTPS"))).toBe(true);

    const promptB = buildExportableLandingPagePrompt(ctx, bp);
    expect(promptB).toContain("24. Critérios de validação");
    expect(promptB).toContain("NÃO INVENTE");
    expect(promptB).toContain("[PLACEHOLDER_LINK_CHECKOUT]");
  });
});