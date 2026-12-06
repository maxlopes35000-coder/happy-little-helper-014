import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { buildGraphifyAuthorizationUrl, createGraphifyPkceAttempt, discoverGraphifyOAuthMetadata, exchangeGraphifyAuthorizationCode, GRAPHIFY_OAUTH_ISSUER, registerGraphifyPublicClient } from "./graphify-oauth.server";

const metadata = {
  issuer: GRAPHIFY_OAUTH_ISSUER,
  authorization_endpoint: GRAPHIFY_OAUTH_ISSUER + "/oauth/authorize",
  token_endpoint: GRAPHIFY_OAUTH_ISSUER + "/oauth/token",
  registration_endpoint: GRAPHIFY_OAUTH_ISSUER + "/oauth/register",
  scopes_supported: ["graphify:query"],
  code_challenge_methods_supported: ["S256"],
  token_endpoint_auth_methods_supported: ["none"],
};
function response(body: unknown, status = 200) { return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }); }

describe("Graphify OAuth public-client PKCE", () => {
  it("discovers and validates the official issuer, endpoints, scope and S256", async () => {
    const fetcher = vi.fn().mockResolvedValue(response(metadata));
    await expect(discoverGraphifyOAuthMetadata(fetcher)).resolves.toMatchObject({ issuer: GRAPHIFY_OAUTH_ISSUER, registration_endpoint: metadata.registration_endpoint });
  });

  it("rejects metadata that points an endpoint to an untrusted host", async () => {
    const fetcher = vi.fn().mockResolvedValue(response({ ...metadata, token_endpoint: "https://evil.example/token" }));
    await expect(discoverGraphifyOAuthMetadata(fetcher)).rejects.toThrow("endpoint_untrusted");
  });

  it("creates S256 PKCE and an authorization URL with state and least-privilege scope", () => {
    const pkce = createGraphifyPkceAttempt();
    expect(pkce.verifier).toMatch(/^[A-Za-z0-9_-]{43,128}$/);
    expect(pkce.challenge).toBe(createHash("sha256").update(pkce.verifier).digest("base64url"));
    const url = new URL(buildGraphifyAuthorizationUrl({ metadata, client: { client_id: "public-client", token_endpoint_auth_method: "none" }, redirectUri: "https://app.example/api/integrations/graphify/callback", pkce }));
    expect(url.searchParams.get("scope")).toBe("graphify:query");
    expect(url.searchParams.get("resource")).toBe("https://api.graphify.com/mcp");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("state")).toBe(pkce.state);
  });

  it("registers a public client and rejects non-HTTPS or wrong callback paths", async () => {
    const fetcher = vi.fn().mockResolvedValue(response({ client_id: "client-123", token_endpoint_auth_method: "none" }));
    const client = await registerGraphifyPublicClient({ metadata, redirectUri: "https://app.example/api/integrations/graphify/callback", fetcher });
    expect(client.client_id).toBe("client-123");
    await expect(registerGraphifyPublicClient({ metadata, redirectUri: "https://app.example/callback", fetcher })).rejects.toThrow("redirect_uri_invalid");
  });

  it("exchanges code using PKCE without a client secret and validates the token response", async () => {
    const fetcher = vi.fn().mockResolvedValue(response({ access_token: "access-secret", token_type: "Bearer", expires_in: 3600, refresh_token: "refresh-secret", scope: "graphify:query" }));
    const result = await exchangeGraphifyAuthorizationCode({ metadata, client: { client_id: "client-123", token_endpoint_auth_method: "none" }, redirectUri: "https://app.example/api/integrations/graphify/callback", code: "authorization-code", verifier: "v".repeat(48), fetcher });
    expect(result).toEqual({ accessToken: "access-secret", tokenType: "Bearer", expiresInSeconds: 3600, refreshToken: "refresh-secret", scope: ["graphify:query"] });
    const init = (fetcher.mock.calls as unknown as Array<[RequestInfo | URL, RequestInit]>)[0]?.[1];
    expect(String(init?.body)).toContain("code_verifier=");
    expect(String(init?.body)).toContain("resource=https%3A%2F%2Fapi.graphify.com%2Fmcp");
    expect(String(init?.body)).not.toContain("client_secret");
  });

  it("rejects malformed code/verifier and token responses without Bearer access", async () => {
    const fetcher = vi.fn();
    await expect(exchangeGraphifyAuthorizationCode({ metadata, client: { client_id: "c", token_endpoint_auth_method: "none" }, redirectUri: "https://app.example/api/integrations/graphify/callback", code: "", verifier: "short", fetcher })).rejects.toThrow("code_or_verifier_invalid");
    const wrongType = vi.fn().mockResolvedValue(response({ access_token: "x", token_type: "MAC" }));
    await expect(exchangeGraphifyAuthorizationCode({ metadata, client: { client_id: "c", token_endpoint_auth_method: "none" }, redirectUri: "https://app.example/api/integrations/graphify/callback", code: "code", verifier: "v".repeat(48), fetcher: wrongType })).rejects.toThrow("token_type_unsupported");
  });
});
