import { describe, expect, it } from "vitest";
import { checkNinjaApiRateLimit, rateLimitHeaders } from "./ninja-api-rate-limit";

describe("NINJA API rate limit", () => {
  it("allows requests up to the configured limit", () => {
    expect(checkNinjaApiRateLimit("test-a-boundary", 2, 1_000)).toMatchObject({ allowed: true, limit: 2, remaining: 1 });
    expect(checkNinjaApiRateLimit("test-a-boundary", 2, 1_001)).toMatchObject({ allowed: true, remaining: 0 });
    expect(checkNinjaApiRateLimit("test-a-boundary", 2, 1_002)).toMatchObject({ allowed: false, remaining: 0 });
  });

  it("resets the bucket after the window", () => {
    expect(checkNinjaApiRateLimit("test-reset-boundary", 1, 2_000).allowed).toBe(true);
    expect(checkNinjaApiRateLimit("test-reset-boundary", 1, 62_000)).toMatchObject({ allowed: true, remaining: 0 });
  });

  it("isolates counters by API key", () => {
    expect(checkNinjaApiRateLimit("test-key-one", 1, 3_000).allowed).toBe(true);
    expect(checkNinjaApiRateLimit("test-key-one", 1, 3_001).allowed).toBe(false);
    expect(checkNinjaApiRateLimit("test-key-two", 1, 3_001).allowed).toBe(true);
  });

  it("normalizes invalid limits to the safe default", () => {
    expect(checkNinjaApiRateLimit("test-invalid-limit", 0, 4_000).limit).toBe(120);
    expect(checkNinjaApiRateLimit("test-invalid-limit-2", -10, 4_000).limit).toBe(120);
    expect(checkNinjaApiRateLimit("test-invalid-limit-3", 1.5, 4_000).limit).toBe(120);
  });

  it("emits standard rate-limit headers and retry-after when blocked", () => {
    const first = checkNinjaApiRateLimit("test-headers-boundary", 1, 10_000);
    expect(rateLimitHeaders(first)).toMatchObject({ "x-ratelimit-limit": "1", "x-ratelimit-remaining": "0" });
    const blocked = checkNinjaApiRateLimit("test-headers-boundary", 1, 10_001);
    expect(blocked.allowed).toBe(false);
    expect(rateLimitHeaders(blocked)["retry-after"]).toBeTruthy();
  });
});
