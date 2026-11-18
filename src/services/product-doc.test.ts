import { describe, expect, it } from "vitest";
import { MANUAL_CHECKS, normalizeDoc, parseBody, runQualityChecks, type ProductDoc, isPlaceholder } from "./product-doc";
import { checkOfferClaims, EMPTY_OFFER, launchGate, type LaunchGateInput } from "./product-launch";
import { renderProductPdf } from "@/lib/product-pdf";

const words = (n: number, seed = 0) => Array.from({ length: n }, (_, i) => `palavra${(i + seed) % 37}`).join(" ");
export const sampleDoc: ProductDoc = normalizeDoc({
  subtitle: "Um método simples", audience: "Iniciantes", problem: "Contas desorganizadas", transformation: "Controle mensal",
  intro: `Introdução. ${words(60)}`,
  chapters: [1, 2].map((i) => ({ id: `c${i}`, title: `Capítulo ${i}`, objective: "Objetivo", sections: [{ heading: "Parte", body: `${words(320, i)}\n\n- item um\n- item dois\n\n> Cuidado com isto.\n\n|Coluna A|Coluna B|\n|---|---|\n|1|2|` }], exercises: ["Faça a lista."] })),
  conclusion: `Fim. ${words(40)}`,
  references: [{ id: 1, name: "Fonte", url: "https://exemplo.org", accessedAt: "2026-11-04", usedFor: "definição" }],
});
const allManual = Object.fromEntries(MANUAL_CHECKS.map((m) => [m.key, true]));

describe("product doc quality", () => {
  it("a complete document with a clean PDF and all confirmations passes", async () => {
    const { stats } = await renderProductPdf({ title: "Meu Guia", productType: "guia", doc: sampleDoc });
    const r = runQualityChecks({ title: "Meu Guia", productType: "guia", depth: "completo", doc: sampleDoc, manual: allManual, pdf: stats });
    expect(r.checks.filter((c) => !c.ok)).toEqual([]);
    expect(r.ok).toBe(true);
  });

  it("is never ready without the PDF or without the manual confirmations", () => {
    expect(runQualityChecks({ title: "Meu Guia", productType: "guia", depth: "completo", doc: sampleDoc, manual: allManual, pdf: null }).ok).toBe(false);
    expect(runQualityChecks({ title: "Meu Guia", productType: "guia", depth: "completo", doc: sampleDoc, manual: {}, pdf: { pages: 8, emptyPages: [], brokenWords: 0 } }).ok).toBe(false);
  });

  it("flags placeholders, unsourced statistics and citations without a reference", () => {
    const bad = normalizeDoc({ ...sampleDoc, intro: "Estudos mostram que 87% das pessoas [preencher] erram. Veja [7]." });
    const r = runQualityChecks({ title: "X Y", productType: "guia", depth: "completo", doc: bad, manual: allManual, pdf: { pages: 5, emptyPages: [], brokenWords: 0 } });
    const failed = r.checks.filter((c) => !c.ok).map((c) => c.key);
    expect(failed).toEqual(expect.arrayContaining(["marcadores", "citacoes"]));
  });

  it("the Portuguese word 'todo' is not a placeholder, but TODO is", () => {
    expect(isPlaceholder("Combine um momento para revisar todo o plano.")).toBe(false);
    expect(isPlaceholder("TODO escrever esta parte")).toBe(true);
  });

  it("flags short chapters by depth", () => {
    const r = runQualityChecks({ title: "X Y", productType: "guia", depth: "aprofundado", doc: sampleDoc, manual: allManual, pdf: { pages: 5, emptyPages: [], brokenWords: 0 } });
    expect(r.checks.find((c) => c.key === "conteudo")?.ok).toBe(false);
  });

  it("parses bullets, notes and tables", () => {
    const b = parseBody("Texto\n\n- a\n> nota\n\n|x|y|\n|-|-|\n|1|2|");
    expect(b.map((x) => x.t)).toEqual(["p", "li", "note", "table"]);
  });

  it("renders a real PDF with cover, table of contents and numbered pages", async () => {
    const { bytes, stats } = await renderProductPdf({ title: "Guia com acentuação — ç ã é", productType: "ebook", doc: sampleDoc, themeId: "papel" });
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    expect(stats.pages).toBeGreaterThanOrEqual(6);
    expect(stats.emptyPages).toEqual([]);
  });
});

