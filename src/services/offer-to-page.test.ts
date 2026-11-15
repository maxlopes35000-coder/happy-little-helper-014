import { describe, expect, it } from "vitest";
import { buildPageFromOffer, gatekeeper } from "./offer-to-page";
import { emptyBlocks } from "./offer-plan";
const offer = () => { const b = emptyBlocks(); b.mecanismo = { seal: "MANUAL", data: { nome: "Kit Natal Pronto", explicacao: "Kit imprimível com atividades de Natal prontas para usar." } }; b.avatar!.data.desejo = "atividades prontas sem perder tempo"; b.dores = { seal: "MANUAL", data: { itens: ["Falta de tempo"] } }; b.preco = { seal: "MANUAL", data: { justificativa: "", garantia_dias: 7, garantia_texto: "Devolvemos o valor.", reembolso: "Peça pelo checkout." } }; return { name: "Kit Natal", blocks: b, calc: { frontCents: 1990 } }; };
describe("A21 página da oferta", () => {
  it("usa só dados da oferta; sem prova a seção some; faltas listadas", () => {
    const { document, missing } = buildPageFromOffer(offer());
    expect(document.headline).toBe("Kit Natal Pronto: atividades prontas sem perder tempo");
    expect(document.priceCents).toBe(1990); expect(document.sections.some((s) => s.id === "prova")).toBe(false);
    expect(missing).toContain("link HTTPS do checkout");
  });
  it("garantia vazia: não aparece", () => { const o = offer(); o.blocks.preco!.data.garantia_dias = 0; expect(buildPageFromOffer(o).document.sections.some((s) => s.id === "garantia")).toBe(false); });
  it("porteiro bloqueia sem checkout/contato e libera completa", () => {
    expect(gatekeeper(buildPageFromOffer(offer()).document).block.length).toBeGreaterThan(0);
    const ok = buildPageFromOffer(offer(), { checkoutUrl: "https://pay.kiwify.com.br/abc", contact: "contato@exemplo.com" }).document;
    expect(gatekeeper(ok).block).toEqual([]);
  });
  it("porteiro bloqueia promessa, marca, escassez e de/por", () => {
    const d = { ...buildPageFromOffer(offer(), { checkoutUrl: "https://pay.kiwify.com.br/a", contact: "x" }).document };
    for (const t of ["Renda garantida em 7 dias", "Kit da Disney", "Últimas vagas!", "De R$ 97 por R$ 19"]) expect(gatekeeper({ ...d, headline: t }).block.length).toBeGreaterThan(0);
  });
});
