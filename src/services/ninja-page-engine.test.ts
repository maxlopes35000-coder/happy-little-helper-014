import { describe, expect, it } from "vitest";
import { buildNinjaPageBlueprint } from "./ninja-page-engine";

describe("NINJA Page Engine", () => {
  it("builds the documented conversion path from available product data", () => {
    const page = buildNinjaPageBlueprint({
      productName: "Método NINJA",
      description: "Programa digital para estruturar uma operação de aquisição.",
      audience: "infoprodutores",
      problem: "Aquisição sem visão consolidada do funil.",
      mechanism: "Processo orientado por dados.",
      benefits: ["Diagnóstico", "Estrutura", "Medição"],
      objections: ["Não sei por onde começar"],
      guarantee: "Garantia informada pelo operador.",
      priceCents: 9900,
      checkoutUrl: "https://checkout.example.test/ninja",
      evidence: "OBSERVED",
    });

    expect(page.version).toBe("1.0");
    expect(page.evidence).toBe("OBSERVED");
    expect(page.conversionPath).toEqual(["Produto", "Público", "Problema", "Mecanismo", "Benefícios", "Oferta", "Objeções", "Garantia", "Prova real", "CTA", "Checkout"]);
    expect(page.sections).toHaveLength(10);
    expect(page.sections.find((section) => section.id === "hero")?.ctaHref).toBe("https://checkout.example.test/ninja");
  });

  it("blocks invented proof and flags missing operational inputs", () => {
    const page = buildNinjaPageBlueprint({ productName: "Produto teste" });
    const proof = page.sections.find((section) => section.id === "proof");

    expect(proof?.body).toContain("só serão exibidos quando existirem dados observados");
    expect(page.warnings.some((warning) => warning.includes("Checkout ainda não conectado"))).toBe(true);
    expect(page.warnings.some((warning) => warning.includes("Prova social permanece bloqueada"))).toBe(true);
  });

  it("rejects unsafe checkout destinations and invalid commercial inputs", () => {
    const page = buildNinjaPageBlueprint({
      productName: "Produto seguro",
      priceCents: -1,
      currency: "JPY",
      checkoutUrl: "javascript:alert(1)",
    });

    expect(page.sections.find((section) => section.id === "checkout")?.ctaHref).toBe("#checkout");
    expect(page.warnings.some((warning) => warning.includes("Checkout inválido ou inseguro"))).toBe(true);
    expect(page.warnings.some((warning) => warning.includes("Preço inválido"))).toBe(true);
    expect(page.warnings.some((warning) => warning.includes("Moeda não suportada"))).toBe(true);
  });
});
