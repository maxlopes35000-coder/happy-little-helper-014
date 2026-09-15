import { describe, expect, it } from "vitest";
import { originAllowed, requestBodyWithinLimit, securityConfigFromEnv } from "./ninja-request-security";

describe("ninja request security", () => {
  it("rejects payloads above the configured byte limit", () => {
    expect(requestBodyWithinLimit("12345", 5)).toBe(true);
    expect(requestBodyWithinLimit("123456", 5)).toBe(false);
  });

  it("fails closed for origins when an allowlist is configured", () => {
    expect(originAllowed("https://app.example.com", ["https://app.example.com"])).toBe(true);
    expect(originAllowed("https://evil.example.com", ["https://app.example.com"])).toBe(false);
    expect(originAllowed(null, ["https://app.example.com"])).toBe(true);
  });

  it("normalizes security environment configuration", () => {
    expect(securityConfigFromEnv({
      NINJA_MAX_BODY_BYTES: "4096",
      NINJA_ALLOWED_ORIGINS: " https://app.example.com,https://admin.example.com ",
    })).toEqual({
      maxBodyBytes: 4096,
      allowedOrigins: ["https://app.example.com", "https://admin.example.com"],
    });
  });
});
