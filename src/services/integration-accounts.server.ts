import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type OAuthProviderId =
  | "meta-ads"
  | "google-ads"
  | "google-analytics"
  | "search-console"
  | "tiktok-ads";

export type OAuthConnectionStatus = "pending" | "connected" | "expired" | "revoked" | "error";

export type OAuthProviderConfig = {
  id: OAuthProviderId;
  clientIdEnv: string;
  clientSecretEnv: string;
  authorizationEndpoint: string;
  tokenEndpoint: string;
  defaultScopes: readonly string[];
  scopeSeparator: " " | ",";
  supportsRefresh: boolean;
  pkce: boolean;
};

const GOOGLE_SCOPES = [
  "openid",
  "email",
  "https://www.googleapis.com/auth/adwords",
] as const;

export const OAUTH_PROVIDERS: Record<OAuthProviderId, OAuthProviderConfig> = {
  "meta-ads": {
    id: "meta-ads",
    clientIdEnv: "META_APP_ID",
    clientSecretEnv: "META_APP_SECRET",
    authorizationEndpoint: "https://www.facebook.com/v25.0/dialog/oauth",
    tokenEndpoint: "https://graph.facebook.com/v25.0/oauth/access_token",
    defaultScopes: ["ads_read", "ads_management"],
    scopeSeparator: ",",
    supportsRefresh: false,
    pkce: false,
  },
  "google-ads": {
    id: "google-ads",
    clientIdEnv: "GOOGLE_OAUTH_CLIENT_ID",
    clientSecretEnv: "GOOGLE_OAUTH_CLIENT_SECRET",
    authorizationEndpoint: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenEndpoint: "https://oauth2.googleapis.com/token",
    defaultScopes: GOOGLE_SCOPES,
    scopeSeparator: " ",
    supportsRefresh: true,
    pkce: false,
  },
  "google-analytics": {
    id: "google-analytics",
    clientIdEnv: "GOOGLE_OAUTH_CLIENT_ID",
    clientSecretEnv: "GOOGLE_OAUTH_CLIENT_SECRET",
    authorizationEndpoint: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenEndpoint: "https://oauth2.googleapis.com/token",
    defaultScopes: ["openid", "email", "https://www.googleapis.com/auth/analytics.readonly"],
    scopeSeparator: " ",
    supportsRefresh: true,
    pkce: false,
  },
  "search-console": {
    id: "search-console",
    clientIdEnv: "GOOGLE_OAUTH_CLIENT_ID",
    clientSecretEnv: "GOOGLE_OAUTH_CLIENT_SECRET",
    authorizationEndpoint: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenEndpoint: "https://oauth2.googleapis.com/token",
    defaultScopes: ["openid", "email", "https://www.googleapis.com/auth/webmasters.readonly"],
    scopeSeparator: " ",
    supportsRefresh: true,
    pkce: false,
  },
  "tiktok-ads": {
    id: "tiktok-ads",
    clientIdEnv: "TIKTOK_CLIENT_KEY",
    clientSecretEnv: "TIKTOK_CLIENT_SECRET",
    authorizationEndpoint: "https://www.tiktok.com/v2/auth/authorize/",
    tokenEndpoint: "https://open.tiktokapis.com/v2/oauth/token/",
    defaultScopes: ["user.info.basic"],
    scopeSeparator: ",",
    supportsRefresh: true,
    pkce: false,
  },
};

type Db = {
  from: (table: string) => {
    select: (...args: unknown[]) => Query;
    insert: (value: unknown) => Query;
    update: (value: unknown) => Query;
    delete: () => Query;
    upsert: (value: unknown, options?: unknown) => Query;
  };
};
type Query = {
  eq: (column: string, value: unknown) => Query;
  lt: (column: string, value: unknown) => Query;
  is: (column: string, value: unknown) => Query;
  maybeSingle: () => Promise<{ data: Record<string, unknown> | null; error: { message?: string } | null }>;
  single: () => Promise<{ data: Record<string, unknown> | null; error: { message?: string } | null }>;
  select: (...args: unknown[]) => Query;
  limit: (value: number) => Query;
};

const db = supabaseAdmin as unknown as Db;

function requiredEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`oauth_provider_not_configured:${name}`);
  return value;
}

function encryptionKey(): Buffer {
  const raw = process.env.NINJA_INTEGRATION_ENCRYPTION_KEY?.trim();
  if (!raw) throw new Error("integration_encryption_key_missing");
  const decoded = /^[0-9a-f]{64}$/i.test(raw) ? Buffer.from(raw, "hex") : Buffer.from(raw, "base64");
  if (decoded.length !== 32) throw new Error("integration_encryption_key_must_be_32_bytes");
  return decoded;
}

