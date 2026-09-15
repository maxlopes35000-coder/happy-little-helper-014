import { createHash, randomBytes } from "node:crypto";
import { isApiKeyUsable, type ApiKeyRecord } from "./ninja-api-key-policy";
import type { ApiScope } from "./ninja-public-api-contract";

const KEY_PREFIX = "ninja_live_";

type SupabaseEnv = { url: string; key: string };

function getSupabaseEnv(): SupabaseEnv {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!url || !key) throw new Error("Supabase server credentials are not configured");
  return { url: url.replace(/\/$/, ""), key };
}

async function rest<T>(path: string, init?: RequestInit): Promise<T> {
  const { url, key } = getSupabaseEnv();
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) throw new Error(`Supabase API error ${response.status}: ${await response.text()}`);
  const text = await response.text();
  return text ? (JSON.parse(text) as T) : (undefined as T);
}

function digest(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export type CreatedApiKey = {
  id: string;
  projectId: string;
  name: string;
  value: string;
  maskedValue: string;
  scopes: ApiScope[];
  expiresAt: string | null;
};

export async function createNinjaApiKey(input: {
  projectId: string;
  name: string;
  scopes: ApiScope[];
  expiresAt?: string | null;
}): Promise<CreatedApiKey> {
  const value = `${KEY_PREFIX}${randomBytes(32).toString("base64url")}`;
  const keyHash = digest(value);
  const keyPrefix = value.slice(0, 16);
  const rows = await rest<Array<{ id: string; project_id: string; name: string; scopes: string[]; expires_at: string | null }>>(
    "ninja_api_keys?select=id,project_id,name,scopes,expires_at",
    {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        project_id: input.projectId,
        name: input.name.trim(),
        key_prefix: keyPrefix,
        key_hash: keyHash,
        scopes: [...new Set(input.scopes)],
        expires_at: input.expiresAt ?? null,
      }),
    },
  );
  const data = rows[0];
  if (!data) throw new Error("API key was not created");
  return {
    id: data.id,
    projectId: data.project_id,
    name: data.name,
    value,
    maskedValue: `${keyPrefix}••••••••`,
    scopes: data.scopes as ApiScope[],
    expiresAt: data.expires_at,
  };
}

export async function authenticateNinjaApiKey(value: string, requiredScope: ApiScope): Promise<ApiKeyRecord | null> {
  const keyHash = digest(value);
  const rows = await rest<Array<{ id: string; project_id: string; scopes: string[]; revoked_at: string | null; expires_at: string | null }>>(
    `ninja_api_keys?select=id,project_id,scopes,revoked_at,expires_at&key_hash=eq.${encodeURIComponent(keyHash)}&limit=1`,
  );
  const data = rows[0];
  if (!data) return null;
  const record: ApiKeyRecord = {
    id: data.id,
    projectId: data.project_id,
    scopes: data.scopes as ApiScope[],
    revokedAt: data.revoked_at,
    expiresAt: data.expires_at,
  };
  if (!isApiKeyUsable(record, requiredScope)) return null;
  void rest<unknown>(`ninja_api_keys?id=eq.${encodeURIComponent(record.id)}`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ last_used_at: new Date().toISOString() }),
  }).catch(() => undefined);
  return record;
}

export async function revokeNinjaApiKey(id: string): Promise<void> {
  await rest<unknown>(`ninja_api_keys?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ revoked_at: new Date().toISOString() }),
  });
}
