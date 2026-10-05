import { assertEquals } from "jsr:@std/assert";
import { redactSensitive } from "./security.ts";

Deno.test("redacts payment secrets recursively", () => {
  const value = redactSensitive({
    token: "secret-token",
    nested: { client_secret: "secret", card_number: "never-store", cvv: "123", safe: "ok" },
    list: [{ authorization: "Bearer secret" }],
  });
  assertEquals(value, {
    token: "[REDACTED]",
    nested: { client_secret: "[REDACTED]", card_number: "[REDACTED]", cvv: "[REDACTED]", safe: "ok" },
    list: [{ authorization: "[REDACTED]" }],
  });
});
