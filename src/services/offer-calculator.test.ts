import { describe, expect, it } from "vitest";
import { calculateOffer, parseMoney, parsePercent } from "./offer-calculator";
const base = { feePercentBp: null, feeFixedCents: null, cpaCents: null, upsell: null };
describe("calculadora de funil", () => {
  it("exemplo: R$ 33,95 exato", () => {
    const r = calculateOffer({ ...base, frontCents: 2790, bumps: [{ name: "b1", priceCents: 990, rateBp: 3500 }, { name: "b2", priceCents: 1290, rateBp: 2000 }] });
    expect(r.ok && r.ticketCents).toBe(3395);
  });
  it("taxa 0% e 100%", () => {
    expect((calculateOffer({ ...base, frontCents: 1000, bumps: [{ name: "", priceCents: 500, rateBp: 0 }] }) as any).ticketCents).toBe(1000);
    expect((calculateOffer({ ...base, frontCents: 1000, bumps: [{ name: "", priceCents: 500, rateBp: 10000 }] }) as any).ticketCents).toBe(1500);
  });
  it("vírgula, ponto, negativo, vazio, grandes", () => {
    expect(parseMoney("27,90")).toBe(2790); expect(parseMoney("27.90")).toBe(2790); expect(parseMoney("1.234,50")).toBe(123450);
    expect(parseMoney("-5")).toBeNaN(); expect(parseMoney("")).toBeNull(); expect(parsePercent("35,5")).toBe(3550);
    expect(calculateOffer({ ...base, frontCents: -1, bumps: [] }).ok).toBe(false);
    const e = calculateOffer({ ...base, frontCents: null, bumps: [] }); expect(e.ok).toBe(false); expect(e.missing).toContain("preço do front-end");
    expect((calculateOffer({ ...base, frontCents: 99_999_999, bumps: [] }) as any).ticketCents).toBe(99_999_999);
  });
  it("líquido, lucro, CPA de equilíbrio, ROAS e simulação conferidos à mão", () => {
    // ticket 3395; taxa 10% + R$1,00 → 3395 − 339,45 − 100 = 2955,55 → 2956; CPA 2000 → lucro 956; ROAS 3395/2000=1,70
    const r = calculateOffer({ frontCents: 2790, bumps: [{ name: "b1", priceCents: 990, rateBp: 3500 }, { name: "b2", priceCents: 1290, rateBp: 2000 }], upsell: null, feePercentBp: 1000, feeFixedCents: 100, cpaCents: 2000 });
    if (!r.ok) throw new Error();
    expect(r.netCents).toBe(2956); expect(r.profitCents).toBe(956); expect(r.breakEvenCpaCents).toBe(2956); expect(r.minRoas).toBe(1.7);
    // metade das taxas: 2790 + 173,25 + 129 = 3092,25 → 3092
    expect(r.simulations[0]!.ticketCents).toBe(3092);
  });
  it("avisos", () => {
    const r = calculateOffer({ frontCents: 1000, bumps: [{ name: "x", priceCents: 500, rateBp: 4500 }], upsell: { name: "u", priceCents: 4000, rateBp: 1000 }, feePercentBp: 0, feeFixedCents: 0, cpaCents: 1000 });
    if (!r.ok) throw new Error(); expect(r.warnings).toHaveLength(3);
  });
});
