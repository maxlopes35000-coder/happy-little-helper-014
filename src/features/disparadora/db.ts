import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type {
  DisparadoraChannel,
  ItemStatus,
  MediaType,
  SessionStatus,
} from "@/services/disparadora";

/**
 * Tipos locais da Sessão Disparadora. O `types.ts` gerado ainda não inclui as
 * tabelas de `20261208090000_disparadora_ninja.sql`; depois de aplicar a
 * migration, regenere os tipos oficiais do Supabase.
 */
export type SessionRow = {
  id: string;
  user_id: string;
  name: string;
  status: SessionStatus;
  min_gap_seconds: number;
  max_gap_seconds: number;
  loop: boolean;
  last_started_at: string | null;
  last_paused_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ItemRow = {
  id: string;
  user_id: string;
  session_id: string;
  position: number;
  channel: DisparadoraChannel;
  body: string;
  media_type: MediaType;
  media_url: string | null;
  creator_asset_id: string | null;
  target_label: string | null;
  target_url: string | null;
  status: ItemStatus;
  post_count: number;
  last_published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type RunRow = {
  id: number;
  user_id: string;
  session_id: string;
  item_id: string | null;
  channel: string;
  status: "published" | "skipped" | "failed";
  note: string | null;
  created_at: string;
};

type Table<Row> = {
  Row: Row;
  Insert: Partial<Row>;
  Update: Partial<Row>;
  Relationships: [];
};

type Schema = {
  public: {
    Tables: {
      disparadora_sessions: Table<SessionRow>;
      disparadora_items: Table<ItemRow>;
      disparadora_runs: Table<RunRow>;
    };
    // O cliente do Supabase exige Views/Functions para reconhecer o schema.
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
  };
};

export const disparadoraDb = supabase as unknown as SupabaseClient<Schema>;

export async function listSessions(): Promise<SessionRow[]> {
  const { data, error } = await disparadoraDb
    .from("disparadora_sessions")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as SessionRow[];
}

export async function createSession(input: {
  name: string;
  min_gap_seconds: number;
  max_gap_seconds: number;
  loop: boolean;
}): Promise<SessionRow> {
  const { data, error } = await disparadoraDb
    .from("disparadora_sessions")
    .insert(input)
    .select("*")
    .single();
  if (error) throw error;
  return data as SessionRow;
}

export async function updateSession(
  id: string,
  patch: Partial<Pick<SessionRow, "status" | "last_started_at" | "last_paused_at" | "min_gap_seconds" | "max_gap_seconds" | "loop" | "name">>,
): Promise<void> {
  const { error } = await disparadoraDb.from("disparadora_sessions").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteSession(id: string): Promise<void> {
  const { error } = await disparadoraDb.from("disparadora_sessions").delete().eq("id", id);
  if (error) throw error;
}

export async function listItems(sessionId: string): Promise<ItemRow[]> {
  const { data, error } = await disparadoraDb
    .from("disparadora_items")
    .select("*")
    .eq("session_id", sessionId)
    .order("position", { ascending: true });
  if (error) throw error;
  return (data ?? []) as ItemRow[];
}

export async function createItem(input: {
  session_id: string;
  position: number;
  channel: DisparadoraChannel;
  body: string;
  media_type: MediaType;
  media_url: string | null;
  creator_asset_id: string | null;
  target_label: string | null;
  target_url: string | null;
}): Promise<ItemRow> {
  const { data, error } = await disparadoraDb
    .from("disparadora_items")
    .insert(input)
    .select("*")
    .single();
  if (error) throw error;
  return data as ItemRow;
}

export async function updateItem(
  id: string,
  patch: Partial<
    Pick<ItemRow, "status" | "post_count" | "last_published_at" | "position" | "body" | "channel">
  >,
): Promise<void> {
  const { error } = await disparadoraDb.from("disparadora_items").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteItem(id: string): Promise<void> {
  const { error } = await disparadoraDb.from("disparadora_items").delete().eq("id", id);
  if (error) throw error;
}

export async function listRuns(sessionId: string): Promise<RunRow[]> {
  const { data, error } = await disparadoraDb
    .from("disparadora_runs")
    .select("*")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as RunRow[];
}

export async function logRun(input: {
  session_id: string;
  item_id: string;
  channel: DisparadoraChannel;
  status: "published" | "skipped" | "failed";
  note?: string | null;
}): Promise<void> {
  const { error } = await disparadoraDb.from("disparadora_runs").insert(input);
  if (error) throw error;
}
