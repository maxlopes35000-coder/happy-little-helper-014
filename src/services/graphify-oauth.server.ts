import { createHash, randomBytes } from "node:crypto";

export const GRAPHIFY_OAUTH_ISSUER = "https://api.graphify.com";
export const GRAPHIFY_OAUTH_SCOPE = "graphify:query";
export const GRAPHIFY_OAUTH_TIMEOUT_MS = 10_000;

export type GraphifyOAuthMetadata = {
  issuer: string;
  authorization_endpoint: string;
  token_endpoint: string;
  registration_endpoint: string;
  revocation_endpoint?: string;
  scopes_supported?: string[];
  code_challenge_methods_supported?: string[];
  token_endpoint_auth_methods_supported?: string[];
};
export type GraphifyPublicClient = { client_id: string; token_endpoint_auth_method: "none" };
export type GraphifyPkceAttempt = { state: string; verifier: string; challenge: string };
export type GraphifyTokenSet = {
  accessToken: string;
  tokenType: "Bearer";
  expiresInSeconds: number | null;
  refreshToken: string | null;
  scope: string[];
};

type FetchLike = typeof fetch;
type RecordValue = Record<string, unknown>;

function isRecord(value: unknown): value is RecordValue {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function randomBase64Url(bytes = 32) { return randomBytes(bytes).toString("base64url"); }
function trustedGraphifyUrl(raw: unknown, label: string): string {
  if (typeof raw !== "string") throw new Error(`graphify_oauth_${label}_missing`);
  const url = new URL(raw);
  if (url.protocol !== "https:" || url.origin !== GRAPHIFY_OAUTH_ISSUER || url.username || url.password || url.hash || url.search) {
    throw new Error(`graphify_oauth_${label}_untrusted`);
  }
  return url.pathname === "/" ? url.origin : url.toString();
}
function callbackUri(raw: string): string {
  const url = new URL(raw);
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || !url.pathname.endsWith("/api/integrations/graphify/callback")) {
    throw new Error("graphify_oauth_redirect_uri_invalid");
  }
  return url.toString();
}
async function readJson(response: Response, code: string): Promise<RecordValue> {
  if (!response.body) throw new Error(`${code}_empty_response`);
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let raw = "";
  let bytes = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > 64_000) {
        await reader.cancel();
        throw new Error(`${code}_response_too_large`);
      }
      raw += decoder.decode(chunk.value, { stream: true });
    }
    raw += decoder.decode();
  } finally {
    reader.releaseLock();
  }
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { throw new Error(`${code}_invalid_json`); }
  if (!isRecord(parsed)) throw new Error(`${code}_invalid_payload`);
  return parsed;
}
async function postForm(fetcher: FetchLike, url: string, body: URLSearchParams, code: string): Promise<RecordValue> {
  const response = await fetcher(url, {
    method: "POST",
    redirect: "error",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body,
    signal: AbortSignal.timeout(GRAPHIFY_OAUTH_TIMEOUT_MS),
  });
  const payload = await readJson(response, code);
  if (!response.ok) throw new Error(`${code}_http_${response.status}`);
  if (typeof payload.error === "string") throw new Error(`${code}_provider_rejected`);
  return payload;
}

export async function discoverGraphifyOAuthMetadata(fetcher: FetchLike = fetch): Promise<GraphifyOAuthMetadata> {
  const response = await fetcher(`${GRAPHIFY_OAUTH_ISSUER}/.well-known/oauth-authorization-server`, {
    method: "GET", redirect: "error", headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(GRAPHIFY_OAUTH_TIMEOUT_MS),
  });
  const payload = await readJson(response, "graphify_oauth_metadata");
  if (!response.ok) throw new Error(`graphify_oauth_metadata_http_${response.status}`);
  const issuer = trustedGraphifyUrl(payload.issuer, "issuer");
  if (issuer !== GRAPHIFY_OAUTH_ISSUER) throw new Error("graphify_oauth_issuer_mismatch");
  const metadata: GraphifyOAuthMetadata = {
    issuer,
    authorization_endpoint: trustedGraphifyUrl(payload.authorization_endpoint, "authorization_endpoint"),
    token_endpoint: trustedGraphifyUrl(payload.token_endpoint, "token_endpoint"),
    registration_endpoint: trustedGraphifyUrl(payload.registration_endpoint, "registration_endpoint"),
    ...(typeof payload.revocation_endpoint === "string" ? { revocation_endpoint: trustedGraphifyUrl(payload.revocation_endpoint, "revocation_endpoint") } : {}),
    ...(Array.isArray(payload.scopes_supported) ? { scopes_supported: payload.scopes_supported.filter((x): x is string => typeof x === "string") } : {}),
    ...(Array.isArray(payload.code_challenge_methods_supported) ? { code_challenge_methods_supported: payload.code_challenge_methods_supported.filter((x): x is string => typeof x === "string") } : {}),
    ...(Array.isArray(payload.token_endpoint_auth_methods_supported) ? { token_endpoint_auth_methods_supported: payload.token_endpoint_auth_methods_supported.filter((x): x is string => typeof x === "string") } : {}),
  };
  if (metadata.scopes_supported && !metadata.scopes_supported.includes(GRAPHIFY_OAUTH_SCOPE)) throw new Error("graphify_oauth_scope_not_supported");
  if (metadata.code_challenge_methods_supported && !metadata.code_challenge_methods_supported.includes("S256")) throw new Error("graphify_oauth_pkce_s256_not_supported");
  if (metadata.token_endpoint_auth_methods_supported && !metadata.token_endpoint_auth_methods_supported.includes("none")) throw new Error("graphify_oauth_public_client_not_supported");
  return metadata;
}

