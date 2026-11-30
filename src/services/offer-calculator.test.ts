import { describe, expect, it } from "vitest";
import { calculateOffer, parseMoney, parsePercent } from "./offer-calculator";
const base = { feePercentBp: null, feeFixedCents: null, cpaCents: null, upsell: null };\nfunction ticketCents(input: Parameters<typeof calculateOffer>[0]): number {\n  const result = calculateOffer(input);\n  if (!result.ok) throw new Error("Expected a valid offer calculation");\n  return result.ticketCents;\n}
describe("calculadora de funil", () => {
  it("exemplo: R$ 33,95 exato", () => {
    const r = calculateOffer({ ...base, frontCents: 2790, bumps: [{ name: "b1", priceCents: 990, rateBp: 3500 }, { name: "b2", priceCents: 1290, rateBp: 2000 }] });
    expect(ticketCents({ ...base, frontCents: 2790, bumps: [{ name: "b1", priceCents: 990, rateBp: 3500 }, { name: "b2", priceCents: 1290, rateBp: 2000 }] })).toBe(3395);
  });
  it("taxa 0% e 100%", () => {
    expect(ticketCents({ ...base, frontCents: 1000, bumps: [{ name: "", priceCents: 500, rateBp: 0 }] })).toBe(1000);
    expect(ticketCents({ ...base, frontCents: 1000, bumps: [{ name: "", priceCents: 500, rateBp: 10000 }] })).toBe(1500);
  });
  it("vírgula, ponto, negativo, vazio, grandes", () => {
    expect(parseMoney("27,90")).toBe(2790); expect(parseMoney("27.90")).toBe(2790); expect(parseMoney("1.234,50")).toBe(123450);
    expect(parseMoney("-5")).toBeNaN(); expect(parseMoney("")).toBeNull(); expect(parsePercent("35,5")).toBe(3550);
    expect(calculateOffer({ ...base, frontCents: -1, bumps: [] }).ok).toBe(false);
    const e = calculateOffer({ ...base, frontCents: null, bumps: [] }); expect(e.ok).toBe(false); expect(e.missing).toContain("preço do front-end");
    expect(ticketCents({ ...base, frontCents: 99_999_999, bumps: [] })).toBe(99_999_999);
  });
  it("líquido, lucro, CPA de equilíbrio, ROAS e simulação conferidos à mão", () => {
    // ticket exato 3394,5; −10% (339,45) −100 = 2955,05 → 2955; CPA 2000 → lucro 955; ROAS 3395/2000=1,70
    const r = calculateOffer({ frontCents: 2790, bumps: [{ name: "b1", priceCents: 990, rateBp: 3500 }, { name: "b2", priceCents: 1290, rateBp: 2000 }], upsell: null, feePercentBp: 1000, feeFixedCents: 100, cpaCents: 2000 });
    if (!r.ok) throw new Error();
    expect(r.netCents).toBe(2955); expect(r.profitCents).toBe(955); expect(r.breakEvenCpaCents).toBe(2955); expect(r.minRoas).toBe(1.7);
    // metade das taxas: 2790 + 173,25 + 129 = 3092,25 → 3092
    expect(r.simulations[0]!.ticketCents).toBe(3092);
  });
  it("avisos", () => {
    const r = calculateOffer({ frontCents: 1000, bumps: [{ name: "x", priceCents: 500, rateBp: 4500 }], upsell: { name: "u", priceCents: 4000, rateBp: 1000 }, feePercentBp: 0, feeFixedCents: 0, cpaCents: 1000 });
    if (!r.ok) throw new Error(); expect(r.warnings).toHaveLength(3);
  });
});
