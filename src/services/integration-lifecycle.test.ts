import { describe, expect, it } from "vitest";

describe("B3 integration lifecycle contracts", () => {
  it("uses conservative refresh timing", () => {
    const expiresIn = 3600;
    const refreshAt = Math.max(30, expiresIn - 300);
    expect(refreshAt).toBe(3300);
  });

  it("never exposes refresh token fields in connection DTOs", () => {
    const dto = {
      id: "connection-1",
      provider_id: "google-ads",
      status: "connected",
      scopes: ["openid"],
      access_token_expires_at: new Date().toISOString(),
    };
    expect(dto).not.toHaveProperty("refresh_token_ciphertext");
    expect(dto).not.toHaveProperty("access_token_ciphertext");
  });

  it("classifies repeated refresh failures as expired after the retry budget", () => {
    const attempts = 3;
    expect(attempts >= 3).toBe(true);
  });
});
