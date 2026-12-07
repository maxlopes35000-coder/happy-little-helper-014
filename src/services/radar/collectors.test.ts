import { describe, expect, it } from "vitest";
import { RadarFetchError, collectBcbSgs, collectIbgeSidra, collectNager, collectWikimedia, collectYouTube, parseNagerHolidays, parseWikimediaTopPerCountry, parseWorldBank, parseYouTubePopular, redactSecrets, WORLD_BANK_INDICATORS, type CollectorContext } from "./collectors";

const valid = new Set(["BR", "PT", "US", "BE", "AD"]);
const at = "2026-11-01T20:00:00.000Z";

describe("Nager.Date parser", () => {
  it("keeps national holidays of known countries and builds a stable natural key", () => {
    const rows = parseNagerHolidays([
      { date: "2026-11-02", localName: "Finados", name: "All Souls' Day", countryCode: "BR", global: true },
      { date: "2026-11-20", localName: "Consciência Negra", name: "Black Awareness Day", countryCode: "BR", global: false },
      { date: "2026-11-01", localName: "Tots Sants", name: "All Saints' Day", countryCode: "XX", global: true },
    ], at, valid);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ country_code: "BR", date: "2026-11-02", local_name: "Finados", natural_key: "nager:BR:2026-11-02:all-souls-day" });
  });

  it("is idempotent: the same holiday from two calls appears once", async () => {
    const ctx: CollectorContext = { now: new Date(at), validCountries: valid, env: () => undefined, sleep: async () => {},
      fetchJson: async () => [{ date: "2026-11-02", name: "All Souls' Day", countryCode: "BR", global: true }] };
    const out = await collectNager(ctx);
    expect(out.dates.filter((d) => d.country_code === "BR")).toHaveLength(1);
  });
});

describe("World Bank parser", () => {
  it("drops aggregates and empty values, keeps the year in the window", () => {
    const json = [{ page: 1 }, [
      { country: { id: "BE" }, date: "2024", value: 95.77 },
      { country: { id: "1A" }, date: "2024", value: 70 },
      { country: { id: "PT" }, date: "2024", value: null },
    ]];
    const rows = parseWorldBank(json, WORLD_BANK_INDICATORS[0], at, valid);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ country_code: "BE", value: 95.77, window_label: "ano 2024", source_type: "observado", natural_key: "wb:IT.NET.USER.ZS:BE:2024" });
  });
});

describe("Wikimedia parser", () => {
  it("skips main pages and namespaces, keeps real articles with a link", () => {
    const json = { items: [{ articles: [
      { article: "Wikipédia:Página_principal", project: "pt.wikipedia", views_ceil: 54800, rank: 1 },
      { article: "Main_Page", project: "en.wikipedia", views_ceil: 34000, rank: 2 },
      { article: "Patrick_Stewart", project: "pt.wikipedia", views_ceil: 19300, rank: 3 },
      { article: "Especial:Pesquisar", project: "pt.wikipedia", views_ceil: 9000, rank: 4 },
    ] }] };
    const rows = parseWikimediaTopPerCountry(json, "BR", "2026-10-30", at);
    expect(rows.map((r) => r.term)).toEqual(["Patrick Stewart"]);
    expect(rows[0]!.source_url).toBe("https://pt.wikipedia.org/wiki/Patrick_Stewart");
    expect(rows[0]!.trend).toBeNull(); // no invented trend without history
  });

  it("records a partial error per country instead of failing the whole run", async () => {
    let n = 0;
    const ctx: CollectorContext = { now: new Date(at), validCountries: valid, env: () => undefined, sleep: async () => {},
      fetchJson: async () => { n++; if (n === 2) throw new RadarFetchError("HTTP 429 em wikimedia.org/x", 429); return { items: [{ articles: [{ article: "A", project: "pt.wikipedia", views_ceil: 1, rank: 5 }] }] }; } };
    const out = await collectWikimedia(ctx);
    expect(out.partialErrors).toHaveLength(1);
    expect(out.signals.length).toBeGreaterThan(0);
  });
});

describe("YouTube collector", () => {
  it("does not call the API without the key", async () => {
    let called = false;
    const out = await collectYouTube({ now: new Date(at), validCountries: valid, env: () => undefined, fetchJson: async () => { called = true; return null; } }, 10000);
    expect(called).toBe(false);
    expect(out.partialErrors[0]).toMatch(/YOUTUBE_API_KEY/);
  });

  it("never spends more quota than what is left", async () => {
    const out = await collectYouTube({ now: new Date(at), validCountries: valid, env: () => "k", fetchJson: async () => ({ items: [] }) }, 3);
    expect(out.quotaUsed).toBe(3);
    expect(out.calls).toBe(3);
  });

  it("parses popular videos", () => {
    const rows = parseYouTubePopular({ items: [{ id: "abc", snippet: { title: "Vídeo", categoryId: "10" }, statistics: { viewCount: "1200" } }] }, "BR", at);
    expect(rows[0]).toMatchObject({ signal_type: "video", value: 1200, natural_key: "yt:BR:abc", source_url: "https://www.youtube.com/watch?v=abc" });
  });
});

