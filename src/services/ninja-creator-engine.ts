export type CreatorMediaKind = "image" | "video";
export type CreatorJobStatus = "draft" | "queued" | "processing" | "completed" | "failed" | "not_connected";

export type CreatorMedia = {
  id: string;
  name: string;
  kind: CreatorMediaKind;
  mimeType: string;
  sizeBytes: number;
};

export type CreatorClip = {
  mediaId: string;
  startSeconds: number;
  endSeconds: number;
};

export type CreatorDraft = {
  format: string;
  preset: string;
  hook: string;
  caption: string;
  clips: CreatorClip[];
};

export type CreatorRenderJob = {
  id: string;
  status: CreatorJobStatus;
  draft: CreatorDraft;
  provider?: string;
  createdAt: string;
  updatedAt: string;
  error?: string;
};

export function validateCreatorMedia(media: CreatorMedia): boolean {
  return Boolean(
    media.id.trim() &&
    media.name.trim() &&
    ["image", "video"].includes(media.kind) &&
    media.mimeType.trim() &&
    Number.isInteger(media.sizeBytes) &&
    media.sizeBytes >= 0,
  );
}

export function validateCreatorClip(clip: CreatorClip): boolean {
  return Boolean(
    clip.mediaId.trim() &&
    Number.isFinite(clip.startSeconds) &&
    Number.isFinite(clip.endSeconds) &&
    clip.startSeconds >= 0 &&
    clip.endSeconds > clip.startSeconds,
  );
}

export function validateCreatorDraft(draft: CreatorDraft): boolean {
  return Boolean(
    draft.format.trim() &&
    draft.preset.trim() &&
    draft.hook.trim() &&
    draft.caption.length <= 5000 &&
    draft.clips.every(validateCreatorClip),
  );
}

/** Creates a local draft intent only; it does not claim a render or publication occurred. */
export function createCreatorDraftJob(input: { id: string; draft: CreatorDraft; now: string }): CreatorRenderJob {
  if (!input.id.trim() || !validateCreatorDraft(input.draft)) throw new Error("Invalid creator draft");
  if (Number.isNaN(Date.parse(input.now))) throw new Error("Invalid creator timestamp");
  return {
    id: input.id,
    status: "draft",
    draft: input.draft,
    createdAt: input.now,
    updatedAt: input.now,
  };
}

export function markCreatorJobQueued(job: CreatorRenderJob, provider?: string): CreatorRenderJob {
  if (!validateCreatorDraft(job.draft)) throw new Error("Cannot queue invalid creator draft");
  const next: CreatorRenderJob = {
    ...job,
    status: provider ? "queued" : "not_connected",
    updatedAt: new Date().toISOString(),
  };
  if (provider) next.provider = provider;
  else delete next.provider;
  return next;
}

export function summarizeCreatorJob(job: CreatorRenderJob): string {
  if (job.status === "completed") return "Render concluído por provedor autorizado.";
  if (job.status === "failed") return job.error ? `Render falhou: ${job.error}` : "Render falhou.";
  if (job.status === "not_connected") return "Render indisponível: provedor não conectado.";
  if (job.status === "queued" || job.status === "processing") return "Render em processamento; o resultado ainda não foi confirmado.";
  return "Rascunho salvo; nenhum render ou publicação foi executado.";
}
