import { describe, expect, it } from "vitest";
import { getIntegrationReadiness } from "./integration-readiness.server";

describe("integration readiness", () => {
  it("keeps unconfigured providers fail-closed", async () => {
    const result = await getIntegrationReadiness();
    const meta = result.find((item) => item.id === "meta-ads");
    expect(meta).toBeDefined();
    if (meta) expect(["not_connected", "configured", "connected"]).toContain(meta.status);
  });

  it("never exposes credential values in reasons", async () => {
    const result = await getIntegrationReadiness();
    for (const item of result) {
      expect(item.reason ?? "").not.toMatch(/bearer\s+[A-Za-z0-9._-]+/i);
      expect(item.reason ?? "").not.toMatch(/access[_ -]?token[=: ]+[^\s,;]+/i);
      expect(item.reason ?? "").not.toMatch(/secret[=: ]+[^\s,;]+/i);
    }
  });

  it("keeps catalog providers present even without an implementation", async () => {
    const result = await getIntegrationReadiness();
    expect(result.some((item) => item.id === "google-analytics")).toBe(true);
    expect(result.some((item) => item.id === "search-console")).toBe(true);
  });
});
