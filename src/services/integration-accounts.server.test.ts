import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockDb, mockAdmin } = vi.hoisted(() => ({
  mockDb: { from: vi.fn() },
  mockAdmin: { auth: { getUser: vi.fn() } },
}));

vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: mockAdmin }));

import { beginOAuth, getStoredAccessToken, hashOAuthState, OAUTH_PROVIDERS } from "./integration-accounts.server";

function query(data: Record<string, unknown> | null, error: { message?: string } | null = null) {
  const chain: Record<string, unknown> = {};
  for (const method of ["select","eq","is","insert","update","upsert","limit"]) {
    chain[method] = vi.fn(() => chain);
  }
  chain.maybeSingle = vi.fn(async () => ({ data, error }));
  chain.single = vi.fn(async () => ({ data, error }));
  return chain;
}

describe("B3.3 integration account engine", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAdmin.auth.getUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    mockDb.from.mockReset();
    process.env.NINJA_INTEGRATION_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");
    process.env.GOOGLE_OAUTH_CLIENT_ID = "google-client";
    process.env.GOOGLE_OAUTH_CLIENT_SECRET = "google-secret";
    process.env.META_APP_ID = "meta-client";
    process.env.META_APP_SECRET = "meta-secret";
  });

  it("keeps OAuth state opaque and hashes it before persistence", () => {
    expect(hashOAuthState("state-123")).toHaveLength(64);
    expect(hashOAuthState("state-123")).toBe(hashOAuthState("state-123"));
    expect(hashOAuthState("state-123")).not.toBe("state-123");
  });

  it("defines least-privilege provider contracts", () => {
    expect(OAUTH_PROVIDERS["google-ads"].defaultScopes).toContain("https://www.googleapis.com/auth/adwords");
    expect(OAUTH_PROVIDERS["meta-ads"].defaultScopes).toEqual(["ads_read", "ads_management"]);
    expect(OAUTH_PROVIDERS["google-ads"].tokenEndpoint).toBe("https://oauth2.googleapis.com/token");
  });

  it("rejects a connection from another provider before decrypting", async () => {
    (mockAdmin as unknown as { from: unknown }).from = mockDb.from;
    mockDb.from.mockReturnValueOnce(query({ organization_id: "org" }))
      .mockReturnValueOnce(query({ role: "Owner" }))
      .mockReturnValueOnce(query({ provider_id: "meta-ads", status: "connected", access_token_ciphertext: "must-not-decrypt" }));
    await expect(getStoredAccessToken("connection", "project", "user", "google-ads")).rejects.toThrow("integration_provider_mismatch");
  });

  it("rejects pending connections before decrypting", async () => {
    (mockAdmin as unknown as { from: unknown }).from = mockDb.from;
    mockDb.from.mockReturnValueOnce(query({ organization_id: "org" }))
      .mockReturnValueOnce(query({ role: "Owner" }))
      .mockReturnValueOnce(query({ provider_id: "google-ads", status: "pending", access_token_ciphertext: "must-not-decrypt" }));
    await expect(getStoredAccessToken("connection", "project", "user", "google-ads")).rejects.toThrow("integration_connection_not_ready");
  });

  it("creates a Google authorization URL without exposing the client secret", async () => {
    const project = query({ id: "project-1", organization_id: "org-1" });
    const membership = query({ role: "Owner" });
    mockDb.from
      .mockReturnValueOnce(project)
      .mockReturnValueOnce(membership)
      .mockReturnValueOnce(query(null));

    const realFrom = mockAdmin;
    (realFrom as unknown as { from: unknown }).from = mockDb.from;

    const { authorizationUrl, scopes } = await beginOAuth({
      projectId: "project-1",
      userId: "user-1",
      provider: "google-ads",
      redirectUri: "https://example.com/api/integrations/oauth/callback",
    });

    expect(authorizationUrl).toContain("accounts.google.com/o/oauth2/v2/auth");
    expect(authorizationUrl).toContain("client_id=google-client");
    expect(authorizationUrl).not.toContain("google-secret");
    expect(scopes).toContain("https://www.googleapis.com/auth/adwords");
    expect(mockDb.from).toHaveBeenCalledWith("integration_oauth_states");
  });
});
