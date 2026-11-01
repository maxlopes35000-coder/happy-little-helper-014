import { describe, expect, it } from "vitest";
import { buildOriginReport, buildUtmLink, UTM_PRESETS, type OriginOrder } from "./sales-origin";

const o = (over: Partial<OriginOrder> = {}): OriginOrder => ({ status: "paid", amount_cents: 10000, fee_cents: 500, currency: "BRL", data_kind: "OBSERVED", campaign_id: null, utm_source: null, utm_medium: null, utm_campaign: null, utm_content: null, utm_term: null, ...over });

describe("Origem das vendas", () => {
  it("agrupa por fonte ignorando maiúsculas e deixa 'sem origem' por último", () => {
    const r = buildOriginReport({ level: "source", campaigns: [], spend: [], orders: [o({ utm_source: "Facebook" }), o({ utm_source: "facebook" }), o({}), o({ utm_source: "google", amount_cents: 50000 })] });
    expect(r.rows.map((x) => [x.label, x.paid])).toEqual([["google", 1], ["Facebook", 2], ["Sem origem registrada", 1]]);
    expect(r.totals).toEqual({ paid: 4, revenueCents: 80000, withOrigin: 3, withoutOrigin: 1 });
  });

  it("no nível campanha usa a campanha cadastrada e soma o investimento do período", () => {
    const r = buildOriginReport({
      level: "campaign",
      campaigns: [{ id: "c1", name: "Black Friday", channel: "meta" }],
      spend: [{ campaign_id: "c1", spend_cents: 4000 }, { campaign_id: "c1", spend_cents: 6000 }],
      orders: [o({ campaign_id: "c1" }), o({ campaign_id: "c1" }), o({ utm_campaign: "Teste" })],
    });
    const bf = r.rows.find((x) => x.label === "Black Friday")!;
    expect(bf.spendCents).toBe(10000);
    expect(bf.roas).toBe(2);
    expect(bf.resultCents).toBe(20000 - 1000 - 10000);
    const utm = r.rows.find((x) => x.label === "Teste")!;
    expect(utm.spendCents).toBeNull();
    expect(utm.roas).toBeNull();
    expect(utm.hint).toBe("só pelo link (UTM)");
  });

  it("outros níveis nunca mostram investimento", () => {
    const r = buildOriginReport({ level: "content", campaigns: [], spend: [{ campaign_id: "c1", spend_cents: 999 }], orders: [o({ campaign_id: "c1", utm_content: "video-1" })] });
    expect(r.rows[0].spendCents).toBeNull();
  });

  it("vendas em outra moeda e demonstrações ficam de fora com aviso", () => {
    const r = buildOriginReport({ level: "source", campaigns: [], spend: [], orders: [o({ utm_source: "a" }), o({ utm_source: "a" }), o({ utm_source: "b", currency: "USD" }), o({ utm_source: "c", data_kind: "DEMO" })] });
    expect(r.currency).toBe("BRL");
    expect(r.totals.paid).toBe(2);
    expect(r.warnings.join(" ")).toContain("outra moeda");
    expect(r.warnings.join(" ")).toContain("demonstração");
  });

  it("conta reembolsos e pendentes sem somar na receita", () => {
    const r = buildOriginReport({ level: "source", campaigns: [], spend: [], orders: [o({ utm_source: "a" }), o({ utm_source: "a", status: "refunded" }), o({ utm_source: "a", status: "pending" })] });
    expect(r.rows[0]).toMatchObject({ paid: 1, refunds: 1, pending: 1, revenueCents: 10000 });
  });

  it("avisa quando metade ou mais das vendas chega sem origem", () => {
    const r = buildOriginReport({ level: "source", campaigns: [], spend: [], orders: [o({}), o({ utm_source: "a" })] });
    expect(r.warnings.join(" ")).toContain("sem origem");
  });
});

describe("Gerador de link com UTM", () => {
  it("monta o link e mantém os parâmetros da página", () => {
    const r = buildUtmLink("https://loja.com/oferta?x=1", { utm_source: "instagram", utm_campaign: "lançamento maio" });
    expect(r).toEqual({ ok: true, url: "https://loja.com/oferta?x=1&utm_source=instagram&utm_campaign=lan%C3%A7amento+maio" });
  });

  it("mantém legíveis os parâmetros dinâmicos da plataforma", () => {
    const r = buildUtmLink("https://loja.com", UTM_PRESETS.meta.params);
    expect(r.ok && r.url).toContain("utm_campaign={{campaign.name}}");
  });

  it("recusa endereço inválido ou sem fonte", () => {
    expect(buildUtmLink("loja.com", { utm_source: "a" }).ok).toBe(false);
    expect(buildUtmLink("javascript:alert(1)", { utm_source: "a" }).ok).toBe(false);
    expect(buildUtmLink("https://loja.com", { utm_source: " " }).ok).toBe(false);
  });
});
