import { describe, expect, it } from "vitest";
import { CONNECTION_CATALOG, type CatalogEntry } from "@/config/connection-catalog";
import { catalogCardState, filterCatalog } from "./connection-catalog";

const entry = (code: string) => CONNECTION_CATALOG.find((e) => e.code === code)!;

describe("connection catalog data", () => {
  it("has all 104 items, each code once", () => {
    expect(CONNECTION_CATALOG).toHaveLength(104);
    expect(new Set(CONNECTION_CATALOG.map((e) => e.code)).size).toBe(104);
    expect(CONNECTION_CATALOG[0]!.code).toBe("NP-INT-001");
    expect(CONNECTION_CATALOG[103]!.code).toBe("NP-INT-104");
  });
  it("Shopify is a pasted key, not a login (NP-INT-044)", () => {
    expect(entry("NP-INT-044").accessKind).toBe("chave");
    expect(entry("NP-INT-044").integrationId).toBe("shopify");
  });
});

describe("catalogCardState", () => {
  it("every card starts as not configured", () => {
    expect(catalogCardState(entry("NP-INT-064"), new Map())).toBe("nao_configurada");
    expect(catalogCardState(entry("NP-INT-002"), new Map())).toBe("nao_configurada");
  });
  it("only a verified live integration becomes 'Conectado e verificado'", () => {
    expect(catalogCardState(entry("NP-INT-001"), new Map([["google-ads", "connected"]]))).toBe("conectado_verificado");
    expect(catalogCardState(entry("NP-INT-012"), new Map([["google-analytics", "configured"]]))).toBe("configurada");
    expect(catalogCardState(entry("NP-INT-044"), new Map([["shopify", "error"]]))).toBe("com_erro");
  });
  it("approval cards wait for approval; assisted cards never show connected (NP-INT-104)", () => {
    expect(catalogCardState(entry("NP-INT-003"), new Map())).toBe("aguardando_aprovacao");
    expect(catalogCardState(entry("NP-INT-077"), new Map())).toBe("aguardando_aprovacao");
    const assisted: CatalogEntry = { ...entry("NP-INT-034"), integrationId: "meta-ads" };
    expect(catalogCardState(assisted, new Map([["meta-ads", "connected"]]))).toBe("modo_assistido");
  });
  it("an approval card linked to a verified integration is connected (the real call proves approval)", () => {
    expect(catalogCardState(entry("NP-INT-003"), new Map([["tiktok-ads", "connected"]]))).toBe("conectado_verificado");
  });
  it("'Em breve' items stay em breve", () => {
    expect(catalogCardState(entry("NP-INT-063"), new Map())).toBe("em_breve");
    expect(catalogCardState(entry("NP-INT-081"), new Map())).toBe("em_breve");
  });
});

describe("filterCatalog", () => {
  it("filters by priority and text", () => {
    const p0 = filterCatalog(CONNECTION_CATALOG, new Map(), { priority: "P0" });
    expect(p0.every((e) => e.priority === "P0")).toBe(true);
    expect(filterCatalog(CONNECTION_CATALOG, new Map(), { query: "telegram" }).map((e) => e.code)).toEqual(["NP-INT-064"]);
  });
});

import { catalogNextStep as nextStepT } from "./connection-catalog";
describe("catalogNextStep", () => {
  const base = { code: "X", name: "X", text: "", urls: [], accessKind: "chave", integrationId: "x" } as never;
  it("no step when verified", () => { expect(nextStepT(base, "conectado_verificado")).toBeNull(); });
  it("key cards say never paste in chat", () => { expect(nextStepT(base, "nao_configurada")).toMatch(/nunca no chat/); });
  it("unbuilt cards stay planned", () => { expect(nextStepT({ ...(base as object), integrationId: undefined } as never, "nao_configurada")).toMatch(/planejada/); });
});
