import { describe, it, expect } from "vitest";
import { evidenceLevel, trafficLight, trendScore } from "./evidence-light";

const none = { ownSaleObserved: false, officialRankRising: false, adsOver30Days: false, demandGrowing: false, hasKeywordDemand: false, hasAds: false, hasAttentionOrManual: false };

describe("régua de evidência", () => {
  it("venda própria = 5", () => expect(evidenceLevel({ ...none, ownSaleObserved: true }).level).toBe(5));
  it("anúncios >30 dias + procura = 3", () => expect(evidenceLevel({ ...none, adsOver30Days: true, demandGrowing: true }).level).toBe(3));
  it("só procura = 2 e fraca", () => { const r = evidenceLevel({ ...none, hasKeywordDemand: true }); expect(r.level).toBe(2); expect(r.weak).toBe(true); });
});

describe("semáforo", () => {
  it("verde a partir de 65", () => expect(trafficLight({ procura: 65, tendencia: 65, concorrencia: 65, custo: 65, concordancia: 65 }).color).toBe("verde"));
  it("vermelho abaixo de 40", () => expect(trafficLight({ procura: 39, tendencia: 39, concorrencia: 39, custo: 39, concordancia: 39 }).color).toBe("vermelho"));
  it("cinza se faltar mais de 40% do peso", () => expect(trafficLight({ procura: 100, custo: 100, concordancia: 100 }).color).toBe("cinza"));
  it("renormaliza faltando 40%", () => expect(trafficLight({ procura: 100, tendencia: 100, custo: 100, concorrencia: null }).color).toBe("verde"));
  it("tendência +15% é boa, -16% ruim", () => { expect(trendScore(15)).toBe(100); expect(trendScore(-16)).toBe(0); });
});

import { rankTrending } from "./evidence-light";
describe("em alta agora", () => {
  const base = { title: "x", product_kind: "info" as const, country_code: "BR", price: null, currency: null, created_at: "2026-01-01", updated_at: "2026-01-01" };
  it("observado com sinal vem antes de manual", () => {
    const r = rankTrending([{ ...base, id: "m", origin: "MANUAL", sales_signal: null }, { ...base, id: "o", origin: "OBSERVED", sales_signal: 5 }]);
    expect(r[0]!.id).toBe("o"); expect(r[1]!.evidence.level).toBe(1);
  });
  it("sem critérios o semáforo fica cinza", () => expect(rankTrending([{ ...base, id: "m", origin: "MANUAL", sales_signal: null }])[0]!.light.color).toBe("cinza"));
});
