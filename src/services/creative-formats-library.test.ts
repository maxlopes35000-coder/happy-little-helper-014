import { describe, expect, it } from "vitest";
import {
  CREATIVE_FORMATS_ALL,
  CREATIVE_FORMATS_STRATEGIC_23,
  RECEIVED_FORMAT_NAMES_40,
  filterAllCreativeFormats,
  formatLibraryOf,
  libraryCounts,
  resolveCreativeFormatName,
} from "./creative-formats-library";

describe("Biblioteca de 43 fichas (20 validados + 23 estratégicas)", () => {
  it("organiza os 40 nomes em 23 fichas, 8 aliases, 4 variações e 5 marcadores", () => {
    expect(libraryCounts()).toEqual({ validated: 20, strategic: 23, total: 43, received: 40, fichas: 23, aliases: 8, variations: 4, markers: 5 });
    expect(RECEIVED_FORMAT_NAMES_40.map((r) => r.n)).toEqual(Array.from({ length: 40 }, (_, i) => i + 1));
  });

  it("numera 1–43 sem ids repetidos e todo nome aponta para uma ficha existente (exceto marcadores)", () => {
    expect(CREATIVE_FORMATS_ALL.map((f) => f.number)).toEqual(Array.from({ length: 43 }, (_, i) => i + 1));
    expect(new Set(CREATIVE_FORMATS_ALL.map((f) => f.id)).size).toBe(43);
    const ids = new Set(CREATIVE_FORMATS_ALL.map((f) => f.id));
    for (const r of RECEIVED_FORMAT_NAMES_40) {
      if (r.kind === "marcador") expect(r.targetId).toBeNull();
      else expect(ids.has(r.targetId!)).toBe(true);
    }
    const fichaTargets = RECEIVED_FORMAT_NAMES_40.filter((r) => r.kind === "ficha").map((r) => r.targetId).sort();
    expect(fichaTargets).toEqual(CREATIVE_FORMATS_STRATEGIC_23.map((f) => f.id).sort());
  });

  it("fichas estratégicas nunca levam benchmark de conversão", () => {
    for (const f of CREATIVE_FORMATS_STRATEGIC_23) {
      expect(formatLibraryOf(f)).toBe("ESTRATEGICA");
      expect(f.externalBenchmark.label).toContain("hipótese");
    }
  });

  it("estoque baixo, pacote e versões exigem preço/estoque real; dado e zero estrelas exigem prova", () => {
    const get = (id: string) => CREATIVE_FORMATS_STRATEGIC_23.find((f) => f.id === id)!;
    expect(get("alerta-de-estoque-baixo").evidenceRequirements.requiresRealDeadlineOrPrice).toBe(true);
    expect(get("alerta-de-estoque-baixo").compatibleProductTypes).not.toContain("pdf");
    expect(get("oferta-em-pacote").evidenceRequirements.requiresRealDeadlineOrPrice).toBe(true);
    expect(get("manchete-com-dado").evidenceRequirements.requiresRealProof).toBe(true);
    expect(get("zero-estrelas").evidenceRequirements.requiresRealProof).toBe(true);
    expect(get("podcast-conversa").evidenceRequirements.requiresAuthority).toBe(true);
  });

  it("busca encontra a ficha pelo nome recebido em inglês", () => {
    expect(filterAllCreativeFormats({ query: "iPhone Notes" }).map((f) => f.id)).toEqual(["bloco-de-notas"]);
    expect(resolveCreativeFormatName("Don't Be Idiot").format?.id).toBe("reconsidere-esta-escolha");
    expect(resolveCreativeFormatName("Claymation")).toMatchObject({ format: null, entry: { kind: "marcador" } });
    expect(filterAllCreativeFormats({ library: "VALIDADOS" })).toHaveLength(20);
    expect(filterAllCreativeFormats({ library: "ESTRATEGICA", stage: "FUNDO" }).every((f) => f.funnelStages.includes("FUNDO"))).toBe(true);
  });
});

describe("prompts das fichas estratégicas", () => {
  it("gera pacote de prompt para todas as 43 fichas sem quebrar", async () => {
    const { buildUnifiedProductContext, generateCreativePromptPackage } = await import("./creative-offer-engine");
    const ctx = buildUnifiedProductContext({ name: "Kit Teste" });
    for (const f of CREATIVE_FORMATS_ALL) {
      const pkg = generateCreativePromptPackage(ctx, f, { ratio: "4:5" });
      expect(JSON.stringify(pkg)).toContain(f.name.split(" ")[0]!);
    }
  });
});
