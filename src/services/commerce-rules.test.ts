import { describe, expect, it } from "vitest";
import { calculateTax, resolveFxRate, resolveShippingRule } from "./commerce-rules";

describe("commerce rules", () => {
  it("returns no shipping when no persisted rule matches", () => {
    expect(resolveShippingRule([], {countryCode:"BR",weightGrams:100,orderCents:1000})).toBeNull();
  });
  it("resolves shipping from configured dimensions", () => {
    expect(resolveShippingRule([{id:"s",countryCode:"BR",method:"PAC",minWeightGrams:0,maxWeightGrams:1000,minOrderCents:0,currency:"BRL",priceCents:1200,active:true}], {countryCode:"BR",weightGrams:100,orderCents:1000})?.priceCents).toBe(1200);
  });
  it("does not invent tax without a rule", () => {
    expect(calculateTax(null,10000)).toBeNull();
  });
  it("calculates tax from configured source", () => {
    expect(calculateTax({id:"t",countryCode:"BR",rateBps:1000,minOrderCents:0,validFrom:"2026-01-01",sourceNote:"Configuração do vendedor",active:true},10000)).toEqual({taxCents:1000,source:"Configuração do vendedor",ruleId:"t"});
  });
  it("fails FX closed when no rate exists", () => {
    expect(resolveFxRate([], "USD", "BRL")).toBeNull();
  });
  it("never uses an invented FX rate", () => {
    expect(resolveFxRate([{id:"fx",baseCurrency:"USD",quoteCurrency:"BRL",rate:5.2,source:"fonte-real",observedAt:"2026-10-04T00:00:00Z"}],"USD","BRL")?.rate).toBe(5.2);
  });
});
