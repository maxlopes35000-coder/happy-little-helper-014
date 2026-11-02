import { describe, expect, it } from "vitest";
import { canMessage, crmErrorMessage, filterContacts, normalizeTags, summarizePurchases, validateContact, type ContactOrder, type ContactRow } from "./crm-contacts";

const order = (p: Partial<ContactOrder>): ContactOrder => ({ id: "o", customer_id: "c1", status: "paid", amount_cents: 1000, currency: "BRL", data_kind: "OBSERVED", created_at: "2026-10-01T00:00:00Z", paid_at: null, ...p });
const contact = (p: Partial<ContactRow>): ContactRow => ({ id: "c1", name: "Ana", email: "ana@x.com", phone: null, stage: "lead", tags: [], notes: null, consent_status: "unknown", consent_source: null, consent_at: null, entry_mode: "MANUAL", first_source: null, created_at: "", updated_at: "", ...p });

describe("summarizePurchases", () => {
  it("is a customer only with an OBSERVED paid order", () => {
    expect(summarizePurchases([order({ status: "pending" })]).isCustomer).toBe(false);
    expect(summarizePurchases([order({ data_kind: "DEMO" })]).isCustomer).toBe(false);
    expect(summarizePurchases([order({})]).isCustomer).toBe(true);
  });
  it("sums per currency without converting", () => {
    const s = summarizePurchases([order({ amount_cents: 1000 }), order({ amount_cents: 500, currency: "usd" }), order({ amount_cents: 200 })]);
    expect(s.totals).toEqual({ BRL: 1200, USD: 500 });
    expect(s.paidOrders).toBe(3);
  });
  it("counts refunds apart and keeps them out of the total", () => {
    const s = summarizePurchases([order({ status: "refunded", amount_cents: 9999 }), order({ amount_cents: 100 })]);
    expect(s.refundedOrders).toBe(1);
    expect(s.totals).toEqual({ BRL: 100 });
  });
});

describe("contact rules", () => {
  it("only granted consent allows messages", () => {
    expect(canMessage({ consent_status: "unknown" })).toBe(false);
    expect(canMessage({ consent_status: "revoked" })).toBe(false);
    expect(canMessage({ consent_status: "granted" })).toBe(true);
  });
  it("granted consent requires where it was given", () => {
    const base = { name: "Ana", email: "", phone: "", notes: "", consentStatus: "granted" as const, consentSource: "" };
    expect(validateContact(base).consentSource).toBeTruthy();
    expect(validateContact({ ...base, consentSource: "formulário do site" }).consentSource).toBeUndefined();
  });
  it("needs a name or an e-mail, and a valid e-mail", () => {
    const base = { name: "", email: "", phone: "", notes: "", consentStatus: "unknown" as const, consentSource: "" };
    expect(validateContact(base).name).toBeTruthy();
    expect(validateContact({ ...base, email: "x@" }).email).toBeTruthy();
    expect(validateContact({ ...base, email: "x@y.com" })).toEqual({});
  });
  it("normalizes tags: trimmed, lowercase, unique, max 20", () => {
    expect(normalizeTags("VIP, Curso A ,vip,")).toEqual(["vip", "curso a"]);
    expect(normalizeTags(Array.from({ length: 30 }, (_, i) => `t${i}`))).toHaveLength(20);
  });
  it("filters by customers and consent", () => {
    const list = [contact({ id: "a", consent_status: "granted" }), contact({ id: "b" })];
    const sums = new Map([["b", summarizePurchases([order({ customer_id: "b" })])]]);
    expect(filterContacts(list, sums, { onlyCustomers: true }).map((c) => c.id)).toEqual(["b"]);
    expect(filterContacts(list, sums, { onlyMessageable: true }).map((c) => c.id)).toEqual(["a"]);
  });
  it("maps database refusals to safe messages", () => {
    expect(crmErrorMessage({ code: "23505", message: "dup" })).toMatch(/Já existe/);
    expect(crmErrorMessage({ message: "consent_source_required" })).toMatch(/aceitou/);
  });
});
