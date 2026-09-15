import { describe, expect, it } from "vitest";
import { buildIdempotencyKey, sameIdempotentRequest } from "./ninja-api-idempotency";

describe("API idempotency", () => {
  it("scopes client keys to a project", () => expect(buildIdempotencyKey("p1", " abc ")).toBe("p1:abc"));
  it("detects request replay mismatch", () => {
    const record = { key: "p1:k", projectId: "p1", requestHash: "h1", responseStatus: 202, responseBody: "{}", createdAt: "2026-09-14T00:00:00Z" };
    expect(sameIdempotentRequest(record, "h1")).toBe(true);
    expect(sameIdempotentRequest(record, "h2")).toBe(false);
  });
});