describe("redactSecrets", () => {
  it("hides keys and tokens before storing an error", () => {
    expect(redactSecrets("GET https://x.com/v?key=SECRET123&a=1")).toBe("GET https://x.com/v?key=[oculto]&a=1");
    expect(redactSecrets("Authorization: Bearer abc.def")).toBe("Authorization: Bearer [oculto]");
  });
});

describe("short steps for scheduled runs", () => {
  it("runs only the requested slice and says where to continue", async () => {
    const urls: string[] = [];
    const ctx: CollectorContext = { now: new Date(at), validCountries: valid, env: () => undefined, sleep: async () => {}, fetchJson: async (u) => { urls.push(u); return { items: [] }; } };
    const first = await collectWikimedia(ctx, { offset: 0, size: 4 }); // explicit size, independent of STEP_SIZE
    expect(urls).toHaveLength(4);
    expect(first.nextOffset).toBe(4);
    const last = await collectWikimedia(ctx, { offset: 16, size: 4 });
    expect(last.nextOffset).toBeNull();
  });
});


describe("IBGE SIDRA collector", () => {
  it("calls the official keyless API and emits only observed national macro context", async () => {
    const urls: string[] = [];
    const ctx: CollectorContext = {
      now: new Date(at), validCountries: valid, env: () => undefined, sleep: async () => {},
      fetchJson: async (url) => {
        urls.push(url);
        return [
          { D1C: "Nível Territorial (Código)", D1N: "Nível Territorial", V: "Valor", D3C: "Mês (Código)", D3N: "Mês" },
          { D1C: "1", D1N: "Brasil", V: "0.18", D3C: "202610", D3N: "outubro 2026" },
          { D1C: "33", D1N: "Rio de Janeiro", V: "0.22", D3C: "202610", D3N: "outubro 2026" },
        ];
      },
    };
    const out = await collectIbgeSidra(ctx);
    expect(urls).toEqual(["https://apisidra.ibge.gov.br/values/t/1737/n1/all/v/63/p/last%2012"]);
    expect(out.calls).toBe(1);
    expect(out.nextOffset).toBeNull();
    expect(out.signals).toHaveLength(1);
    expect(out.signals[0]).toMatchObject({
      country_code: "BR", value: 0.18, signal_type: "contexto",
      natural_key: "ibge-sidra:1737:63:202610", source_type: "observado",
    });
  });

  it("records empty or malformed responses as partial errors instead of false successful data", async () => {
    const out = await collectIbgeSidra({
      now: new Date(at), validCountries: valid, env: () => undefined, fetchJson: async () => null,
    });
    expect(out.signals).toEqual([]);
    expect(out.partialErrors).toHaveLength(1);
  });
});

describe("Banco Central SGS collector", () => {
  it("collects bounded daily windows across the three configured official series", async () => {
    const urls: string[] = [];
    const ctx: CollectorContext = {
      now: new Date("2026-12-07T20:00:00.000Z"), validCountries: valid, env: () => undefined, sleep: async () => {},
      fetchJson: async (url) => {
        urls.push(url);
        return [{ data: "07/12/2026", valor: "5,4321" }];
      },
    };
    const out = await collectBcbSgs(ctx);
    expect(urls).toHaveLength(3);
    expect(urls[0]).toContain("bcdata.sgs.1/dados?formato=json");
    expect(urls[0]).toContain("dataInicial=07%2F11%2F2026");
    expect(urls[0]).toContain("dataFinal=07%2F12%2F2026");
    expect(out.calls).toBe(3);
    expect(out.signals).toHaveLength(3);
    expect(out.signals[0]).toMatchObject({
      country_code: "BR", value: 5.4321, signal_type: "contexto",
      natural_key: "bcb-sgs:1:2026-12-07", source_type: "observado",
    });
    expect(out.signals[0]?.source_url).toBe(urls[0]);
    expect(out.partialErrors).toEqual([]);
  });

  it("respects scheduled step size and isolates an individual series failure", async () => {
    let calls = 0;
    const ctx: CollectorContext = {
      now: new Date(at), validCountries: valid, env: () => undefined, sleep: async () => {},
      fetchJson: async () => { calls++; throw new RadarFetchError("HTTP 503 em api.bcb.gov.br", 503); },
    };
    const out = await collectBcbSgs(ctx, { offset: 0, size: 1 });
    expect(calls).toBe(1);
    expect(out.nextOffset).toBe(1);
    expect(out.partialErrors).toHaveLength(1);
    expect(out.signals).toEqual([]);
  });
});
