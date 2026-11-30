import { describe, expect, it } from "vitest";
import { authenticateAnyCronRequest } from "./cron-auth.server";

describe("authenticateAnyCronRequest", () => {
  it("returns 500 when no cron secret is configured", async () => {
    const req = new Request("https://example.com/api/public/cron/ninja-vigia", {
      headers: { Authorization: "Bearer anything" },
    });
    const res = await authenticateAnyCronRequest(req, {});
    expect(res?.status).toBe(500);
  });

  it("returns 401 when Authorization header is missing or wrong", async () => {
    const env = { CRON_SECRET: "vercel-secret-123" };
    const missing = new Request("https://example.com/api/public/cron/ninja-vigia");
    expect((await authenticateAnyCronRequest(missing, env))?.status).toBe(401);

    const wrong = new Request("https://example.com/api/public/cron/ninja-vigia", {
      headers: { Authorization: "Bearer wrong-secret" },
    });
    expect((await authenticateAnyCronRequest(wrong, env))?.status).toBe(401);
  });

  it("accepts LOVABLE_CRON_SECRET, CRON_SECRET, and NINJA_INTEGRATION_CRON_SECRET", async () => {
    const env = {
      LOVABLE_CRON_SECRET: "lov-secret-1",
      CRON_SECRET: "vercel-secret-2",
      NINJA_INTEGRATION_CRON_SECRET: "custom-secret-3",
    };

    for (const token of ["lov-secret-1", "vercel-secret-2", "custom-secret-3"]) {
      const req = new Request("https://example.com/api/public/cron/ninja-vigia", {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(await authenticateAnyCronRequest(req, env)).toBeNull();
    }
  });
});