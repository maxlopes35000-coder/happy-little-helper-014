import { describe, expect, it } from "vitest";
import { navigationRegistry, tabHref } from "@/config/navigation-registry";
import { HELP_ARTICLES, HELP_CATEGORIES, searchGlossary, searchHelp } from "./help-center";

describe("help center", () => {
  it("search ignores accents and case", () => {
    expect(searchHelp("COMISSAO").map((a) => a.id)).toContain("afiliados");
    expect(searchHelp("conversão").length).toBeGreaterThan(0);
  });
  it("all words must match", () => {
    expect(searchHelp("lucro moeda").map((a) => a.id)).toEqual(["lucro"]);
    expect(searchHelp("lucro xyzinexistente")).toEqual([]);
  });
  it("filters by category", () => {
    expect(searchHelp("", "Vendas").every((a) => a.category === "Vendas")).toBe(true);
  });
  it("every article uses a known category and unique id", () => {
    expect(new Set(HELP_ARTICLES.map((a) => a.id)).size).toBe(HELP_ARTICLES.length);
    for (const a of HELP_ARTICLES) expect(HELP_CATEGORIES as readonly string[]).toContain(a.category);
  });
  it("article links only point to screens that are open in the menu", () => {
    const open = new Set<string>();
    for (const m of navigationRegistry) for (const t of m.tabs ?? []) { const h = tabHref(m, t); if (!h.startsWith("/em-breve")) open.add(h); }
    for (const a of HELP_ARTICLES) if (a.link) expect(open, a.id).toContain(a.link.to);
  });
  it("glossary search", () => {
    expect(searchGlossary("utm")[0]?.term).toBe("UTM");
  });
});
