import { describe, expect, it } from "vitest";
import { eventInputSchema, fail, ok } from "./ninja-public-api-contract";

describe("public API contract", () => {
  it("validates canonical event input", () => {
    const parsed = eventInputSchema.safeParse({
      projectId: "p1", eventId: "e1", eventName: "purchase", occurredAt: "2026-09-14T00:00:00.000Z",
      valueCents: 1990, currency: "BRL",
    });
    expect(parsed.success).toBe(true);
  });
  it("provides stable envelopes", () => {
    expect(ok({ value: 1 }, "req_1").meta.version).toBe("v1");
    expect(fail("UNAUTHORIZED", "No", "req_2").error?.code).toBe("UNAUTHORIZED");
  });
});
