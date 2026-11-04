import { describe, expect, it } from "vitest";
import { buildSelfTest, summarizeSelfTest } from "./connection-selftest";

const present = new Set<string>();

describe("Testar tudo — connection self-test rows", () => {
  it("platform connection verified = green, no secrets needed", () => {
    const [row] = buildSelfTest([{ id: "google-ads", name: "Google Ads", status: "connected", auth: "oauth", setup: { kind: "plataforma", verified: "verificado", usedIn: [] } }], { presentSecretNames: present, canWrite: true });
    expect(row!.tone).toBe("verde");
    expect(row!.fix).toBeNull();
  });

  it("refused return address is red and points to the fix", () => {
    const [row] = buildSelfTest([{ id: "google-analytics", name: "Google Analytics", status: "not_connected", auth: "oauth", setup: { kind: "endereco_retorno", redirectUri: "https://x/cb" } }], { presentSecretNames: new Set(["GOOGLE_OAUTH_CLIENT_ID", "GOOGLE_OAUTH_CLIENT_SECRET"]), canWrite: true });
    expect(row!.tone).toBe("vermelho");
    expect(row!.cause).toContain("https://x/cb");
    expect(row!.fix).toEqual({ label: "Corrigir", to: "/integrations" });
  });

  it("missing secret names make the row yellow and name them", () => {
    const [row] = buildSelfTest([{ id: "meta-ads", name: "Meta Ads", status: "not_connected", auth: "oauth", setup: { kind: "faltam_chaves", keys: ["META_APP_ID"] } }], { presentSecretNames: present, canWrite: true });
    expect(row!.tone).toBe("amarelo");
    expect(row!.checks.find((c) => c.label === "Segredos")!.detail).toContain("META_APP_ID");
  });

  it("a viewer cannot write: red, and the fix goes to roles", () => {
    const [row] = buildSelfTest([{ id: "google-ads", name: "Google Ads", status: "connected", auth: "oauth", setup: { kind: "plataforma", verified: "verificado", usedIn: [] } }], { presentSecretNames: present, canWrite: false });
    expect(row!.tone).toBe("vermelho");
    expect(row!.fix?.to).toBe("/permissoes");
  });

  it("'em breve' stays grey and the summary counts each tone", () => {
    const rows = buildSelfTest([
      { id: "microsoft-ads", name: "Microsoft Ads", status: "soon", auth: "oauth" },
      { id: "google-ads", name: "Google Ads", status: "connected", auth: "oauth", setup: { kind: "plataforma", verified: "verificado", usedIn: [] } },
    ], { presentSecretNames: present, canWrite: true });
    expect(summarizeSelfTest(rows)).toEqual({ verde: 1, amarelo: 0, vermelho: 0, cinza: 1 });
  });
});
