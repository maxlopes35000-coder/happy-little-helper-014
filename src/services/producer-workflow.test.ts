import { describe, expect, it } from "vitest";
import { appendKitSuggestion, draftKitFromOffer, validateKitSuggestion } from "./producer-workflow";
import { emptyBlocks } from "./offer-plan";

describe("Produtora: entregável da mesma oferta", () => {
  it("copies only the chosen offer content", () => {
    const blocks = emptyBlocks();
    blocks.mecanismo = { seal: "MANUAL", data: { nome: "Guia", explicacao: "Organize os ingredientes antes do preparo." } };
    const kit = draftKitFromOffer("Guia de cozinha", blocks);
    expect(kit.title).toBe("Kit — Guia de cozinha");
    expect(kit.pieces[0]?.pages[0]).toEqual({ kind: "text", title: "Rascunho do conteúdo — revisar", body: "Organize os ingredientes antes do preparo." });
  });
  it("does not invent deliverables when offer content is missing", () => {
    expect(draftKitFromOffer("Oferta sem conteúdo", emptyBlocks()).pieces).toEqual([]);
  });
  it("rejects unsupported proof and branded characters", () => {
    expect(validateKitSuggestion({ title: "Guia original", pages: [{ title: "Prova", body: "Método cientificamente comprovado para todos." }] })).toBeNull();
    expect(validateKitSuggestion({ title: "Disney", pages: [{ title: "Guia", body: "Organize as tarefas antes de começar." }] })).toBeNull();
  });
  it("appends without replacing the selected offer draft and retains provenance", () => {
    const blocks = emptyBlocks();
    blocks.mecanismo = { seal: "MANUAL", data: { nome: "Guia", explicacao: "Organize antes do preparo." } };
    const original = draftKitFromOffer("Cozinha", blocks);
    const out = appendKitSuggestion(original, { title: "Preparação", pages: [{ title: "Lista", body: "Separe utensílios e confira o espaço de trabalho." }] }, { provider: "groq", planId: "oferta-escolhida", pieceId: "sugestao" });
    expect(out.pieces).toHaveLength(2);
    expect(out.pieces[0]).toEqual(original.pieces[0]);
    expect(original.pieces).toHaveLength(1);
    expect(out.pieces[1]?.pages[0]).toMatchObject({ kind: "text", body: "HIPÓTESE DA IA — revisar. Fonte: groq; oferta oferta-escolhida.\n\nSepare utensílios e confira o espaço de trabalho." });
  });
});