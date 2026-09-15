import { describe, expect, it } from "vitest";
import { checkNinjaApiRateLimit, rateLimitHeaders } from "./ninja-api-rate-limit";

describe("NINJA API rate limit", () => {
  it("allows requests up to the configured limit", () => {
    expect(checkNinjaApiRateLimit("test-a", 2, 1_000)).toMatchObject({ allowed: true, limit: 2, remaining: 1 });
    expect(checkNinjaApiRateLimit("test-a", 2, 1_001)).toMatchObject({ allowed: true, remaining: 0 });
    expect(checkNinjaApiRateLimit("test-a", 2, 1_002).allowed).toBe(false);
  });
  it("resets the bucket after the window", () => {
    expect(checkNinjaApiRateLimit("test-reset", 1, 2_000).allowed).toBe(true);
    expect(checkNinjaApiRateLimit("test-reset", 1, 62_000)).toMatchObject({ allowed: true, remaining: 0 });
  });
  it("emits standard rate-limit headers", () => {
    const decision = checkNinjaApiRateLimit("test-headers", 5, 10_000);
    expect(rateLimitHeaders(decision)).toMatchObject({ "x-ratelimit-limit": "5", "x-ratelimit-remaining": "4" });
  });
});
