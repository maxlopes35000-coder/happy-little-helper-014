import { describe, expect, it } from "vitest";
import { emptyBlocks, groundedPhrases, hasFakeClaim, scrubBlock } from "./offer-plan";
describe("oferta: honestidade", () => {
  it("bloqueia depoimento, número de vendas e escassez", () => {
    expect(hasFakeClaim("Mais de 3.000 alunos aprovaram")).toBe(true); expect(hasFakeClaim("Últimas vagas!")).toBe(true); expect(hasFakeClaim("Depoimento da Ana")).toBe(true);
    expect(hasFakeClaim("Kit pronto para imprimir")).toBe(false);
  });
  it("prova nunca vem da IA; espaço de prova nasce vazio", () => {
    expect(scrubBlock("prova", { itens: ["Depoimento: amei!"] }).itens.join(" ")).not.toMatch(/depoimento/i);
    expect(emptyBlocks().prova!.data.itens).toEqual([]);
  });
  it("modo molde: campos vazios, nada inventado", () => { const b = emptyBlocks(); expect(b.mecanismo!.data.nome).toBe(""); expect(b.avatar!.seal).toBe("VAZIO"); });
  it("linguagem: só frases que estão no texto colado", () => {
    const r = groundedPhrases([{ frase: "não tenho tempo", tipo: "objecao" }, { frase: "frase inventada", tipo: "medo" }], "Eu adoro, mas NÃO tenho tempo pra montar", "colado por mim", "2026-11-15");
    expect(r).toHaveLength(1); expect(r[0]!.origem).toBe("colado por mim");
  });
});
