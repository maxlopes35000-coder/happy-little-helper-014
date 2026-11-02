import { describe, expect, it } from "vitest";
import { collectGoogleTrendsRss, parseApproxTraffic, parseGoogleTrendsRss, type FetchJson } from "./collectors";

const now = new Date("2026-11-02T21:00:00Z");
const xml = `<?xml version="1.0"?><rss><channel><title>Daily Search Trends</title>
<item><title>air fryer &amp; forno</title><ht:approx_traffic>20,000+</ht:approx_traffic><pubDate>Mon, 2 Nov 2026 13:00:00 -0800</pubDate>
<ht:news_item><ht:news_item_title>Promoção de air fryer</ht:news_item_title></ht:news_item></item>
<item><title></title></item>
<item><title>ceara</title><ht:approx_traffic>1000+</ht:approx_traffic></item>
</channel></rss>`;

describe("Google Trends — Em alta agora", () => {
  it("lê a faixa mínima do Google sem inventar volume", () => {
    expect(parseApproxTraffic("20,000+")).toBe(20000);
    expect(parseApproxTraffic(null)).toBeNull();
  });

  it("converte o feed em sinais de busca em alta, com fonte e chave única por dia", () => {
    const rows = parseGoogleTrendsRss(xml, "BR", now.toISOString());
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ signal_type: "busca", trend: "alta", term: "air fryer & forno", value: 20000, country_code: "BR", source_type: "observado", natural_key: "gtr:BR:2026-11-02:air-fryer-forno" });
    expect(rows[0]!.source_url).toContain("trends.google.com/trends/explore?geo=BR");
    expect(rows[1]!.value).toBe(1000);
  });

  it("resposta que não é feed não vira dado", () => {
    expect(parseGoogleTrendsRss("<html>erro</html>", "BR", now.toISOString())).toEqual([]);
    expect(parseGoogleTrendsRss(null, "BR", now.toISOString())).toEqual([]);
  });

  it("pede o feed como texto, só para países conhecidos, e respeita o passo", async () => {
    const urls: string[] = [];
    const fetchJson: FetchJson = async (url, init) => { urls.push(url); expect(init?.as).toBe("text"); return xml; };
    const out = await collectGoogleTrendsRss({ fetchJson, now, validCountries: new Set(["BR", "PT", "US"]), env: () => undefined, sleep: async () => {} }, { offset: 0, size: 2 });
    expect(urls).toEqual(["https://trends.google.com/trending/rss?geo=BR", "https://trends.google.com/trending/rss?geo=PT"]);
    expect(out.nextOffset).toBe(2);
    expect(out.signals).toHaveLength(4);
  });
});
