import { beforeEach, describe, expect, it, vi } from "vitest";
import { getFreshAccessToken } from "@/lib/session-retry";
import { supabase } from "@/integrations/supabase/client";
import { fetchIntegrationReadiness, ReadinessError } from "./integrations-readiness";

vi.mock("@/lib/session-retry", () => ({ getFreshAccessToken: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { refreshSession: vi.fn() } } }));

const payload = {
  evidenceStatus: "observed",
  checkedAt: "2026-12-07T00:00:00.000Z",
  summary: { connected: 1, configured: 2, catalog: 3 },
  integrations: [{ id: "google-ads", status: "configured" }],
  providers: { "google-ads": { ready: false, missing: ["GOOGLE_OAUTH_CLIENT_ID"] } },
  presentSecretNames: ["SUPABASE_URL"],
};

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

beforeEach(() => {
  vi.mocked(getFreshAccessToken).mockReset();
  vi.mocked(supabase.auth.refreshSession).mockReset();
  vi.stubGlobal("fetch", vi.fn());
});

describe("fetchIntegrationReadiness", () => {
  it("sends the fresh token and returns the typed payload", async () => {
    vi.mocked(getFreshAccessToken).mockResolvedValue("token-1");
    vi.mocked(fetch).mockResolvedValue(jsonResponse(200, payload));

    const result = await fetchIntegrationReadiness("project-1");

    expect(result.integrations).toHaveLength(1);
    expect(result.providers["google-ads"]).toEqual({ ready: false, missing: ["GOOGLE_OAUTH_CLIENT_ID"] });
    const [url, init] = vi.mocked(fetch).mock.calls[0]!;
    expect(String(url)).toContain("/api/integrations/readiness?projectId=project-1");
    expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer token-1");
  });

  it("refreshes once and retries when the server says the session expired", async () => {
    vi.mocked(getFreshAccessToken).mockResolvedValue("old-token");
    vi.mocked(supabase.auth.refreshSession).mockResolvedValue({ data: { session: {} } } as never);
    vi.mocked(fetch)
      .mockResolvedValueOnce(jsonResponse(401, { error: "session_expired" }))
      .mockResolvedValueOnce(jsonResponse(200, payload));

    const result = await fetchIntegrationReadiness("project-1");

    expect(result.summary.connected).toBe(1);
    expect(supabase.auth.refreshSession).toHaveBeenCalledTimes(1);
    expect(vi.mocked(fetch)).toHaveBeenCalledTimes(2);
  });

  it("fails with session_expired when the retry is refused too", async () => {
    vi.mocked(getFreshAccessToken).mockResolvedValue("old-token");
    vi.mocked(supabase.auth.refreshSession).mockResolvedValue({ data: { session: null } } as never);
    vi.mocked(fetch).mockResolvedValue(jsonResponse(401, { error: "invalid_session" }));

    await expect(fetchIntegrationReadiness("project-1")).rejects.toMatchObject({
      name: "ReadinessError",
      code: "invalid_session",
      status: 401,
    });
  });

  it("does not call the server without a session", async () => {
    vi.mocked(getFreshAccessToken).mockResolvedValue(null);

    await expect(fetchIntegrationReadiness("project-1")).rejects.toBeInstanceOf(ReadinessError);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("keeps the server code for authorization failures", async () => {
    vi.mocked(getFreshAccessToken).mockResolvedValue("token-1");
    vi.mocked(fetch).mockResolvedValue(jsonResponse(403, { error: "integration_readiness_forbidden" }));

    await expect(fetchIntegrationReadiness("project-1")).rejects.toMatchObject({
      code: "integration_readiness_forbidden",
      status: 403,
    });
  });

  it("maps a network failure to a safe code instead of leaking the browser error", async () => {
    vi.mocked(getFreshAccessToken).mockResolvedValue("token-1");
    vi.mocked(fetch).mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(fetchIntegrationReadiness("project-1")).rejects.toMatchObject({
      code: "readiness_network_failed",
      status: 0,
    });
  });
});
