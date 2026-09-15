import { randomBytes, createHash } from "node:crypto";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { isApiKeyUsable, type ApiKeyRecord } from "./ninja-api-key-policy";
import type { ApiScope } from "./ninja-public-api-contract";

const KEY_PREFIX = "ninja_live_";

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

  const { data, error } = await supabaseAdmin
    .from("ninja_api_keys")
    .insert({
      project_id: input.projectId,
      name: input.name.trim(),
      key_prefix: keyPrefix,
      key_hash: keyHash,
      scopes: [...new Set(input.scopes)],
      expires_at: input.expiresAt ?? null,
    })
    .select("id, project_id, name, scopes, expires_at")
    .single();

  if (error) throw new Error(`Failed to create API key: ${error.message}`);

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
  const { data, error } = await supabaseAdmin
    .from("ninja_api_keys")
    .select("id, project_id, scopes, revoked_at, expires_at")
    .eq("key_hash", keyHash)
    .maybeSingle();

  if (error || !data) return null;

  const record: ApiKeyRecord = {
    id: data.id,
    projectId: data.project_id,
    scopes: data.scopes as ApiScope[],
    revokedAt: data.revoked_at,
    expiresAt: data.expires_at,
  };

  if (!isApiKeyUsable(record, requiredScope)) return null;

  void supabaseAdmin
    .from("ninja_api_keys")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", record.id);

  return record;
}

export async function revokeNinjaApiKey(id: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from("ninja_api_keys")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw new Error(`Failed to revoke API key: ${error.message}`);
}
