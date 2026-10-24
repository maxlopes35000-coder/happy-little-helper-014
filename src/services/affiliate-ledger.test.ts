import { describe, expect, it } from "vitest";
import { buildReferralLink, daysUntilEligible, readyToRelease, summarize, validateAffiliateCode, validateCommission, type Conversion } from "./affiliate-ledger";

const conv = (over: Partial<Conversion> = {}): Conversion => ({
  id: "c1", affiliateId: "a1", orderId: "o1", commissionCents: 1_000, currency: "BRL", status: "pending",
  eligibleAt: null, approvedAt: null, paidAt: null, payoutReference: null, reversedReason: null, createdAt: "2026-10-01T00:00:00Z", ...over,
});
const now = new Date("2026-10-24T12:00:00Z");

describe("carteira de afiliados", () => {
  it("sums by status and never mixes currencies", () => {
    const { byCurrency, byAffiliate } = summarize([
      conv(), conv({ id: "c2", status: "approved", commissionCents: 2_000 }), conv({ id: "c3", status: "paid", commissionCents: 500 }),
      conv({ id: "c4", status: "cancelled", commissionCents: 700 }), conv({ id: "c5", currency: "USD", commissionCents: 300 }),
    ]);
    expect(byCurrency.get("BRL")).toEqual({ pending: 1_000, approved: 2_000, paid: 500, reversed: 700, count: 4 });
    expect(byCurrency.get("USD")?.pending).toBe(300);
    expect(byAffiliate.get("a1")?.get("BRL")?.approved).toBe(2_000);
  });

  it("pending commission waits for the anti-refund window", () => {
    expect(daysUntilEligible(conv({ eligibleAt: "2026-10-27T12:00:00Z" }), now)).toBe(3);
    expect(daysUntilEligible(conv({ eligibleAt: "2026-10-24T11:00:00Z" }), now)).toBe(0);
    expect(daysUntilEligible(conv({ eligibleAt: null }), now)).toBeNull();
    expect(daysUntilEligible(conv({ status: "approved", eligibleAt: "2026-10-01T00:00:00Z" }), now)).toBeNull();
    expect(readyToRelease([conv({ eligibleAt: "2026-10-20T00:00:00Z" }), conv({ eligibleAt: "2026-11-20T00:00:00Z" })], now)).toBe(1);
  });

  it("validates code and commission", () => {
    expect(validateAffiliateCode("MARIA10")).toBeNull();
    expect(validateAffiliateCode("ab")).toBeTruthy();
    expect(validateAffiliateCode("com espaço")).toBeTruthy();
    expect(validateCommission("percentage", 30)).toBeNull();
    expect(validateCommission("percentage", 0)).toBeTruthy();
    expect(validateCommission("percentage", 101)).toBeTruthy();
    expect(validateCommission("fixed", 1_500)).toBeNull();
    expect(validateCommission("fixed", 0)).toBeTruthy();
  });

  it("referral link adds ref to an https page only", () => {
    expect(buildReferralLink("https://loja.com/curso?x=1", "maria10")).toBe("https://loja.com/curso?x=1&ref=MARIA10");
    expect(buildReferralLink("http://loja.com", "MARIA10")).toBeNull();
    expect(buildReferralLink("não é link", "MARIA10")).toBeNull();
  });
});
