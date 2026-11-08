import { describe, expect, it } from "vitest";
import { parseZypherBalance } from "./zypher-balance";

describe("parseZypherBalance", () => {
  it("keeps available and blocked separate", () => {
    const r = parseZypherBalance({ ok: true, balances: { BRL: { available: 1530.75, blocked: 200 } }, updated_at: "2026-07-24 12:00:00" });
    expect(r?.rows).toEqual([{ currency: "BRL", available: 1530.75, blocked: 200 }]);
  });
  it("rejects a failed or malformed answer instead of showing zero", () => {
    expect(parseZypherBalance({ ok: false })).toBeNull();
    expect(parseZypherBalance({ ok: true, balances: { BRL: { available: "x" } } })).toBeNull();
  });
});
