import { describe, expect, it } from "vitest";
import { fail, ok, statusForError } from "./ninja-api-response";

describe("NINJA API response contract", () => {
  it("wraps successful data with request id", () => {
    expect(ok({ value: 1 }, "req-1")).toEqual({ data: { value: 1 }, requestId: "req-1" });
  });

  it("maps errors to stable HTTP statuses", () => {
    expect(fail("RATE_LIMITED", "Too many requests", "req-2")).toEqual({
      error: { code: "RATE_LIMITED", message: "Too many requests", requestId: "req-2" },
    });
    expect(statusForError("RATE_LIMITED")).toBe(429);
    expect(statusForError("UNAUTHORIZED")).toBe(401);
  });
});
