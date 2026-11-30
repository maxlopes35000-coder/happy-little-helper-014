import { describe, expect, it } from "vitest";
import { OAUTH_PROVIDERS } from "./integration-accounts.server";

const providers = OAUTH_PROVIDERS as Record<string, {
  authorizationEndpoint: string;
  tokenEndpoint: string;
  defaultScopes: readonly string[];
  scopeSeparator: string;
  supportsRefresh: boolean;
  pkce: boolean;
  tokenAuthMethod?: string;
}>;

describe("Webflow, Klaviyo and Canva OAuth provider contracts", () => {
  it("registers Webflow with read-only sites scope and its documented token endpoint", () => {
    expect(providers.webflow).toMatchObject({
      authorizationEndpoint: "https://webflow.com/oauth/authorize",
      tokenEndpoint: "https://api.webflow.com/oauth/access_token",
      defaultScopes: ["sites:read"],
      scopeSeparator: " ",
      supportsRefresh: false,
      pkce: false,
      tokenAuthMethod: "body",
    });
  });

  it("registers Klaviyo with least-privilege read scopes, PKCE S256 and HTTP Basic token auth", () => {
    expect(providers.klaviyo).toMatchObject({
      authorizationEndpoint: "https://www.klaviyo.com/oauth/authorize",
      tokenEndpoint: "https://a.klaviyo.com/oauth/token",
      defaultScopes: [
        "accounts:read",
        "campaigns:read",
        "flows:read",
        "forms:read",
        "lists:read",
        "metrics:read",
        "profiles:read",
        "segments:read",
      ],
      scopeSeparator: " ",
      supportsRefresh: true,
      pkce: true,
      tokenAuthMethod: "basic",
    });
  });

  it("registers Canva as a user-scoped PKCE app with read-only scopes and HTTP Basic token auth", () => {
    expect(providers.canva).toMatchObject({
      authorizationEndpoint: "https://www.canva.com/api/oauth/authorize",
      tokenEndpoint: "https://api.canva.com/rest/v1/oauth/token",
      defaultScopes: ["profile:read", "asset:read", "design:meta:read", "folder:read"],
      scopeSeparator: " ",
      supportsRefresh: false,
      pkce: true,
      tokenAuthMethod: "basic",
    });
  });

  it("does not request write permissions for these initial provider contracts", () => {
    for (const providerId of ["webflow", "klaviyo", "canva"]) {
      const config = providers[providerId];
      expect(config).toBeDefined();
      expect(config?.defaultScopes.every((scope) => !scope.endsWith(":write"))).toBe(true);
    }
  });
});
