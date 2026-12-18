import { describe, expect, it } from "vitest";
import { collectMlTrends, isoWeek, parseMlTrends, type FetchJson } from "./collectors";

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
      getIntegrationAccessToken: async (provider) => provider === "mercado-livre" ? "USER_OAUTH_TOKEN" : null,
      sleep: async () => {},
    });
    expect(calls.some((c) => c.url.endsWith("/oauth/token"))).toBe(false);
    const trendCalls = calls.filter((c) => c.url.includes("/trends/"));
    expect(trendCalls).toHaveLength(7);
    expect(trendCalls.every((c) => c.auth === "Bearer USER_OAUTH_TOKEN")).toBe(true);
    expect(out.signals.map((s) => s.country_code)).not.toContain("US");
  });
});
