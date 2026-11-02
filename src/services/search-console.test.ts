import { describe, expect, it } from "vitest";
import { countryCode, coversTarget, metaContent, parseRows, parseTotals, resolveProperty, searchPeriod, verifiedEntries } from "./search-console";

describe("Search Console — escolha da propriedade", () => {
  const entries = verifiedEntries({ siteEntry: [
    { siteUrl: "https://loja.com/", permissionLevel: "siteOwner" },
    { siteUrl: "sc-domain:loja.com", permissionLevel: "siteFullUser" },
    { siteUrl: "https://outra.com/", permissionLevel: "siteUnverifiedUser" },
  ] });

  it("ignora propriedades não verificadas", () => {
    expect(entries.map((e) => e.siteUrl)).toEqual(["https://loja.com/", "sc-domain:loja.com"]);
    expect(resolveProperty(entries, "https://outra.com")).toEqual({ status: "sem_propriedade" });
  });

  it("propriedade de domínio cobre subdomínios; prefixo cobre só o mesmo endereço", () => {
    expect(coversTarget("sc-domain:loja.com", new URL("https://blog.loja.com/"))).toBe(true);
    expect(coversTarget("https://loja.com/", new URL("https://blog.loja.com/"))).toBe(false);
    expect(resolveProperty(entries, "https://blog.loja.com")).toEqual({ status: "selected", property: "sc-domain:loja.com" });
  });

  it("mais de uma propriedade = a pessoa escolhe, sem padrão; escolha salva só vale se ainda estiver na lista", () => {
    expect(resolveProperty(entries, "https://loja.com")).toEqual({ status: "escolher_propriedade", candidates: ["https://loja.com/", "sc-domain:loja.com"] });
    expect(resolveProperty(entries, "https://loja.com", "sc-domain:loja.com")).toEqual({ status: "selected", property: "sc-domain:loja.com" });
    expect(resolveProperty(entries, "https://loja.com", "https://sumiu.com/")).toMatchObject({ status: "escolher_propriedade" });
  });
});

describe("Search Console — dados", () => {
  it("período = 28 dias completos terminando 3 dias atrás", () => {
    expect(searchPeriod(new Date("2026-11-02T22:00:00Z"))).toEqual({ start: "2026-10-03", end: "2026-10-30" });
  });
  it("sem linhas = sem dados (null), nunca zero inventado", () => {
    expect(parseTotals({})).toBeNull();
    expect(parseTotals({ rows: [{ clicks: 5, impressions: 100, ctr: 0.05, position: 7.2 }] })).toEqual({ clicks: 5, impressions: 100, ctr: 0.05, position: 7.2 });
    expect(parseRows({ rows: [{ keys: ["air fryer"], clicks: 2, impressions: 40, ctr: 0.05, position: 3 }] })[0]).toMatchObject({ key: "air fryer", clicks: 2 });
  });
  it("país vem em 3 letras do Google e vira sigla de 2", () => {
    expect(countryCode("bra")).toBe("BR");
    expect(countryCode("xyz")).toBe("XYZ");
  });
  it("lê o código da tag de verificação", () => {
    expect(metaContent('<meta name="google-site-verification" content="abc-123" />')).toBe("abc-123");
    expect(metaContent("<meta name=\"x\" content=\"y\">")).toBeNull();
  });
});