describe("launch gate", () => {
  const offer = { ...EMPTY_OFFER, name: "Guia", description: "Descrição real", benefits: [{ text: "Aprende a lista", chapter: 1 }] };
  const ok: LaunchGateInput = {
    rightsBasis: "own_content", ownContentConfirmed: true, candidateRights: null, qualityOk: true, qualityStale: false, exportedVersions: 1,
    plannedPriceCents: 4700, unitCostCents: 0, paymentFeePct: 5, taxPct: 6, currency: "BRL", offer, doc: sampleDoc,
    salesProduct: { id: "p", price_cents: 4700, currency: "BRL" }, activeCheckoutOffers: 1, explicitApproval: true,
  };
  it("passes only when every check passes", () => {
    expect(launchGate(ok).ok).toBe(true);
  });
  it("blocks third-party material with unknown rights", () => {
    const r = launchGate({ ...ok, rightsBasis: "licensed_candidate", candidateRights: { rights_class: "unknown" } });
    expect(r.checks.find((c) => c.key === "direitos")?.ok).toBe(false);
  });
  it("blocks without explicit approval, active checkout or matching price", () => {
    expect(launchGate({ ...ok, explicitApproval: false }).ok).toBe(false);
    expect(launchGate({ ...ok, activeCheckoutOffers: 0 }).ok).toBe(false);
    expect(launchGate({ ...ok, salesProduct: { id: "p", price_cents: 3900, currency: "BRL" } }).ok).toBe(false);
  });
  it("offer claims: no fake scarcity, testimonials or numbers that are not in the product", () => {
    const issues = checkOfferClaims({ ...offer, description: "Últimas vagas! Resultado garantido. 90% aprovam." }, sampleDoc);
    expect(issues.length).toBeGreaterThanOrEqual(3);
  });
  it("a rule that forbids a tactic is not a claim, but a pressure line still is", () => {
    expect(checkOfferClaims({ ...offer, affiliateKit: "Regras: não use depoimentos inventados e evite urgência como últimas vagas." }, sampleDoc)).toEqual([]);
    expect(checkOfferClaims({ ...offer, affiliateKit: "Não perca: últimas vagas!" }, sampleDoc).length).toBe(1);
  });
  it("benefits must point to an existing chapter", () => {
    expect(checkOfferClaims({ ...offer, benefits: [{ text: "x", chapter: 9 }] }, sampleDoc).length).toBe(1);
  });
});

describe("product PDF navigation", () => {
  it("has one bookmark and one clickable TOC link per section", async () => {
    const { PDFDocument, PDFName, PDFArray } = await import("pdf-lib");
    const { bytes } = await renderProductPdf({ title: "Guia", productType: "guia", doc: sampleDoc });
    const pdf = await PDFDocument.load(bytes);
    // Introdução + 2 capítulos + Conclusão + Referências = 5
    const outlines = pdf.catalog.lookup(PDFName.of("Outlines")) as unknown as { lookup: (k: unknown) => { asNumber: () => number } };
    expect(outlines.lookup(PDFName.of("Count")).asNumber()).toBe(5);
    const annots = pdf.getPage(1).node.lookup(PDFName.of("Annots"), PDFArray);
    expect(annots.size()).toBe(5);
  });
});

describe("product PDF embedded fonts", () => {
  it("embeds the Noto fonts (subset) and keeps accents readable", async () => {
    const { readFileSync } = await import("node:fs");
    const { PDFDocument, PDFName, PDFDict } = await import("pdf-lib");
    const read = (s: string) => new Uint8Array(readFileSync(`public/fonts/pdf/NotoSans-${s}.ttf`));
    const fontBytes = { r: read("Regular"), b: read("Bold"), i: read("Italic") };
    const { bytes, stats } = await renderProductPdf({ title: "Ação e coração — ç ã é", productType: "guia", doc: sampleDoc, fontBytes });
    expect(stats.fontsEmbedded).toBe(true);
    expect(stats.emptyPages).toEqual([]);
    expect(bytes.length).toBeLessThan(400_000); // pre-trimmed Latin fonts, not the full 430 KB files ×3
    const pdf = await PDFDocument.load(bytes);
    const fontDict = pdf.getPage(0).node.Resources()!.lookup(PDFName.of("Font"), PDFDict);
    const names = fontDict.keys().map((k) => {
      const f = fontDict.lookup(k, PDFDict);
      const desc = f.lookup(PDFName.of("DescendantFonts")) as unknown as { lookup: (i: number, t: typeof PDFDict) => PDFDict } | undefined;
      const fd = desc?.lookup(0, PDFDict).lookup(PDFName.of("FontDescriptor"), PDFDict);
      return Boolean(fd?.get(PDFName.of("FontFile2")));
    });
    expect(names.length).toBeGreaterThan(0);
    expect(names.every(Boolean)).toBe(true);
  });

  it("falls back to standard fonts when the font files are missing", async () => {
    const { stats } = await renderProductPdf({ title: "Guia", productType: "guia", doc: sampleDoc, fontBytes: null });
    expect(stats.fontsEmbedded).toBe(false);
  });
});
