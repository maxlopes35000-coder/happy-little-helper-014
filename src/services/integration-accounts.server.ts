import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from "node:crypto";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type OAuthProviderId =
  | "meta-ads"
  | "google-ads"
  | "google-analytics"
  | "search-console"
  | "google-organic"
  | "tiktok-ads"
  | "github-code"
  | "webflow"
  | "klaviyo"
  | "canva";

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
  pkceMethod?: "S256" | "s256";
  tokenAuthMethod?: "body" | "basic";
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
  "google-organic": {
    id: "google-organic",
    clientIdEnv: "GOOGLE_OAUTH_CLIENT_ID",
    clientSecretEnv: "GOOGLE_OAUTH_CLIENT_SECRET",
    authorizationEndpoint: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenEndpoint: "https://oauth2.googleapis.com/token",
    defaultScopes: [
      "openid",
      "email",
      "https://www.googleapis.com/auth/webmasters",
      "https://www.googleapis.com/auth/indexing",
      "https://www.googleapis.com/auth/content",
      "https://www.googleapis.com/auth/youtube.upload",
      "https://www.googleapis.com/auth/business.manage",
    ],
    scopeSeparator: " ",
    supportsRefresh: true,
    pkce: false,
  },
  "github-code": {
    id: "github-code",
    clientIdEnv: "GITHUB_OAUTH_CLIENT_ID",
    clientSecretEnv: "GITHUB_OAUTH_CLIENT_SECRET",
    authorizationEndpoint: "https://github.com/login/oauth/authorize",
    tokenEndpoint: "https://github.com/login/oauth/access_token",
    defaultScopes: ["read:user"],
    scopeSeparator: " ",
    supportsRefresh: false,
    pkce: false,
  },
  "tiktok-ads": {
    id: "tiktok-ads",
    clientIdEnv: "TIKTOK_CLIENT_KEY",
    clientSecretEnv: "TIKTOK_CLIENT_SECRET",
    authorizationEndpoint: "https://www.tiktok.com/v2/auth/authorize/",
    tokenEndpoint: "https://business-api.tiktok.com/open_api/v1.3/oauth2/access_token/",
    defaultScopes: [],
    scopeSeparator: ",",
    supportsRefresh: true,
    pkce: false,
  },
  webflow: {
    id: "webflow",
    clientIdEnv: "WEBFLOW_CLIENT_ID",
    clientSecretEnv: "WEBFLOW_CLIENT_SECRET",
    authorizationEndpoint: "https://webflow.com/oauth/authorize",
    tokenEndpoint: "https://api.webflow.com/oauth/access_token",
    defaultScopes: ["sites:read"],
    scopeSeparator: " ",
    supportsRefresh: false,
    pkce: false,
    tokenAuthMethod: "body",
  },
  klaviyo: {
    id: "klaviyo",
    clientIdEnv: "KLAVIYO_CLIENT_ID",
    clientSecretEnv: "KLAVIYO_CLIENT_SECRET",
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
    pkceMethod: "S256",
    tokenAuthMethod: "basic",
  },
  canva: {
    id: "canva",
    clientIdEnv: "CANVA_CLIENT_ID",
    clientSecretEnv: "CANVA_CLIENT_SECRET",
    authorizationEndpoint: "https://www.canva.com/api/oauth/authorize",
    tokenEndpoint: "https://api.canva.com/rest/v1/oauth/token",
    defaultScopes: ["profile:read", "asset:read", "design:meta:read", "folder:read"],
    scopeSeparator: " ",
    supportsRefresh: true,
    pkce: true,
    pkceMethod: "S256",
    tokenAuthMethod: "basic",
  },
};

type Db = {
  rpc: (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { message?: string } | null }>;
  from: (table: string) => {
    select: (...args: unknown[]) => Query;
    insert: (value: unknown) => Query;
    update: (value: unknown) => Query;
    delete: () => Query;
    upsert: (value: unknown, options?: unknown) => Query;
  };
};
type Query = PromiseLike<{ data: unknown; error: { message?: string } | null }> & {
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
  if (/^[0-9a-f]{64}$/i.test(raw)) return Buffer.from(raw, "hex");
  const decoded = Buffer.from(raw, "base64");
  if (decoded.length === 32 && /^[A-Za-z0-9+/]{43}=?$/.test(raw)) return decoded;
  // Generated random secrets (≥32 chars, any alphabet) are stretched to 32 bytes with SHA-256.
  if (raw.length >= 32) return createHash("sha256").update(raw, "utf8").digest();
  throw new Error("integration_encryption_key_must_be_32_bytes");
}

