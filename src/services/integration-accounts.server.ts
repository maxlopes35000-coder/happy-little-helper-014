import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  isRefreshDue,
  planRefreshFailure,
  PROVIDER_TIMEOUT_MS,
  REFRESH_LEASE_SECONDS,
  safeRefreshError,
  validateRefreshPayload,
} from "./oauth-refresh-lease";

export type OAuthProviderId =
  | "meta-ads"
  | "google-ads"
  | "google-analytics"
  | "search-console"
  | "google-organic"
  | "tiktok-ads"
  | "github-code"
  | "mercado-livre";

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
  "mercado-livre": {
    id: "mercado-livre",
    clientIdEnv: "MERCADOLIVRE_CLIENT_ID",
    clientSecretEnv: "MERCADOLIVRE_CLIENT_SECRET",
    authorizationEndpoint: "https://auth.mercadolivre.com.br/authorization",
    tokenEndpoint: "https://api.mercadolibre.com/oauth/token",
    defaultScopes: ["read", "offline_access"],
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
};

type Db = {
  rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }>;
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
  gt: (column: string, value: unknown) => Query;
  in: (column: string, values: unknown[]) => Query;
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

async function exchangeCode(config: OAuthProviderConfig, code: string, redirectUri: string, codeVerifier?: string) {
  const body = config.id === "tiktok-ads"
    ? new URLSearchParams({
        app_id: requiredEnv(config.clientIdEnv),
        secret: requiredEnv(config.clientSecretEnv),
        auth_code: code,
      })
    : new URLSearchParams({
        client_id: requiredEnv(config.clientIdEnv),
        client_secret: requiredEnv(config.clientSecretEnv),
        code,
        grant_type: "authorization_code",
        redirect_uri: redirectUri,
      });
  if (codeVerifier) body.set("code_verifier", codeVerifier);

  const response = await fetch(config.tokenEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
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

/**
 * Access token for shared public Radar collectors. Tokens remain encrypted at rest;
 * refresh is delegated to the same lease-protected OAuth refresh path as other providers.
 */
export async function getConnectedProviderAccess(provider: OAuthProviderId): Promise<{ accessToken: string; projectId: string } | null> {
  const { data, error } = await supabaseAdmin.from("integration_connections")
    .select("id,project_id,access_token_expires_at")
    .eq("provider_id", provider)
    .eq("status", "connected")
    .order("updated_at", { ascending: false })
    .limit(1);
  if (error) throw new Error("integration_connection_lookup_failed");
  const row = Array.isArray(data) ? data[0] as Record<string, unknown> | undefined : undefined;
  if (!row?.id || typeof row.project_id !== "string") return null;
  const connectionId = String(row.id);
  const projectId = row.project_id;
  const expiresAt = typeof row.access_token_expires_at === "string" ? Date.parse(row.access_token_expires_at) : Number.NaN;
  if (Number.isFinite(expiresAt) && expiresAt <= Date.now() + 5 * 60_000) {
    await refreshIntegrationConnection(connectionId);
  }
  const current = await supabaseAdmin.from("integration_connections")
    .select("status,access_token_ciphertext,access_token_expires_at")
    .eq("id", connectionId)
    .maybeSingle();
  if (current.error || !current.data || current.data.status !== "connected" || !current.data.access_token_ciphertext) return null;
  const currentExpiry = typeof current.data.access_token_expires_at === "string" ? Date.parse(current.data.access_token_expires_at) : Number.NaN;
  if (Number.isFinite(currentExpiry) && currentExpiry <= Date.now()) return null;
  return { accessToken: decryptSecret(String(current.data.access_token_ciphertext)), projectId };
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

async function fetchRefreshPayload(config: OAuthProviderConfig, refreshToken: string) {
  const body = config.id === "tiktok-ads"
    ? new URLSearchParams({
        app_id: requiredEnv(config.clientIdEnv),
        secret: requiredEnv(config.clientSecretEnv),
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      })
    : new URLSearchParams({
        client_id: requiredEnv(config.clientIdEnv),
        client_secret: requiredEnv(config.clientSecretEnv),
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      });
  let response: Response;
  try {
    response = await fetch(config.tokenEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
    });
  } catch {
    throw new Error("oauth_refresh_network_or_timeout");
  }
  const payload = jsonRecord(await response.json().catch(() => null));
  if (!response.ok) {
    const code = String(payload.error ?? `http_${response.status}`).replace(/[^a-z0-9_]/gi, "_").slice(0, 60);
    throw new Error(`oauth_refresh_failed:${code}`);
  }
  return validateRefreshPayload(payload);
}

type ClaimedConnection = {
  id: string;
  project_id: string;
  organization_id: string;
  provider_id: string;
  created_by: string | null;
  refresh_attempts: number | null;
};

export type RefreshOutcome =
  | { id: string; status: "connected"; refreshed: true; last_refresh_at: string; next_refresh_at: string | null; access_token_expires_at: string | null }
  | { id: string; refreshed: false; skipped: "lease_held_or_not_eligible" | "lease_lost" };

async function releaseRefreshLease(connectionId: string, owner: string) {
  // Libera só se ainda for nossa; nunca apaga a lease de outro worker.
  await db.rpc("ninja_release_integration_refresh", { p_connection_id: connectionId, p_owner: owner }).then(() => undefined, () => undefined);
}

/**
 * Renovação protegida por lease atômica (docs/oauth-refresh-lease).
 * 1) adquire a lease no banco; 2) só então lê/decifra o refresh token; 3) chama o provedor com timeout;
 * 4) grava apenas se a lease ainda é deste worker; 5) libera com condição de dono; 6) audita sem tokens.
 * Sem a função no banco, falha fechado: nenhuma chamada ao provedor acontece.
 */
export async function refreshIntegrationConnection(connectionId: string): Promise<RefreshOutcome> {
  const owner = `w_${randomBytes(16).toString("hex")}`;
  const claim = await db.rpc("ninja_claim_integration_refresh", {
    p_connection_id: connectionId,
    p_owner: owner,
    p_lease_seconds: REFRESH_LEASE_SECONDS,
  });
  if (claim.error) throw new Error("integration_refresh_lease_unavailable");
  const claimedRows = Array.isArray(claim.data) ? claim.data as ClaimedConnection[] : [];
  const claimed = claimedRows[0];
  if (!claimed) {
    const current = await db.from("integration_connections").select("id,status").eq("id", connectionId).maybeSingle();
    if (current.error || !current.data) throw new Error("integration_connection_not_found");
    if (String(current.data.status) === "revoked") throw new Error("integration_connection_revoked");
    return { id: connectionId, refreshed: false, skipped: "lease_held_or_not_eligible" };
  }

  const audit = (action: string, outcome: "success" | "failure" | "blocked", safeMetadata: Record<string, unknown>) =>
    auditIntegration({
      projectId: String(claimed.project_id), organizationId: String(claimed.organization_id),
      connectionId, ...(claimed.created_by ? { userId: String(claimed.created_by) } : {}),
      providerId: String(claimed.provider_id), action, outcome, safeMetadata,
    }).catch(() => undefined);

  const config = providerConfig(String(claimed.provider_id));
  if (!config.supportsRefresh) {
    await db.from("integration_connections").update({
      status: "expired", sync_status: "stale", last_error: "refresh_not_supported", next_refresh_at: null,
      refresh_lock_owner: null, refresh_lock_expires_at: null, updated_at: new Date().toISOString(),
    }).eq("id", connectionId).eq("refresh_lock_owner", owner);
    await audit("token.refresh", "blocked", { reason: "refresh_not_supported" });
    throw new Error("integration_refresh_unavailable");
  }

  const attempt = Number(claimed.refresh_attempts ?? 0) + 1;
  let rotated = false;
  let providerAccepted = false;
  // Se alguém desconectar ou reconectar durante a renovação, o token gravado muda e nada é sobrescrito.
  let claimedCiphertext: string | null = null;
  try {
    const secretRow = await db.from("integration_connections")
      .select("refresh_token_ciphertext")
      .eq("id", connectionId).eq("refresh_lock_owner", owner).maybeSingle();
    if (secretRow.error || !secretRow.data?.refresh_token_ciphertext) throw new Error("integration_refresh_token_unavailable");
    claimedCiphertext = String(secretRow.data.refresh_token_ciphertext);
    const currentRefresh = decryptSecret(claimedCiphertext);

    const fresh = await fetchRefreshPayload(config, currentRefresh);
    providerAccepted = true;
    rotated = fresh.rotatedRefreshToken !== null;
    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const patch = {
      status: "connected",
      access_token_ciphertext: encryptSecret(fresh.accessToken),
      refresh_token_ciphertext: encryptSecret(fresh.rotatedRefreshToken ?? currentRefresh),
      access_token_expires_at: fresh.expiresInSeconds ? new Date(now + fresh.expiresInSeconds * 1000).toISOString() : null,
      refresh_attempts: 0,
      next_refresh_at: fresh.expiresInSeconds ? new Date(now + Math.max(30, fresh.expiresInSeconds - 300) * 1000).toISOString() : null,
      last_refresh_at: nowIso,
      last_verified_at: nowIso,
      last_error: null,
      sync_status: "healthy",
      refresh_lock_owner: null,
      refresh_lock_expires_at: null,
      updated_at: nowIso,
    };
    const persist = () => db.from("integration_connections").update(patch)
      .eq("id", connectionId).eq("refresh_lock_owner", owner).gt("refresh_lock_expires_at", new Date().toISOString())
      .in("status", ["connected", "error"]).eq("refresh_token_ciphertext", claimedCiphertext)
      .select("id,status,last_refresh_at,next_refresh_at,access_token_expires_at").maybeSingle();
    let saved = await persist();
    if (saved.error) saved = await persist(); // uma nova tentativa para falha momentânea de gravação
    if (saved.error) throw new Error(rotated ? "integration_refresh_persist_failed_after_rotation" : "integration_refresh_persist_failed");
    if (!saved.data) {
      // Perdemos a lease (expirou e outro worker assumiu): não sobrescrever tokens mais novos.
      await audit("token.refresh", "blocked", { reason: "lease_lost", rotatedRefreshToken: rotated });
      return { id: connectionId, refreshed: false, skipped: "lease_lost" };
    }
    await audit("token.refresh", "success", { rotatedRefreshToken: rotated });
    return {
      id: connectionId, status: "connected", refreshed: true,
      last_refresh_at: String(saved.data.last_refresh_at),
      next_refresh_at: saved.data.next_refresh_at ? String(saved.data.next_refresh_at) : null,
      access_token_expires_at: saved.data.access_token_expires_at ? String(saved.data.access_token_expires_at) : null,
    };
  } catch (error) {
    const message = safeRefreshError(error);
    const plan = planRefreshFailure({ attempt, message, now: Date.now() });
    const failed = await db.from("integration_connections").update({
      status: plan.status,
      sync_status: plan.sync_status,
      refresh_attempts: plan.refresh_attempts,
      next_refresh_at: plan.next_refresh_at,
      last_error: plan.last_error,
      ...(plan.clearRefreshToken ? { refresh_token_ciphertext: null } : {}),
      refresh_lock_owner: null,
      refresh_lock_expires_at: null,
      updated_at: new Date().toISOString(),
    }).eq("id", connectionId).eq("refresh_lock_owner", owner).in("status", ["connected", "error"]).select("id").maybeSingle();
    if (failed.error || !failed.data) await releaseRefreshLease(connectionId, owner);
    await audit("token.refresh", "failure", {
      attempt, error: message.split(":")[0], code: message.split(":")[1] ?? null,
      providerAccepted, rotatedRefreshToken: rotated, nextStatus: plan.status,
    });
    throw new Error(message);
  }
}

export async function refreshDueIntegrationConnections(limit = 25) {
  const result = await db.from("integration_connections")
    .select("id,access_token_expires_at,next_refresh_at,status")
    .in("status", ["connected", "error"]).limit(limit);
  if (result.error) throw new Error("integration_connections_read_failed");
  const rows = (result.data ?? []) as Record<string, unknown>[];
  const now = Date.now();
  const due = rows.filter((row) => isRefreshDue(row, now));
  const results: Array<RefreshOutcome | { id: unknown; error: string }> = [];
  for (const row of due) {
    try { results.push(await refreshIntegrationConnection(String(row.id))); }
    catch (error) { results.push({ id: row.id, error: safeRefreshError(error) }); }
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

export async function getStoredAccessToken(connectionId: string, projectId: string, userId: string, expectedProvider?: OAuthProviderId) {
  await assertProjectManager(projectId, userId);
  const result = await db.from("integration_connections").select("access_token_ciphertext,status,access_token_expires_at,provider_id").eq("id", connectionId).eq("project_id", projectId).maybeSingle();
  if (result.error || !result.data) throw new Error("integration_connection_not_found");
  if (expectedProvider && result.data.provider_id !== expectedProvider) throw new Error("integration_provider_mismatch");
  if (String(result.data.status) === "revoked") throw new Error("integration_connection_revoked");
  if (!["connected", "error"].includes(String(result.data.status))) throw new Error("integration_connection_not_ready");
  const expiresAt = result.data.access_token_expires_at ? new Date(String(result.data.access_token_expires_at)).getTime() : 0;
  if (expiresAt && expiresAt <= Date.now() + 30_000) {
    try {
      await refreshIntegrationConnection(connectionId);
    } catch {
      throw new Error("integration_access_token_expired");
    }
    // Relê depois da renovação (nossa ou de outro worker); token ainda vencido não é entregue.
    const fresh = await db.from("integration_connections").select("access_token_ciphertext,access_token_expires_at,status,provider_id").eq("id", connectionId).eq("project_id", projectId).maybeSingle();
    const freshExpiry = fresh.data?.access_token_expires_at ? new Date(String(fresh.data.access_token_expires_at)).getTime() : 0;
    if (fresh.error || !fresh.data?.access_token_ciphertext || (expectedProvider && fresh.data.provider_id !== expectedProvider) || String(fresh.data.status) !== "connected" || (freshExpiry && freshExpiry <= Date.now() + 30_000)) {
      throw new Error("integration_access_token_expired");
    }
    return decryptSecret(String(fresh.data.access_token_ciphertext));
  }
  if (String(result.data.status) !== "connected" || !result.data.access_token_ciphertext) throw new Error("integration_connection_not_ready");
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
