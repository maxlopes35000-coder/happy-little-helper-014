import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockDb, mockAdmin } = vi.hoisted(() => ({
  mockDb: { from: vi.fn() },
  mockAdmin: { auth: { getUser: vi.fn() }, rpc: vi.fn() },
}));

vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: mockAdmin }));

import { beginOAuth, hashOAuthState, OAUTH_PROVIDERS, encryptSecret, refreshIntegrationConnection } from "./integration-accounts.server";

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
    vi.unstubAllGlobals();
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

  it("claims the database lease before calling Canva and persists the rotated token under the same owner", async () => {
    process.env.CANVA_CLIENT_ID = "canva-client";
    process.env.CANVA_CLIENT_SECRET = "canva-secret";
    (mockAdmin as unknown as { from: unknown }).from = mockDb.from;
    mockAdmin.rpc.mockResolvedValue({ data: true, error: null });
    const connection = query({
      id: "connection-1", project_id: "project-1", organization_id: "org-1",
      provider_id: "canva", created_by: "user-1", status: "connected",
      refresh_token_ciphertext: encryptSecret("old-refresh-token"), refresh_attempts: 0,
    });
    const persisted = query({ id: "connection-1", status: "connected", last_refresh_at: "2026-11-30T00:00:00.000Z" });
    mockDb.from.mockReturnValueOnce(connection).mockReturnValueOnce(persisted).mockReturnValueOnce(query(null));
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ access_token: "new-access-token", refresh_token: "new-refresh-token", expires_in: 3600 }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    await refreshIntegrationConnection("connection-1");

    expect(mockAdmin.rpc).toHaveBeenCalledWith("ninja_claim_integration_refresh", expect.objectContaining({
      _connection_id: "connection-1", _lease_seconds: 60,
    }));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(mockDb.from).toHaveBeenCalledWith("integration_connections");
    expect(mockDb.from).toHaveBeenCalledWith("integration_audit_logs");
  });

  it("does not call the provider when another worker already owns the refresh lease", async () => {
    (mockAdmin as unknown as { from: unknown }).from = mockDb.from;
    mockAdmin.rpc.mockResolvedValue({ data: false, error: null });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(refreshIntegrationConnection("connection-1")).rejects.toThrow("integration_refresh_already_running");

    expect(mockAdmin.rpc).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(mockDb.from).not.toHaveBeenCalled();
  });


  it("keeps transient refresh failures connected so the backoff scheduler can retry", async () => {
    process.env.CANVA_CLIENT_ID = "canva-client";
    process.env.CANVA_CLIENT_SECRET = "canva-secret";
    (mockAdmin as unknown as { from: unknown }).from = mockDb.from;
    mockAdmin.rpc.mockResolvedValue({ data: true, error: null });
    const connection = query({
      id: "connection-1", project_id: "project-1", organization_id: "org-1",
      provider_id: "canva", created_by: "user-1", status: "connected",
      refresh_token_ciphertext: encryptSecret("old-refresh-token"), refresh_attempts: 0,
    });
    const failedUpdate = query({ id: "connection-1" });
    mockDb.from
      .mockReturnValueOnce(connection)
      .mockReturnValueOnce(failedUpdate)
      .mockReturnValueOnce(query(null))
      .mockReturnValueOnce(query(null));
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: false,
      status: 503,
      json: async () => ({ error: "temporarily_unavailable" }),
    })));

    await expect(refreshIntegrationConnection("connection-1")).rejects.toThrow();

    const updatePayload = (failedUpdate.update as ReturnType<typeof vi.fn>).mock.calls[0][0] as Record<string, unknown>;
    expect(updatePayload.status).toBe("connected");
    expect(updatePayload.sync_status).toBe("error");
    expect(updatePayload.next_refresh_at).toBeTruthy();
  });

});
