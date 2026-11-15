import { describe, expect, it } from "vitest";
import { draftKitFromOffer } from "./producer-workflow";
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
});