export function createGraphifyPkceAttempt(): GraphifyPkceAttempt {
  const verifier = randomBase64Url(48);
  const challenge = createHash("sha256").update(verifier, "utf8").digest("base64url");
  return { state: randomBase64Url(), verifier, challenge };
}

export async function registerGraphifyPublicClient(input: {
  metadata: GraphifyOAuthMetadata;
  redirectUri: string;
  fetcher?: FetchLike;
}): Promise<GraphifyPublicClient> {
  const redirect = callbackUri(input.redirectUri);
  const fetcher = input.fetcher ?? fetch;
  const response = await fetcher(input.metadata.registration_endpoint, {
    method: "POST",
    redirect: "error",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      client_name: "NINJA PROMAX",
      redirect_uris: [redirect],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
      scope: GRAPHIFY_OAUTH_SCOPE,
    }),
    signal: AbortSignal.timeout(GRAPHIFY_OAUTH_TIMEOUT_MS),
  });
  const payload = await readJson(response, "graphify_oauth_registration");
  if (!response.ok) throw new Error(`graphify_oauth_registration_http_${response.status}`);
  if (typeof payload.client_id !== "string" || !payload.client_id.trim()) throw new Error("graphify_oauth_client_id_missing");
  if (payload.token_endpoint_auth_method && payload.token_endpoint_auth_method !== "none") throw new Error("graphify_oauth_client_must_be_public");
  return { client_id: payload.client_id, token_endpoint_auth_method: "none" };
}

export function buildGraphifyAuthorizationUrl(input: {
  metadata: GraphifyOAuthMetadata;
  client: GraphifyPublicClient;
  redirectUri: string;
  pkce: GraphifyPkceAttempt;
}): string {
  const url = new URL(input.metadata.authorization_endpoint);
  url.searchParams.set("client_id", input.client.client_id);
  url.searchParams.set("redirect_uri", callbackUri(input.redirectUri));
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", GRAPHIFY_OAUTH_SCOPE);
  url.searchParams.set("resource", "https://api.graphify.com/mcp");
  url.searchParams.set("state", input.pkce.state);
  url.searchParams.set("code_challenge", input.pkce.challenge);
  url.searchParams.set("code_challenge_method", "S256");
  return url.toString();
}

export async function exchangeGraphifyAuthorizationCode(input: {
  metadata: GraphifyOAuthMetadata;
  client: GraphifyPublicClient;
  redirectUri: string;
  code: string;
  verifier: string;
  fetcher?: FetchLike;
}): Promise<GraphifyTokenSet> {
  if (!input.code.trim() || input.code.length > 4096 || !/^[A-Za-z0-9._~-]{43,128}$/.test(input.verifier)) {
    throw new Error("graphify_oauth_code_or_verifier_invalid");
  }
  const payload = await postForm(input.fetcher ?? fetch, input.metadata.token_endpoint, new URLSearchParams({
    client_id: input.client.client_id,
    code: input.code,
    grant_type: "authorization_code",
    redirect_uri: callbackUri(input.redirectUri),
    code_verifier: input.verifier,
    resource: "https://api.graphify.com/mcp",
  }), "graphify_oauth_token");
  if (typeof payload.access_token !== "string" || !payload.access_token.trim()) throw new Error("graphify_oauth_access_token_missing");
  if (typeof payload.token_type !== "string" || payload.token_type.toLowerCase() !== "bearer") throw new Error("graphify_oauth_token_type_unsupported");
  const expires = typeof payload.expires_in === "number" && Number.isFinite(payload.expires_in) && payload.expires_in > 0
    ? Math.floor(payload.expires_in) : null;
  return {
    accessToken: payload.access_token,
    tokenType: "Bearer",
    expiresInSeconds: expires,
    refreshToken: typeof payload.refresh_token === "string" && payload.refresh_token ? payload.refresh_token : null,
    scope: typeof payload.scope === "string" ? payload.scope.split(/\s+/).filter(Boolean) : [GRAPHIFY_OAUTH_SCOPE],
  };
}

export async function revokeGraphifyToken(input: {
  metadata: GraphifyOAuthMetadata;
  client: GraphifyPublicClient;
  token: string;
  fetcher?: FetchLike;
}): Promise<boolean> {
  if (!input.metadata.revocation_endpoint) return false;
  const payload = await postForm(input.fetcher ?? fetch, input.metadata.revocation_endpoint, new URLSearchParams({
    client_id: input.client.client_id,
    token: input.token,
    token_type_hint: "access_token",
  }), "graphify_oauth_revoke");
  return payload.error === undefined;
}
