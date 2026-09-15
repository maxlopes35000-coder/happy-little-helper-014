import { supabase } from "@/integrations/supabase/client";
import type { ApiScope } from "@/services/ninja-public-api-contract";

export type NinjaApiKeyRow = {
  id: string;
  project_id: string;
  name: string;
  key_prefix: string;
  scopes: ApiScope[];
  expires_at: string | null;
  revoked_at: string | null;
  last_used_at: string | null;
  created_at: string;
};

const PREFIX = "ninja_live_";

function randomToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `${PREFIX}${btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "")}`;
}

async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function listProjectApiKeys(projectId: string): Promise<NinjaApiKeyRow[]> {
  const { data, error } = await supabase
    .from("ninja_api_keys")
    .select("id,project_id,name,key_prefix,scopes,expires_at,revoked_at,last_used_at,created_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as NinjaApiKeyRow[];
}

export async function createProjectApiKey(input: {
  projectId: string;
  name: string;
  scopes: ApiScope[];
  expiresAt?: string | null;
}): Promise<{ key: string; row: NinjaApiKeyRow }> {
  const name = input.name.trim();
  const scopes = [...new Set(input.scopes)];
  if (!name || name.length > 80) throw new Error("O nome deve ter entre 1 e 80 caracteres.");
  if (!scopes.length) throw new Error("Selecione pelo menos um escopo.");
  if (input.expiresAt && Number.isNaN(Date.parse(input.expiresAt))) throw new Error("Data de expiração inválida.");

  const key = randomToken();
  const keyPrefix = key.slice(0, 16);
  const keyHash = await sha256(key);
  const { data, error } = await supabase
    .from("ninja_api_keys")
    .insert({ project_id: input.projectId, name, key_prefix: keyPrefix, key_hash: keyHash, scopes, expires_at: input.expiresAt ?? null })
    .select("id,project_id,name,key_prefix,scopes,expires_at,revoked_at,last_used_at,created_at")
    .single();
  if (error) throw error;
  return { key, row: data as NinjaApiKeyRow };
}

export async function revokeProjectApiKey(projectId: string, id: string): Promise<void> {
  const { error } = await supabase.from("ninja_api_keys").update({ revoked_at: new Date().toISOString() }).eq("project_id", projectId).eq("id", id).is("revoked_at", null);
  if (error) throw error;
}
