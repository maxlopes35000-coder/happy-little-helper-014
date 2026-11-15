import { describe, expect, it } from "vitest";
import { applyPageCommand, makeSalesDocument, pageIntent, publicationGaps, safeSalesUrl } from "./sales-page-agent";
const base = () => makeSalesDocument({ name: "Curso real", description: "Aulas práticas de preparo de receitas fornecidas pelo autor.", source: "MANUAL" });
describe("agente de páginas", () => {
  it("edits rather than creating a new page for an existing headline", () => { expect(pageIntent("Troque a headline", true)).toBe("edit"); expect(pageIntent("Troque a headline para Prévia privada conferida pelo PROMAX", true)).toBe("edit"); expect(pageIntent("Crie uma página de vendas")).toBe("create"); });
  it("requires explicit rights, price, checkout, conditions and contact before publication", () => { expect(publicationGaps(base())).toEqual(["confirmação dos direitos de venda", "preço e moeda", "endereço HTTPS do checkout", "condições comerciais", "contato comercial público"]); });
  it("does not fabricate price, rights or social proof without input", () => { const d = base(); expect(d.priceCents).toBeNull(); expect(d.rightsConfirmed).toBe(false); expect(d.sections).toEqual([]); });
  it("accepts supplied commercial fields and price 47 BRL", () => { const d = applyPageCommand(base(), "preço: 47 BRL; checkout: https://loja.example/compra; condições: Entrega digital; contato: contato@loja.example; Confirmo os direitos de venda"); expect(d.priceCents).toBe(4700); expect(d.currency).toBe("BRL"); expect(publicationGaps(d)).toEqual([]); });
  it("rejects scripts, credentials and private local checkout URLs", () => { for (const url of ["javascript:alert(1)", "https://user:secret@example.com", "http://example.com", "https://127.0.0.1"]) expect(safeSalesUrl(url)).toBeNull(); });
  it("keeps explicit permanent publication consent separate and revocable", () => { expect(pageIntent("Autorizo publicação automática")).toBe("auto_on"); expect(pageIntent("Revogar publicação automática")).toBe("auto_off"); expect(pageIntent("Publique a página")).toBe("publish"); });
  it("retains a page when editing only its headline", () => { const d = base(); const edited = applyPageCommand(d, "headline: Receitas práticas para sua cozinha"); expect(edited.headline).toBe("Receitas práticas para sua cozinha"); expect(edited.name).toBe(d.name); expect(d.headline).toBe("Curso real"); });
});
import { parseQuizLine as pq, applyPageCommand as apc, makeSalesDocument as msd } from "./sales-page-agent";
describe("A22 quiz", () => {
  it("lê pergunta com 2 a 4 opções", () => { expect(pq("Você já vende? | Sim | Não")).toEqual({ question: "Você já vende?", options: ["Sim", "Não"] }); });
  it("recusa pergunta com uma opção ou mais de quatro", () => { expect(pq("Pergunta? | Sim")).toBeNull(); expect(pq("P? | a | b | c | d | e")).toBeNull(); });
  it("comando adiciona e remove quiz, no máximo 5", () => {
    const d = msd({ name: "Curso", description: "Descrição longa o bastante do produto.", source: "MANUAL" });
    const q = apc(d, Array.from({ length: 7 }, (_, i) => `quiz: Pergunta ${i}? | A | B`).join("\n"));
    expect(q.quiz).toHaveLength(5);
    expect(apc(q, "remover quiz").quiz).toBeUndefined();
  });
});
