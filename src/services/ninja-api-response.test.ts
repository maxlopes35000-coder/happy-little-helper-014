import { describe, expect, it } from "vitest";
import { fail, ok, statusForError } from "./ninja-api-response";

describe("NINJA API response contract", () => {
  it("wraps successful data with versioned metadata and request id", () => {
    const response = ok({ value: 1 }, "req-1", "2026-09-17T00:00:00.000Z");
    expect(response).toMatchObject({
      data: { value: 1 },
      requestId: "req-1",
      meta: { requestId: "req-1", version: "v1", observedAt: "2026-09-17T00:00:00.000Z" },
    });
  });

  it("maps errors to stable HTTP statuses", () => {
    const response = fail("RATE_LIMITED", "Too many requests", "req-2", undefined, "2026-09-17T00:00:00.000Z");
    expect(response).toMatchObject({
      error: { code: "RATE_LIMITED", message: "Too many requests", requestId: "req-2" },
      requestId: "req-2",
      meta: { requestId: "req-2", version: "v1", observedAt: "2026-09-17T00:00:00.000Z" },
    });
    expect(statusForError("RATE_LIMITED")).toBe(429);
    expect(statusForError("UNAUTHORIZED")).toBe(401);
  });
});
