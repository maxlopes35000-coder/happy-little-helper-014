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

type ApiKeyDb = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (column: string, value: string) => {
        order: (column: string, options: { ascending: boolean }) => Promise<{ data: unknown[] | null; error: Error | null }>;
      };
    };
    insert: (values: Record<string, unknown>) => {
      select: (columns: string) => {
        single: () => Promise<{ data: unknown; error: Error | null }>;
      };
    };
    update: (values: Record<string, unknown>) => {
      eq: (column: string, value: string) => {
        eq: (column: string, value: string) => {
          is: (column: string, value: null) => Promise<{ error: Error | null }>;
        };
      };
    };
  };
};

const db = supabase as unknown as ApiKeyDb;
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

function parseRow(value: unknown): NinjaApiKeyRow {
  const row = value as Record<string, unknown>;
  return {
    id: String(row.id ?? ""),
    project_id: String(row.project_id ?? ""),
    name: String(row.name ?? ""),
    key_prefix: String(row.key_prefix ?? ""),
    scopes: Array.isArray(row.scopes) ? (row.scopes as ApiScope[]) : [],
    expires_at: typeof row.expires_at === "string" ? row.expires_at : null,
    revoked_at: typeof row.revoked_at === "string" ? row.revoked_at : null,
    last_used_at: typeof row.last_used_at === "string" ? row.last_used_at : null,
    created_at: String(row.created_at ?? ""),
  };
}

export async function listProjectApiKeys(projectId: string): Promise<NinjaApiKeyRow[]> {
  const result = await db
    .from("ninja_api_keys")
    .select("id,project_id,name,key_prefix,scopes,expires_at,revoked_at,last_used_at,created_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });
  if (result.error) throw result.error;
  return (result.data ?? []).map(parseRow);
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
  const values: Record<string, unknown> = {
    project_id: input.projectId,
    name,
    key_prefix: keyPrefix,
    key_hash: keyHash,
    scopes,
    expires_at: input.expiresAt ?? null,
  };
  const result = await db
    .from("ninja_api_keys")
    .insert(values)
    .select("id,project_id,name,key_prefix,scopes,expires_at,revoked_at,last_used_at,created_at")
    .single();
  if (result.error) throw result.error;
  return { key, row: parseRow(result.data) };
}

export async function revokeProjectApiKey(projectId: string, id: string): Promise<void> {
  const result = await db
    .from("ninja_api_keys")
    .update({ revoked_at: new Date().toISOString() })
    .eq("project_id", projectId)
    .eq("id", id)
    .is("revoked_at", null);
  if (result.error) throw result.error;
}
