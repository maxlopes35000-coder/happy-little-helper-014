import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "../integrations/supabase/client";
import type { Database } from "../integrations/supabase/types";
import type { CreatorDraft, CreatorRenderJob } from "./ninja-creator-engine";

type CreatorProjectRow = {
  Row: { id: string; project_id: string; name: string; status: "draft" | "ready" | "archived"; format: string; preset: string; hook: string; created_at: string; updated_at: string };
  Insert: { id?: string; project_id: string; name: string; status?: "draft" | "ready" | "archived"; format?: string; preset?: string; hook?: string; created_at?: string; updated_at?: string };
  Update: { id?: string; project_id?: string; name?: string; status?: "draft" | "ready" | "archived"; format?: string; preset?: string; hook?: string; created_at?: string; updated_at?: string };
  Relationships: [];
};

type CreatorRenderRow = {
  Row: { id: string; project_id: string; creator_project_id: string | null; status: "draft" | "queued" | "processing" | "completed" | "failed"; provider: string | null; output_url: string | null; error_code: string | null; created_at: string; updated_at: string };
  Insert: { id?: string; project_id: string; creator_project_id?: string | null; status?: CreatorRenderRow["Row"]["status"]; provider?: string | null; output_url?: string | null; error_code?: string | null; created_at?: string; updated_at?: string };
  Update: { id?: string; project_id?: string; creator_project_id?: string | null; status?: CreatorRenderRow["Row"]["status"]; provider?: string | null; output_url?: string | null; error_code?: string | null; updated_at?: string };
  Relationships: [];
};

type CreatorDatabase = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Tables"> & {
    Tables: Database["public"]["Tables"] & { creator_projects: CreatorProjectRow; creator_renders: CreatorRenderRow };
  };
};

const creatorDb = supabase as unknown as SupabaseClient<CreatorDatabase>;

/** Persistence boundary for Creator Studio. Browser object URLs remain transient; durable state lives in Supabase. */
export type CreatorProjectRecord = {
  id: string;
  projectId: string;
  name: string;
  status: "draft" | "ready" | "archived";
  format: string;
  preset: string;
  hook: string;
  createdAt: string;
  updatedAt: string;
};

function mapProject(row: CreatorProjectRow["Row"]): CreatorProjectRecord {
  return { id: row.id, projectId: row.project_id, name: row.name, status: row.status, format: row.format, preset: row.preset, hook: row.hook, createdAt: row.created_at, updatedAt: row.updated_at };
}

export async function listCreatorProjects(projectId: string): Promise<CreatorProjectRecord[]> {
  if (!projectId.trim()) return [];
  const { data, error } = await creatorDb.from("creator_projects").select("id, project_id, name, status, format, preset, hook, created_at, updated_at").eq("project_id", projectId).order("updated_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapProject);
}

export async function saveCreatorDraft(input: { projectId: string; name: string; draft: CreatorDraft; creatorProjectId?: string }): Promise<CreatorProjectRecord> {
  if (!input.projectId.trim() || !input.name.trim()) throw new Error("Creator project requires a project and name");
  const payload: CreatorProjectRow["Insert"] = { project_id: input.projectId, name: input.name.trim(), status: "draft", format: input.draft.format.trim(), preset: input.draft.preset.trim(), hook: input.draft.hook.trim() };
  const query = input.creatorProjectId
    ? creatorDb.from("creator_projects").update(payload).eq("id", input.creatorProjectId).select("*").single()
    : creatorDb.from("creator_projects").insert(payload).select("*").single();
  const { data, error } = await query;
  if (error) throw error;
  return mapProject(data);
}

export async function createCreatorRenderRecord(input: { projectId: string; creatorProjectId: string; job: CreatorRenderJob }): Promise<string> {
  const status: CreatorRenderRow["Row"]["status"] = input.job.status === "draft" || input.job.status === "not_connected" ? "draft" : input.job.status;
  const { data, error } = await creatorDb.from("creator_renders").insert({ project_id: input.projectId, creator_project_id: input.creatorProjectId, status, provider: input.job.provider ?? null, output_url: null, error_code: input.job.error ?? null }).select("id").single();
  if (error) throw error;
  return data.id;
}
