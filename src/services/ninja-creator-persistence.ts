import { supabase } from "../integrations/supabase/client";
import type { CreatorDraft, CreatorRenderJob } from "./ninja-creator-engine";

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

export async function listCreatorProjects(projectId: string): Promise<CreatorProjectRecord[]> {
  if (!projectId.trim()) return [];
  const { data, error } = await supabase
    .from("creator_projects" as never)
    .select("id, project_id, name, status, format, preset, hook, created_at, updated_at")
    .eq("project_id", projectId)
    .order("updated_at", { ascending: false });

  if (error) throw error;
  return ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
    id: String(row.id),
    projectId: String(row.project_id),
    name: String(row.name),
    status: row.status as CreatorProjectRecord["status"],
    format: String(row.format),
    preset: String(row.preset),
    hook: String(row.hook),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  }));
}

export async function saveCreatorDraft(input: {
  projectId: string;
  name: string;
  draft: CreatorDraft;
  creatorProjectId?: string;
}): Promise<CreatorProjectRecord> {
  if (!input.projectId.trim() || !input.name.trim()) throw new Error("Creator project requires a project and name");

  const payload = {
    project_id: input.projectId,
    name: input.name.trim(),
    status: "draft" as const,
    format: input.draft.format.trim(),
    preset: input.draft.preset.trim(),
    hook: input.draft.hook.trim(),
  };

  const query = input.creatorProjectId
    ? supabase.from("creator_projects" as never).update(payload).eq("id", input.creatorProjectId).select("*").single()
    : supabase.from("creator_projects" as never).insert(payload).select("*").single();

  const { data, error } = await query;
  if (error) throw error;
  const row = data as Record<string, unknown>;
  return {
    id: String(row.id),
    projectId: String(row.project_id),
    name: String(row.name),
    status: row.status as CreatorProjectRecord["status"],
    format: String(row.format),
    preset: String(row.preset),
    hook: String(row.hook),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export async function createCreatorRenderRecord(input: {
  projectId: string;
  creatorProjectId: string;
  job: CreatorRenderJob;
}): Promise<string> {
  const { data, error } = await supabase
    .from("creator_renders" as never)
    .insert({
      project_id: input.projectId,
      creator_project_id: input.creatorProjectId,
      status: input.job.status === "draft" ? "draft" : input.job.status,
      provider: input.job.provider ?? null,
      output_url: null,
      error_code: input.job.error ?? null,
    })
    .select("id")
    .single();

  if (error) throw error;
  return String((data as Record<string, unknown>).id);
}
