import { describe, expect, it } from "vitest";
import { buildIdempotencyKey, decideIdempotency, sameIdempotentRequest } from "./ninja-api-idempotency";

describe("API idempotency", () => {
  it("scopes client keys to a project", () => expect(buildIdempotencyKey("p1", " abc ")).toBe("p1:abc"));

  it("rejects empty identity components", () => {
    expect(() => buildIdempotencyKey("", "abc")).toThrow();
    expect(() => buildIdempotencyKey("p1", " ")).toThrow();
  });

  it("detects request replay mismatch", () => {
    const record = { key: "p1:k", projectId: "p1", requestHash: "h1", responseStatus: 202, responseBody: "{}", createdAt: "2026-09-14T00:00:00Z" };
    expect(sameIdempotentRequest(record, "h1")).toBe(true);
    expect(sameIdempotentRequest(record, "h2")).toBe(false);
  });

  it("distinguishes first request, safe replay and conflicting reuse", () => {
    const record = { key: "p1:k", projectId: "p1", requestHash: "h1", responseStatus: 201, responseBody: "{\"ok\":true}", createdAt: "2026-09-14T00:00:00Z" };
    expect(decideIdempotency("p1", "k", "h1")).toEqual({ kind: "new", key: "p1:k" });
    expect(decideIdempotency("p1", "k", "h1", record)).toEqual({ kind: "replay", record });
    expect(decideIdempotency("p1", "k", "h2", record)).toEqual({ kind: "conflict", record });
  });
});
