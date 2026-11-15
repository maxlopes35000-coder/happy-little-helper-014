import { describe, expect, it } from "vitest";
import { CONNECTION_CATALOG } from "@/config/connection-catalog";
import { INTEGRATIONS } from "@/config/integrations";
import { connectionMethod } from "./connection-method";

describe("connection method: choose by real readiness, never blanket API keys", () => {
  it("preserves managed Google Ads without asking for credentials", () => {
    const result = connectionMethod({ integration: INTEGRATIONS.find((i) => i.id === "google-ads"), setup: { kind: "plataforma", verified: "verificado", usedIn: [] } });
    expect(result.kind).toBe("platform");
    expect(result.canAuthorize).toBe(false);
  });
  it("missing Meta app keys never enable account authorization", () => {
    const result = connectionMethod({ integration: INTEGRATIONS.find((i) => i.id === "meta-ads"), setup: { kind: "faltam_chaves", keys: ["META_APP_ID", "META_APP_SECRET"] } });
    expect(result.kind).toBe("credentials");
    expect(result.canAuthorize).toBe(false);
  });
  it("TikTok Marketing cannot reuse a ready profile authorization flow", () => {
    const result = connectionMethod({ integration: INTEGRATIONS.find((i) => i.id === "tiktok-ads"), setup: { kind: "pronto" } });
    expect(result.kind).toBe("approval");
    expect(result.canAuthorize).toBe(false);
  });
  it("ready Meta permits consent", () => {
    expect(connectionMethod({ integration: INTEGRATIONS.find((i) => i.id === "meta-ads"), setup: { kind: "pronto" } }).canAuthorize).toBe(true);
  });
  it("a rejected callback blocks consent", () => {
    expect(connectionMethod({ setup: { kind: "endereco_retorno", redirectUri: "https://example.org/callback" } }).canAuthorize).toBe(false);
  });
  it("webhooks are not treated as account login", () => {
    expect(connectionMethod({ integration: INTEGRATIONS.find((i) => i.id === "webhooks") }).kind).toBe("webhook");
  });
  it("every unmapped nonpublic nonassisted catalog service remains planned or approval-gated", () => {
    const entries = CONNECTION_CATALOG.filter((e) => !e.integrationId && !["sem_credencial", "assistido"].includes(e.accessKind));
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      expect(["planned", "approval"]).toContain(connectionMethod({ entry }).kind);
      expect(connectionMethod({ entry }).canAuthorize).toBe(false);
    }
  });
});