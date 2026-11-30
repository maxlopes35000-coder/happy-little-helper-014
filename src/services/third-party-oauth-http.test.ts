import { afterEach, describe, expect, it, vi } from "vitest";
import { OAUTH_PROVIDERS, exchangeCode, refreshAccessToken, resolveAccountIdentity } from "./integration-accounts.server";

const jsonResponse = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), { status, headers: { "Content-Type": "application/json" } });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("OAuth token exchange contracts", () => {
  it("uses HTTP Basic and PKCE verifier for Klaviyo without putting credentials in the form body", async () => {
    process.env.KLAVIYO_CLIENT_ID = "klaviyo-client";
    process.env.KLAVIYO_CLIENT_SECRET = "klaviyo-secret";
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ access_token: "access" }));
    vi.stubGlobal("fetch", fetchMock);

    await exchangeCode(OAUTH_PROVIDERS.klaviyo, "auth-code", "https://ninja.example/callback", "verifier");

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const headers = new Headers(init.headers);
    const body = new URLSearchParams(String(init.body));
    expect(url).toBe("https://a.klaviyo.com/oauth/token");
    expect(headers.get("authorization")).toBe(`Basic ${Buffer.from("klaviyo-client:klaviyo-secret").toString("base64")}`);
    expect(body.get("grant_type")).toBe("authorization_code");
    expect(body.get("code")).toBe("auth-code");
    expect(body.get("code_verifier")).toBe("verifier");
    expect(body.has("client_id")).toBe(false);
    expect(body.has("client_secret")).toBe(false);
  });

  it("uses HTTP Basic and PKCE verifier for Canva", async () => {
    process.env.CANVA_CLIENT_ID = "canva-client";
    process.env.CANVA_CLIENT_SECRET = "canva-secret";
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ access_token: "access" }));
    vi.stubGlobal("fetch", fetchMock);

    await exchangeCode(OAUTH_PROVIDERS.canva, "auth-code", "https://ninja.example/callback", "verifier");

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const headers = new Headers(init.headers);
    const body = new URLSearchParams(String(init.body));
    expect(url).toBe("https://api.canva.com/rest/v1/oauth/token");
    expect(headers.get("authorization")).toBe(`Basic ${Buffer.from("canva-client:canva-secret").toString("base64")}`);
    expect(body.get("grant_type")).toBe("authorization_code");
    expect(body.get("code_verifier")).toBe("verifier");
    expect(body.has("client_id")).toBe(false);
    expect(body.has("client_secret")).toBe(false);
  });

  it("uses HTTP Basic for Klaviyo refresh and keeps credentials out of the form body", async () => {
    process.env.KLAVIYO_CLIENT_ID = "klaviyo-client";
    process.env.KLAVIYO_CLIENT_SECRET = "klaviyo-secret";
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ access_token: "refreshed-access", refresh_token: "rotated-refresh" }));
    vi.stubGlobal("fetch", fetchMock);

    await refreshAccessToken(OAUTH_PROVIDERS.klaviyo, "old-refresh");

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const headers = new Headers(init.headers);
    const body = new URLSearchParams(String(init.body));
    expect(url).toBe("https://a.klaviyo.com/oauth/token");
    expect(headers.get("authorization")).toBe(`Basic ${Buffer.from("klaviyo-client:klaviyo-secret").toString("base64")}`);
    expect(body.get("grant_type")).toBe("refresh_token");
    expect(body.get("refresh_token")).toBe("old-refresh");
    expect(body.has("client_id")).toBe(false);
    expect(body.has("client_secret")).toBe(false);
  });

  it("uses HTTP Basic and the rotating refresh token for Canva", async () => {
    process.env.CANVA_CLIENT_ID = "canva-client";
    process.env.CANVA_CLIENT_SECRET = "canva-secret";
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      access_token: "refreshed-access",
      refresh_token: "rotated-refresh",
      expires_in: 14400,
    }));
    vi.stubGlobal("fetch", fetchMock);

    const payload = await refreshAccessToken(OAUTH_PROVIDERS.canva, "old-refresh");

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const headers = new Headers(init.headers);
    const body = new URLSearchParams(String(init.body));
    expect(url).toBe("https://api.canva.com/rest/v1/oauth/token");
    expect(headers.get("authorization")).toBe(`Basic ${Buffer.from("canva-client:canva-secret").toString("base64")}`);
    expect(body.get("grant_type")).toBe("refresh_token");
    expect(body.get("refresh_token")).toBe("old-refresh");
    expect(body.has("client_id")).toBe(false);
    expect(body.has("client_secret")).toBe(false);
    expect(payload.refresh_token).toBe("rotated-refresh");
  });

  it("uses Webflow's documented body credentials and omits an undocumented grant_type", async () => {
    process.env.WEBFLOW_CLIENT_ID = "webflow-client";
    process.env.WEBFLOW_CLIENT_SECRET = "webflow-secret";
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ access_token: "access" }));
    vi.stubGlobal("fetch", fetchMock);

    await exchangeCode(OAUTH_PROVIDERS.webflow, "auth-code", "https://ninja.example/callback");

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const headers = new Headers(init.headers);
    const body = new URLSearchParams(String(init.body));
    expect(url).toBe("https://api.webflow.com/oauth/access_token");
    expect(headers.get("authorization")).toBeNull();
    expect(body.get("client_id")).toBe("webflow-client");
    expect(body.get("client_secret")).toBe("webflow-secret");
    expect(body.get("code")).toBe("auth-code");
    expect(body.get("redirect_uri")).toBe("https://ninja.example/callback");
    expect(body.has("grant_type")).toBe(false);
  });
});

describe("OAuth identity probes", () => {
  it("verifies Webflow access with at least one readable site", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ sites: [{ id: "site-1", displayName: "Ninja Site" }] }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(resolveAccountIdentity("webflow", "webflow-token", {})).resolves.toEqual({
      id: "site-1",
      name: "Ninja Site",
    });
    expect(fetchMock).toHaveBeenCalledWith("https://api.webflow.com/v2/sites", expect.objectContaining({
      headers: expect.objectContaining({ Authorization: "Bearer webflow-token" }),
    }));
  });

  it("fails closed when Webflow returns no readable sites", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ sites: [] })));
    await expect(resolveAccountIdentity("webflow", "webflow-token", {})).rejects.toThrow("webflow_site_identity_missing");
  });

  it("verifies Klaviyo account identity with the API revision header", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      data: [{ id: "klaviyo-account-1", attributes: { name: "Ninja Klaviyo" } }],
    }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(resolveAccountIdentity("klaviyo", "klaviyo-token", {})).resolves.toEqual({
      id: "klaviyo-account-1",
      name: "Ninja Klaviyo",
    });
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(new Headers(init.headers).get("revision")).toBe(process.env.KLAVIYO_API_REVISION || "2026-07-15");
  });

  it("verifies Canva user identity from the current-user endpoint", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      team_user: { user_id: "canva-user-1", team_id: "canva-team-1" },
    }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(resolveAccountIdentity("canva", "canva-token", {})).resolves.toEqual({
      id: "canva-user-1",
      name: "Team canva-team-1",
    });
    expect(fetchMock).toHaveBeenCalledWith("https://api.canva.com/rest/v1/users/me", expect.objectContaining({
      headers: expect.objectContaining({ Authorization: "Bearer canva-token" }),
    }));
  });
});
