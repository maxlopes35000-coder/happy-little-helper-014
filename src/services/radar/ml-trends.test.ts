import { describe, expect, it } from "vitest";
import { collectMlTrends, isoWeek, parseMlListings, parseMlTrends, type FetchJson } from "./collectors";

const now = new Date("2026-11-02T20:00:00Z");
const valid = new Set(["BR", "AR", "MX", "CL", "CO", "UY", "PE", "US"]);

describe("Mercado Livre tendências", () => {
  it("semana ISO correta", () => {
    expect(isoWeek(now)).toBe("2026-W45");
    expect(isoWeek(new Date("2027-01-01T00:00:00Z"))).toBe("2026-W53");
  });

  it("converte a lista em sinais de busca com posição, sem volume inventado", () => {
    const rows = parseMlTrends([{ keyword: "air fryer", url: "https://lista.mercadolivre.com.br/air-fryer" }, { keyword: "  " }, { keyword: "tênis" }], "BR", now.toISOString(), "2026-W45");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ signal_type: "busca", country_code: "BR", term: "air fryer", value: 1, source_type: "observado", natural_key: "ml-trends:BR:2026-W45:air-fryer" });
    expect(rows[1]!.value).toBe(2);
    expect(rows[1]!.source_url).toBeNull();
  });

  it("converte listagens reais em ofertas sem inventar nota ou tendência", () => {
    const rows = parseMlListings({
      results: [{
        id: "MLB123456", title: "Fritadeira sem óleo 4L", price: 289.9, currency_id: "BRL",
        permalink: "https://produto.mercadolivre.com.br/MLB-123456", category_id: "MLB1234",
        seller_id: 7788, sold_quantity: 42, available_quantity: 50,
      }],
    }, "BR", "air fryer", 1, now.toISOString());
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      offer_key: "mercado-livre:BR:MLB123456", offer_name: "Fritadeira sem óleo 4L",
      offer_type: "fisico", source: "Mercado Livre", country_code: "BR",
      trend_basis: "SEM_BASE_TEMPORAL", trend_score: null, saturation_status: "sem_base",
    });
    expect(rows[0]?.structured_analysis).toMatchObject({ price: 289.9, currency: "BRL", sales_verified: false, affiliate_rights_verified: false });
  });

  it("sem conexão OAuth não chama a API de tendências", async () => {
    const calls: string[] = [];
    const fetchJson: FetchJson = async (url) => { calls.push(url); return null; };
    const out = await collectMlTrends({
      fetchJson, now, validCountries: valid, env: () => undefined,
      getIntegrationAccessToken: async () => null, sleep: async () => {},
    });
    expect(out.signals).toHaveLength(0);
    expect(out.partialErrors[0]).toContain("autorize sua conta em Integrações");
    expect(calls.some((u) => u.includes("/trends/"))).toBe(false);
  });

  it("usa o token OAuth conectado e coleta só os países com Mercado Livre", async () => {
    const calls: { url: string; auth?: string; method?: string }[] = [];
    const fetchJson: FetchJson = async (url, init) => {
      calls.push({ url, auth: init?.headers?.Authorization, method: init?.method });
      return [{ keyword: "celular" }];
    };
    const out = await collectMlTrends({
      fetchJson, now, validCountries: valid, env: () => undefined,
      getIntegrationAccessToken: async (provider) => provider === "mercado-livre" ? { accessToken: "USER_OAUTH_TOKEN", projectId: "bdd3be7e-23fa-47d4-a332-b1b265b38af0" } : null,
      sleep: async () => {},
    });
    expect(calls.some((c) => c.url.endsWith("/oauth/token"))).toBe(false);
    const trendCalls = calls.filter((c) => c.url.includes("/trends/"));
    expect(trendCalls).toHaveLength(7);
    expect(trendCalls.every((c) => c.auth === "Bearer USER_OAUTH_TOKEN")).toBe(true);
    expect(out.targetProjectId).toBe("bdd3be7e-23fa-47d4-a332-b1b265b38af0");
    expect(calls.filter((c) => c.url.includes("/sites/") && c.url.includes("/search?")).length).toBe(7);
    expect(out.signals.map((s) => s.country_code)).not.toContain("US");
  });
});