export function encryptSecret(value: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString("base64url")}.${tag.toString("base64url")}.${ciphertext.toString("base64url")}`;
}

export function decryptSecret(value: string): string {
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
    ?.split(/[\s,]+/)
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
  const codeChallenge = codeVerifier
    ? createHash("sha256").update(codeVerifier, "utf8").digest("base64url")
    : null;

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

  const authorizationEndpoint = config.id === "tiktok-ads"
    ? requiredEnv("TIKTOK_ADVERTISER_AUTH_URL")
    : config.authorizationEndpoint;
  const url = new URL(authorizationEndpoint);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", input.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("state", state);
  if (codeChallenge) {
    url.searchParams.set("code_challenge", codeChallenge);
    url.searchParams.set("code_challenge_method", config.pkceMethod ?? "S256");
  }
  if (!(config.id === "tiktok-ads" && process.env.TIKTOK_ADVERTISER_AUTH_URL)) {
    url.searchParams.set("scope", scopes.join(config.scopeSeparator));
  }

  if (config.id.startsWith("google-")) {
    url.searchParams.set("access_type", "offline");
    url.searchParams.set("include_granted_scopes", "true");
    url.searchParams.set("prompt", "consent");
  }
  if (config.id === "tiktok-ads") {
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("response_type", "code");
  }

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

export async function exchangeCode(config: OAuthProviderConfig, code: string, redirectUri: string, codeVerifier?: string) {
  const clientId = requiredEnv(config.clientIdEnv);
  const clientSecret = requiredEnv(config.clientSecretEnv);
  const headers: Record<string, string> = {
    "Content-Type": "application/x-www-form-urlencoded",
    Accept: "application/json",
  };
  const body = new URLSearchParams();

  if (config.id === "tiktok-ads") {
    body.set("app_id", clientId);
    body.set("secret", clientSecret);
    body.set("auth_code", code);
  } else {
    body.set("code", code);
    if (config.id !== "webflow") body.set("grant_type", "authorization_code");
    body.set("redirect_uri", redirectUri);
    if (config.tokenAuthMethod === "basic") {
      headers.Authorization = `Basic ${Buffer.from(`${clientId}:${clientSecret}`, "utf8").toString("base64")}`;
    } else {
      body.set("client_id", clientId);
      body.set("client_secret", clientSecret);
    }
    if (codeVerifier) body.set("code_verifier", codeVerifier);
  }

  const response = await fetch(config.tokenEndpoint, { method: "POST", headers, body });
  const payload = jsonRecord(await response.json().catch(() => null));
  if (!response.ok) throw new Error(`oauth_token_exchange_failed:${response.status}`);
  return payload;
}

export async function resolveAccountIdentity(provider: OAuthProviderId, accessToken: string, payload: Record<string, unknown>) {
  if (provider === "webflow") {
    const response = await fetch("https://api.webflow.com/v2/sites", {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
    });
    const result = jsonRecord(await response.json().catch(() => null));
    const sites = Array.isArray(result.sites) ? result.sites : [];
    const first = jsonRecord(sites[0]);
    const id = String(first.id ?? "");
    if (!response.ok || !id) throw new Error("webflow_site_identity_missing");
    return { id, name: typeof first.displayName === "string" ? first.displayName : typeof first.name === "string" ? first.name : undefined };
  }
  if (provider === "klaviyo") {
    const revision = process.env.KLAVIYO_API_REVISION?.trim() || "2026-07-15";
    const response = await fetch("https://a.klaviyo.com/api/accounts", {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json", revision },
    });
    const result = jsonRecord(await response.json().catch(() => null));
    const accounts = Array.isArray(result.data) ? result.data : [];
    const first = jsonRecord(accounts[0]);
    const attributes = jsonRecord(first.attributes);
    const id = String(first.id ?? "");
    if (!response.ok || !id) throw new Error("klaviyo_account_identity_missing");
    return { id, name: typeof attributes.name === "string" ? attributes.name : undefined };
  }
  if (provider === "canva") {
    const response = await fetch("https://api.canva.com/rest/v1/users/me", {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
    });
    const result = jsonRecord(await response.json().catch(() => null));
    const teamUser = jsonRecord(result.team_user);
    const id = String(teamUser.user_id ?? "");
    if (!response.ok || !id) throw new Error("canva_user_identity_missing");
    return { id, name: typeof teamUser.team_id === "string" ? `Team ${teamUser.team_id}` : undefined };
  }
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
    const appId = requiredEnv("TIKTOK_CLIENT_KEY");
    const secret = requiredEnv("TIKTOK_CLIENT_SECRET");
    const response = await fetch(`https://business-api.tiktok.com/open_api/v1.3/oauth2/advertiser/get/?app_id=${encodeURIComponent(appId)}&secret=${encodeURIComponent(secret)}`, {
      headers: { "Access-Token": accessToken },
    });
    const data = jsonRecord(await response.json().catch(() => null));
    const rawList: unknown = jsonRecord(data.data).list;
    const list = Array.isArray(rawList) ? rawList : [];
    const first = jsonRecord(list[0]);
    if (!response.ok || Number(data.code ?? 0) !== 0 || !first.advertiser_id) {
      throw new Error("tiktok_advertiser_identity_missing");
    }
    return {
      id: String(first.advertiser_id),
      name: typeof first.advertiser_name === "string" ? first.advertiser_name : undefined,
    };
  }
  if (provider === "github-code") {
    const response = await fetch("https://api.github.com/user", { headers: { Authorization: "Bearer " + accessToken, Accept: "application/vnd.github+json" } });
    if (response.ok) {
      const profile = jsonRecord(await response.json());
      return { id: String(profile.id ?? ""), name: typeof profile.login === "string" ? profile.login : undefined };
    }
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

  const refreshToken = config.supportsRefresh && typeof payload.refresh_token === "string" ? payload.refresh_token : null;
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

async function auditIntegration(input: {
  projectId: string;
  organizationId: string;
  connectionId?: string;
  userId?: string;
  providerId: string;
  action: string;
  outcome: "success" | "failure" | "blocked";
  safeMetadata?: Record<string, unknown>;
}) {
  await db.from("integration_audit_logs").insert({
    project_id: input.projectId,
    organization_id: input.organizationId,
    connection_id: input.connectionId ?? null,
    actor_user_id: input.userId ?? null,
    provider_id: input.providerId,
    action: input.action,
    outcome: input.outcome,
    safe_metadata: input.safeMetadata ?? {},
  });
}

function backoffMs(attempt: number) {
  return Math.min(60 * 60_000, Math.max(30_000, 2 ** Math.min(attempt, 10) * 1_000));
}

export async function refreshAccessToken(config: OAuthProviderConfig, refreshToken: string) {
  const clientId = requiredEnv(config.clientIdEnv);
  const clientSecret = requiredEnv(config.clientSecretEnv);
  const headers: Record<string, string> = { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" };
  const body = new URLSearchParams();
  if (config.id === "tiktok-ads") {
    body.set("app_id", clientId);
    body.set("secret", clientSecret);
  } else if (config.tokenAuthMethod === "basic") {
    headers.Authorization = `Basic ${Buffer.from(`${clientId}:${clientSecret}`, "utf8").toString("base64")}`;
  } else {
    body.set("client_id", clientId);
    body.set("client_secret", clientSecret);
  }
  body.set("refresh_token", refreshToken);
  body.set("grant_type", "refresh_token");
  const response = await fetch(config.tokenEndpoint, { method: "POST", headers, body, signal: AbortSignal.timeout(25_000) });
  const payload = jsonRecord(await response.json().catch(() => null));
  if (!response.ok) {
    const code = String(payload.error ?? "refresh_failed").slice(0, 80);
    throw new Error(`oauth_refresh_failed:${code}`);
  }
  const accessToken = String(payload.access_token ?? "");
  if (!accessToken) throw new Error("oauth_refresh_access_token_missing");
  return payload;
}

export async function refreshIntegrationConnection(connectionId: string) {
  // The database claim is acquired BEFORE decrypting/consuming a rotating provider token.
  // A random owner plus an expiring lease prevents two workers from using the same token.
  const lockOwner = randomUUID();
  const claim = await db.rpc("ninja_claim_integration_refresh", {
    _connection_id: connectionId,
    _lock_owner: lockOwner,
    _lease_seconds: 60,
  });
  if (claim.error) throw new Error("integration_refresh_lock_unavailable");
  if (claim.data !== true) throw new Error("integration_refresh_already_running");

  let row: Record<string, unknown> | null = null;
  try {
    const result = await db.from("integration_connections")
      .select("id,project_id,organization_id,provider_id,created_by,status,refresh_token_ciphertext,refresh_attempts")
      .eq("id", connectionId).maybeSingle();
    if (result.error || !result.data) throw new Error("integration_connection_not_found");
    row = result.data;
    if (String(row.status) === "revoked") throw new Error("integration_connection_revoked");

    const config = providerConfig(String(row.provider_id));
    if (!config.supportsRefresh || !row.refresh_token_ciphertext) {
      const blocked = await db.from("integration_connections").update({
        status: "expired",
        sync_status: "stale",
        last_error: "refresh_not_supported_or_refresh_token_missing",
        next_refresh_at: null,
        refresh_lock_owner: null,
        refresh_lock_expires_at: null,
        updated_at: new Date().toISOString(),
      }).eq("id", connectionId).eq("refresh_lock_owner", lockOwner)
        .select("id").maybeSingle();
      if (blocked.error || !blocked.data) throw new Error("integration_refresh_lock_lost");
      await auditIntegration({
        projectId: String(row.project_id), organizationId: String(row.organization_id),
        connectionId, userId: String(row.created_by), providerId: config.id,
        action: "token.refresh", outcome: "blocked",
        safeMetadata: { reason: "refresh_not_supported_or_refresh_token_missing" },
      });
      throw new Error("integration_refresh_unavailable");
    }

    const attempt = Number(row.refresh_attempts ?? 0) + 1;
    try {
      const oldRefreshToken = decryptSecret(String(row.refresh_token_ciphertext));
      const payload = await refreshAccessToken(config, oldRefreshToken);
      const accessToken = String(payload.access_token);
      const refreshToken = typeof payload.refresh_token === "string" ? payload.refresh_token : oldRefreshToken;
      const expiresIn = Number(payload.expires_in);
      const persisted = await db.from("integration_connections").update({
        status: "connected",
        access_token_ciphertext: encryptSecret(accessToken),
        refresh_token_ciphertext: encryptSecret(refreshToken),
        access_token_expires_at: Number.isFinite(expiresIn) ? new Date(Date.now() + expiresIn * 1000).toISOString() : null,
        refresh_attempts: 0,
        next_refresh_at: Number.isFinite(expiresIn) ? new Date(Date.now() + Math.max(30, expiresIn - 300) * 1000).toISOString() : null,
        last_refresh_at: new Date().toISOString(),
        last_verified_at: new Date().toISOString(),
        last_error: null,
        sync_status: "healthy",
        refresh_lock_owner: null,
        refresh_lock_expires_at: null,
        updated_at: new Date().toISOString(),
      }).eq("id", connectionId).eq("refresh_lock_owner", lockOwner)
        .select("id,status,last_refresh_at,next_refresh_at,access_token_expires_at").maybeSingle();
      if (persisted.error || !persisted.data) {
        // Lease ownership was lost (e.g. expiry/recovery). Never overwrite a newer token.
        throw new Error("integration_refresh_lock_lost");
      }
      await auditIntegration({
        projectId: String(row.project_id), organizationId: String(row.organization_id),
        connectionId, userId: String(row.created_by), providerId: config.id,
        action: "token.refresh", outcome: "success",
        safeMetadata: { rotatedRefreshToken: typeof payload.refresh_token === "string" },
      });
      return persisted.data;
    } catch (error) {
      const nextRefresh = new Date(Date.now() + backoffMs(attempt)).toISOString();
      const message = error instanceof Error ? error.message.slice(0, 180) : "oauth_refresh_failed";
      // Error state and lease release are conditional on still owning the lease.
      const failed = await db.from("integration_connections").update({
        status: attempt >= 3 ? "expired" : "connected",
        refresh_attempts: attempt,
        next_refresh_at: nextRefresh,
        last_error: message,
        sync_status: "error",
        refresh_lock_owner: null,
        refresh_lock_expires_at: null,
        updated_at: new Date().toISOString(),
      }).eq("id", connectionId).eq("refresh_lock_owner", lockOwner)
        .select("id").maybeSingle();
      if (failed.data) {
        await auditIntegration({
          projectId: String(row.project_id), organizationId: String(row.organization_id),
          connectionId, userId: String(row.created_by), providerId: config.id,
          action: "token.refresh", outcome: "failure",
          safeMetadata: { attempt, error: message.split(":")[0] },
        });
      }
      throw error;
    }
  } catch (error) {
    // Best-effort release for failures before the provider attempt; ownership check prevents
    // this worker from clearing a lease acquired by another worker.
    await db.from("integration_connections").update({
      refresh_lock_owner: null,
      refresh_lock_expires_at: null,
      updated_at: new Date().toISOString(),
    }).eq("id", connectionId).eq("refresh_lock_owner", lockOwner);
    throw error;
  }
}

export async function refreshDueIntegrationConnections(limit = 25) {
  const result = await db.from("integration_connections")
    .select("id,access_token_expires_at,next_refresh_at,status")
    .eq("status", "connected").limit(limit);
  if (result.error) throw new Error("integration_connections_read_failed");
  const rows = (result.data ?? []) as Record<string, unknown>[];
  const due = rows.filter((row) => {
    const next = row.next_refresh_at ? new Date(String(row.next_refresh_at)).getTime() : 0;
    const expiry = row.access_token_expires_at ? new Date(String(row.access_token_expires_at)).getTime() : 0;
    return (next > 0 && next <= Date.now()) || (expiry > 0 && expiry <= Date.now() + 5 * 60_000);
  });
  const results = [];
  for (const row of due) {
    try { results.push(await refreshIntegrationConnection(String(row.id))); }
    catch (error) { results.push({ id: row.id, error: error instanceof Error ? error.message : "refresh_failed" }); }
  }
  return results;
}

export async function markIntegrationSyncResult(input: {
  connectionId: string;
  ok: boolean;
  error?: string;
}) {
  const result = await db.from("integration_connections")
    .select("id,project_id,organization_id,provider_id,created_by")
    .eq("id", input.connectionId).maybeSingle();
  if (result.error || !result.data) throw new Error("integration_connection_not_found");
  const status = input.ok ? "healthy" : "error";
  await db.from("integration_connections").update({
    sync_status: status,
    last_sync_at: new Date().toISOString(),
    last_error: input.ok ? null : String(input.error ?? "integration_sync_failed").slice(0, 180),
    updated_at: new Date().toISOString(),
  }).eq("id", input.connectionId);
  await auditIntegration({
    projectId: String(result.data.project_id), organizationId: String(result.data.organization_id),
    connectionId: input.connectionId, userId: String(result.data.created_by),
    providerId: String(result.data.provider_id), action: "sync",
    outcome: input.ok ? "success" : "failure",
    safeMetadata: input.ok ? {} : { error: String(input.error ?? "integration_sync_failed").split(":")[0] },
  });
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
  const expiresAt = result.data.access_token_expires_at ? new Date(String(result.data.access_token_expires_at)).getTime() : 0;
  if (expiresAt && expiresAt <= Date.now() + 30_000) {
    try {
      const refreshed = await refreshIntegrationConnection(connectionId);
      const fresh = await db.from("integration_connections").select("access_token_ciphertext").eq("id", connectionId).maybeSingle();
      if (fresh.data?.access_token_ciphertext) return decryptSecret(String(fresh.data.access_token_ciphertext));
      if (refreshed) return decryptSecret(String((fresh.data ?? result.data).access_token_ciphertext));
    } catch {
      throw new Error("integration_access_token_expired");
    }
  }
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
