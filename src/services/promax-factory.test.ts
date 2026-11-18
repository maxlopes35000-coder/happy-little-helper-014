import { describe, it, expect } from "vitest";
import { briefReadiness, findRiskyClaims, prefillFromProduct, sanitizeFields, BRIEF_FIELDS } from "./promax-factory";

const full = { objetivo: "Vender", produto: "Guia", publico: "Adultos", pais_idioma: "Brasil, pt-BR", plataforma: "Instagram", formato: "9:16", conceito: "Rotina", roteiro: "Cena 1", cta: "Saiba mais" };
describe("Production Brief", () => {
  it("tem 23 seções", () => expect(BRIEF_FIELDS.length).toBe(23));
  it("bloqueia aprovação sem campos obrigatórios", () => {
    const r = briefReadiness({ objetivo: "x" });
    expect(r.canApprove).toBe(false);
    expect(r.missing.map((m) => m.key)).toContain("cta");
  });
  it("aprova quando obrigatórios preenchidos e sem promessas", () => expect(briefReadiness(full).canApprove).toBe(true));
  it("bloqueia promessa de cura", () => {
    const r = briefReadiness({ ...full, roteiro: "Este método vai curar o diabetes" });
    expect(r.canApprove).toBe(false);
    expect(findRiskyClaims({ roteiro: "Cura garantida" })[0]?.field).toBe("roteiro");
  });
  it("pré-preenche só com dados do produto", () => {
    expect(prefillFromProduct({ name: "Guia", description: null })).toEqual({ produto: "Guia" });
  });
  it("descarta chaves desconhecidas", () => expect(sanitizeFields({ hack: "x", cta: "ok" })).toEqual({ cta: "ok" }));
});

import { buildImagePrompt, imagePromptProblem } from "./promax-factory";
describe("PROMAX Image", () => {
  it("usa só dados do brief e da memória", () => {
    const p = buildImagePrompt({ purpose: "capa", brief: { produto: "Guia X", paleta: "preto e prata" }, memory: [{ kind: "personagem", name: "Ana", details: "cabelo curto" }], country: "Portugal", aspect: "4:5" });
    expect(p).toContain("Produto: Guia X.");
    expect(p).toContain('Manter personagem "Ana": cabelo curto.');
    expect(p).toContain("Portugal");
    expect(p).not.toContain("Público:");
  });
  it("sempre proíbe texto e marcas na imagem", () => expect(buildImagePrompt({ purpose: "livre", extra: "gato" })).toContain("Sem texto escrito"));
  it("bloqueia promessa de cura no pedido", () => expect(imagePromptProblem("remédio que vai curar")).toMatch(/curar/));
  it("aceita pedido normal", () => expect(imagePromptProblem("mesa com café")).toBeNull());
});
