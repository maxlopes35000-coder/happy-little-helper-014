import { describe, expect, it } from "vitest";
import { RadarFetchError, collectBcbContext, collectIbgePopulation, collectGdeltNews, collectNager, collectWikimedia, collectYouTube, parseGdeltNews, parseNagerHolidays, parseWikimediaTopPerCountry, parseWorldBank, parseYouTubePopular, redactSecrets, WORLD_BANK_INDICATORS, type CollectorContext } from "./collectors";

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

describe("IBGE SIDRA population collector", () => {
  it("collects municipal population estimates as estimated context, never demand", async () => {
    const urls: string[] = [];
    const ctx: CollectorContext = {
      now: new Date(at), validCountries: valid, env: () => undefined, sleep: async () => {},
      fetchJson: async (url) => {
        urls.push(url);
        return [
          ["Município (Código)", "Município", "Ano", "Variável", "Valor"],
          ["5106752", "Pontes e Lacerda - MT", "2026", "População residente estimada", "48.000"],
        ];
      },
    };
    const out = await collectIbgePopulation(ctx);
    expect(urls).toHaveLength(1);
    expect(urls[0]).toContain("/n6/all/v/9324/p/last%201");
    expect(out.signals).toHaveLength(1);
    expect(out.signals[0]).toMatchObject({
      signal_type: "contexto", country_code: "BR", value: 48000, unit: "pessoas",
      source_type: "estimado", natural_key: "ibge:sidra:6579:9324:5106752:2026",
    });
    expect(out.signals[0]!.methodology).toMatch(/não representa demanda nem vendas/);
  });
});

describe("BCB SGS context collector", () => {
  it("collects only the configured official macro series and preserves each reference date", async () => {
    const urls: string[] = [];
    const ctx: CollectorContext = {
      now: new Date(at), validCountries: valid, env: () => undefined, sleep: async () => {},
      fetchJson: async (url) => {
        urls.push(url);
        const value = url.includes("bcdata.sgs.1/") ? "5,40" : "0,50";
        return [{ data: "30/10/2026", valor: value }];
      },
    };
    const out = await collectBcbContext(ctx);
    expect(urls).toHaveLength(3);
    expect(out.signals).toHaveLength(3);
    expect(out.signals.every((row) => row.signal_type === "contexto" && row.source_type === "observado")).toBe(true);
    expect(out.signals.map((row) => row.natural_key)).toContain("bcb:sgs:1:2026-10-30");
    expect(out.signals.every((row) => row.methodology.includes("não representa demanda ou vendas"))).toBe(true);
  });

  it("does not call the Banco Central API when BR is absent from the Radar country registry", async () => {
    let called = false;
    const ctx: CollectorContext = {
      now: new Date(at), validCountries: new Set(["US"]), env: () => undefined, sleep: async () => {},
      fetchJson: async () => { called = true; return []; },
    };
    const out = await collectBcbContext(ctx);
    expect(called).toBe(false);
    expect(out.signals).toEqual([]);
    expect(out.partialErrors[0]).toMatch(/BR não está cadastrado/);
  });

  it("supports scheduled slices without exceeding the requested call count", async () => {
    const urls: string[] = [];
    const ctx: CollectorContext = {
      now: new Date(at), validCountries: valid, env: () => undefined, sleep: async () => {},
      fetchJson: async (url) => { urls.push(url); return [{ data: "30/10/2026", valor: "1,2" }]; },
    };
    const out = await collectBcbContext(ctx, { offset: 0, size: 1 });
    expect(urls).toHaveLength(1);
    expect(out.nextOffset).toBe(1);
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


describe("GDELT news context collector", () => {
  it("accepts HTTPS articles only and never turns news into demand metrics", () => {
    const rows = parseGdeltNews({ articles: [
      { title: "Retail market update", url: "https://news.example/story?id=1", domain: "news.example", seendate: "20261130T090000Z", sourcecountry: "Brazil" },
      { title: "Unsafe URL", url: "http://news.example/story" },
      { title: "Missing URL" },
      { title: "Duplicate", url: "https://news.example/story?id=1" },
    ] }, at);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ signal_type: "contexto", country_code: null, value: null, trend: null, confidence: "baixa", source_type: "observado", source_url: "https://news.example/story?id=1" });
    expect(rows[0]!.methodology).toMatch(/não mede demanda de produto nem vendas/);
  });

  it("treats malformed or rate-limit text responses as empty, not fabricated rows", () => {
    expect(parseGdeltNews("Please limit requests to one every 5 seconds", at)).toEqual([]);
    expect(parseGdeltNews({ articles: [{ title: "Bad URL", url: "javascript:alert(1)" }] }, at)).toEqual([]);
  });

  it("makes exactly one request in a scheduled slice and records failures", async () => {
    const urls: string[] = [];
    const ctx: CollectorContext = { now: new Date(at), validCountries: valid, env: () => undefined, sleep: async () => {}, fetchJson: async (url) => { urls.push(url); return { articles: [{ title: "E-commerce", url: "https://news.example/ecom" }] }; } };
    const out = await collectGdeltNews(ctx, { offset: 0, size: 1 });
    expect(urls).toHaveLength(1);
    expect(urls[0]).toContain("timespan=24h");
    expect(out.signals).toHaveLength(1);
    expect(out.nextOffset).toBeNull();
  });
});