function encryptSecret(value: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString("base64url")}.${tag.toString("base64url")}.${ciphertext.toString("base64url")}`;
}

function decryptSecret(value: string): string {
  const [version, ivRaw, tagRaw, ciphertextRaw] = value.split(".");
  if (version !== "v1" || !ivRaw || !tagRaw || !ciphertextRaw) throw new Error("invalid_encrypted_secret");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivRaw, "base64url"));
  decipher.setAuthTag(Buffer.from(tagRaw, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ciphertextRaw, "base64url")), decipher.final()]).toString("utf8");
}

export function hashOAuthState(state: string) {
  return createHash("sha256").update(state, "utf8").digest("hex");
}

function randomToken() {
  return randomBytes(32).toString("base64url");
}

function providerConfig(provider: string): OAuthProviderConfig {
  const config = OAUTH_PROVIDERS[provider as OAuthProviderId];
  if (!config) throw new Error("oauth_provider_not_supported");
  return config;
}

async function assertProjectManager(projectId: string, userId: string) {
  const { data, error } = await db.from("projects").select("id,organization_id").eq("id", projectId).maybeSingle();
  if (error || !data) throw new Error("project_not_found");
  const membership = await db
    .from("organization_members")
    .select("role")
    .eq("organization_id", data.organization_id)
    .eq("user_id", userId)
    .maybeSingle();
  if (membership.error || !membership.data || !["Owner", "Admin", "Manager"].includes(String(membership.data.role))) {
    throw new Error("integration_management_forbidden");
  }
  return String(data.organization_id);
}

function buildScopes(config: OAuthProviderConfig) {
  const configured = process.env[`NINJA_OAUTH_SCOPES_${config.id.toUpperCase().replaceAll("-", "_")}`]
    ?.split(/[s,]+/)
    .map((scope) => scope.trim())
    .filter(Boolean);
  return configured?.length ? [...new Set(configured)] : [...config.defaultScopes];
}

export async function beginOAuth(input: {
  projectId: string;
  userId: string;
  provider: OAuthProviderId;
  redirectUri: string;
}) {
  const config = providerConfig(input.provider);
  const organizationId = await assertProjectManager(input.projectId, input.userId);
  const clientId = requiredEnv(config.clientIdEnv);
  const state = randomToken();
  const scopes = buildScopes(config);
  const codeVerifier = config.pkce ? randomToken() : null;

  await db.from("integration_oauth_states").insert({
    project_id: input.projectId,
    user_id: input.userId,
    provider_id: config.id,
    state_hash: hashOAuthState(state),
    ...(codeVerifier ? { code_verifier_ciphertext: encryptSecret(codeVerifier) } : {}),
    requested_scopes: scopes,
    redirect_uri: input.redirectUri,
    expires_at: new Date(Date.now() + 10 * 60_000).toISOString(),
  });

  const url = new URL(config.authorizationEndpoint);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", input.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("state", state);
  url.searchParams.set("scope", scopes.join(config.scopeSeparator));

  if (config.id.startsWith("google-")) {
    url.searchParams.set("access_type", "offline");
    url.searchParams.set("include_granted_scopes", "true");
    url.searchParams.set("prompt", "consent");
  }
  if (config.id === "tiktok-ads") url.searchParams.set("disable_auto_auth", "0");

  return { authorizationUrl: url.toString(), organizationId, scopes };
}

async function consumeOAuthState(state: string) {
  const stateHash = hashOAuthState(state);
  const { data, error } = await db
    .from("integration_oauth_states")
    .select("*")
    .eq("state_hash", stateHash)
    .is("consumed_at", null)
    .maybeSingle();
  if (error || !data) throw new Error("oauth_state_invalid");
  if (new Date(String(data.expires_at)).getTime() <= Date.now()) throw new Error("oauth_state_expired");

  const consumed = await db
    .from("integration_oauth_states")
    .update({ consumed_at: new Date().toISOString() })
    .eq("id", data.id)
    .is("consumed_at", null)
    .select("id")
    .maybeSingle();
  if (consumed.error || !consumed.data) throw new Error("oauth_state_already_consumed");

  return data;
}

function jsonRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? value as Record<string, unknown> : {};
}

async function exchangeCode(config: OAuthProviderConfig, code: string, redirectUri: string, codeVerifier?: string) {
  const body = new URLSearchParams({
    client_id: requiredEnv(config.clientIdEnv),
    client_secret: requiredEnv(config.clientSecretEnv),
    code,
    grant_type: "authorization_code",
    redirect_uri: redirectUri,
  });
  if (codeVerifier) body.set("code_verifier", codeVerifier);

  const response = await fetch(config.tokenEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const payload = jsonRecord(await response.json().catch(() => null));
  if (!response.ok) throw new Error(`oauth_token_exchange_failed:${response.status}`);
  return payload;
}

async function resolveAccountIdentity(provider: OAuthProviderId, accessToken: string, payload: Record<string, unknown>) {
  if (provider.startsWith("google-")) {
    const response = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (response.ok) {
      const profile = jsonRecord(await response.json());
      return { id: String(profile.sub ?? ""), name: typeof profile.email === "string" ? profile.email : undefined };
    }
  }
  if (provider === "tiktok-ads") {
    return { id: String(payload.open_id ?? ""), name: undefined };
  }
  if (provider === "meta-ads") {
    return { id: String(payload.user_id ?? ""), name: undefined };
  }
  const fallback = String(payload.user_id ?? payload.id ?? "");
  return { id: fallback, name: undefined };
}

export async function completeOAuth(input: { state: string; code: string }) {
  const state = await consumeOAuthState(input.state);
  const config = providerConfig(String(state.provider_id));
  const codeVerifier = state.code_verifier_ciphertext ? decryptSecret(String(state.code_verifier_ciphertext)) : undefined;
  const payload = await exchangeCode(config, input.code, String(state.redirect_uri), codeVerifier);
  const accessToken = String(payload.access_token ?? "");
  if (!accessToken) throw new Error("oauth_access_token_missing");

  const identity = await resolveAccountIdentity(config.id, accessToken, payload);
  if (!identity.id) throw new Error("oauth_account_identity_missing");

  const refreshToken = typeof payload.refresh_token === "string" ? payload.refresh_token : null;
  const expiresIn = Number(payload.expires_in);
  const refreshExpiresIn = Number(payload.refresh_expires_in);
  const scopes = typeof payload.scope === "string"
    ? payload.scope.split(/[\s,]+/).map((scope) => scope.trim()).filter(Boolean)
    : Array.isArray(payload.scope)
      ? payload.scope.filter((scope): scope is string => typeof scope === "string")
      : [];

  const organizationId = await assertProjectManager(String(state.project_id), String(state.user_id));
  const record = {
    project_id: String(state.project_id),
    organization_id: organizationId,
    provider_id: config.id,
    provider_account_id: identity.id,
    account_name: identity.name ?? null,
    status: "connected",
    scopes: [...new Set(scopes.length ? scopes : (state.requested_scopes as string[]))],
    token_type: typeof payload.token_type === "string" ? payload.token_type : "Bearer",
    access_token_ciphertext: encryptSecret(accessToken),
    ...(refreshToken ? { refresh_token_ciphertext: encryptSecret(refreshToken) } : {}),
    access_token_expires_at: Number.isFinite(expiresIn) ? new Date(Date.now() + expiresIn * 1000).toISOString() : null,
    refresh_token_expires_at: Number.isFinite(refreshExpiresIn) ? new Date(Date.now() + refreshExpiresIn * 1000).toISOString() : null,
    metadata: {},
    last_error: null,
    last_verified_at: new Date().toISOString(),
    created_by: String(state.user_id),
    updated_at: new Date().toISOString(),
  };

  const result = await db.from("integration_connections").upsert(record, {
    onConflict: "project_id,provider_id,provider_account_id",
  }).select("id,project_id,provider_id,provider_account_id,account_name,status,scopes,token_type,access_token_expires_at,refresh_token_expires_at,last_verified_at,created_at,updated_at").single();

  if (result.error || !result.data) throw new Error("integration_connection_persist_failed");
  return result.data;
}

export async function listIntegrationConnections(projectId: string, userId: string) {
  await assertProjectManager(projectId, userId);
  const result = await db.from("integration_connections")
    .select("id,project_id,provider_id,provider_account_id,account_name,status,scopes,token_type,access_token_expires_at,refresh_token_expires_at,last_verified_at,created_at,updated_at")
    .eq("project_id", projectId);
  if (result.error) throw new Error("integration_connections_read_failed");
  return result.data ?? [];
}

export async function getStoredAccessToken(connectionId: string, projectId: string, userId: string) {
  await assertProjectManager(projectId, userId);
  const result = await db.from("integration_connections").select("access_token_ciphertext,status,access_token_expires_at").eq("id", connectionId).eq("project_id", projectId).maybeSingle();
  if (result.error || !result.data) throw new Error("integration_connection_not_found");
  if (String(result.data.status) === "revoked") throw new Error("integration_connection_revoked");
  return decryptSecret(String(result.data.access_token_ciphertext));
}

export async function disconnectIntegration(input: { connectionId: string; projectId: string; userId: string }) {
  await assertProjectManager(input.projectId, input.userId);
  const result = await db.from("integration_connections")
    .update({ status: "revoked", access_token_ciphertext: encryptSecret("revoked"), refresh_token_ciphertext: null, last_error: null, updated_at: new Date().toISOString() })
    .eq("id", input.connectionId)
    .eq("project_id", input.projectId)
    .select("id,status")
    .maybeSingle();
  if (result.error || !result.data) throw new Error("integration_connection_not_found");
  return result.data;
}
