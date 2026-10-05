import { describe, expect, it } from "vitest";
import { redactSensitive } from "./security";

describe("payment webhook security", () => {
  it("redacts payment secrets recursively", () => {
    const value = redactSensitive({
      token: "secret-token",
      nested: { client_secret: "secret", card_number: "never-store", cvv: "123", safe: "ok" },
      list: [{ authorization: "Bearer secret" }],
    });
    expect(value).toEqual({
      token: "[REDACTED]",
      nested: { client_secret: "[REDACTED]", card_number: "[REDACTED]", cvv: "[REDACTED]", safe: "ok" },
      list: [{ authorization: "[REDACTED]" }],
    });
  });
});
