/** Browser helpers for Creator Studio AI: image generation/editing (streamed previews), saving results, AI scenes. */
import { createParser } from "eventsource-parser";
import { flushSync } from "react-dom";
import { supabase } from "@/integrations/supabase/client";
import { getFreshAccessToken } from "@/lib/session-retry";
import type { EditorAsset } from "@/services/video-timeline";

type ImagePayload = { type?: string; b64_json?: string; error?: { message?: string; code?: string } };

async function token(): Promise<string> {
  const t = await getFreshAccessToken();
  if (!t) throw new Error("Entre na sua conta.");
  return t;
}

async function failure(res: Response): Promise<Error> {
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  return new Error(body.error ?? "Não foi possível concluir agora.");
}

function friendly(message: string, code?: string) {
  if (code === "content_policy_violation" || code === "moderation_blocked" || /policy|moderation/i.test(message)) return "O pedido foi recusado pelo filtro de segurança. Descreva de outro jeito, sem marcas, personagens ou pessoas reais.";
  return message;
}

/** Streams an image request; renders blurred partial frames via onFrame and resolves with the final PNG data URL. */
async function streamImage(input: Record<string, unknown> | FormData, onFrame: (dataUrl: string, isFinal: boolean) => void): Promise<string> {
  const auth = await token();
  const send = (stream: boolean) => {
    const headers = new Headers({ Authorization: `Bearer ${auth}` });
    let body: FormData | string;
    if (input instanceof FormData) {
      const form = new FormData();
      input.forEach((v, k) => form.append(k, v));
      form.set("stream", String(stream));
      body = form;
    } else {
      body = JSON.stringify({ ...input, stream });
      headers.set("Content-Type", "application/json");
    }
    return fetch("/api/creator/image", { method: "POST", headers, body });
  };
  const res = await send(true);
  if (!res.ok || !res.body) throw await failure(res);
  let final: string | null = null, sawAny = false, streamError: string | undefined;
  const parser = createParser({
    onEvent(event) {
      let p: ImagePayload | undefined;
      try { p = JSON.parse(event.data) as ImagePayload; } catch { p = undefined; }
      if (event.event === "error" || p?.type === "error") { sawAny = true; streamError = friendly(p?.error?.message ?? "A geração falhou.", p?.error?.code); return; }
      const type = event.event || p?.type;
      if (!type || !/^image_(generation|edit)\.(partial_image|completed)$/.test(type)) return;
      sawAny = true;
      if (!p?.b64_json) { streamError = "A resposta veio sem imagem."; return; }
      const url = `data:image/png;base64,${p.b64_json}`;
      const isFinal = type.endsWith(".completed");
      flushSync(() => onFrame(url, isFinal));
      if (isFinal) final = url;
    },
  });
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  try {
    for (;;) {
      let chunk: ReadableStreamReadResult<string>;
      try { chunk = await reader.read(); } catch (e) { if (sawAny) throw e; break; }
      if (chunk.done) break;
      parser.feed(chunk.value);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  if (streamError) throw new Error(streamError);
  if (!sawAny) {
    const replay = await send(false);
    if (!replay.ok) throw await failure(replay);
    const body = (await replay.json()) as { data?: { b64_json?: string }[] };
    const b64 = body.data?.[0]?.b64_json;
    if (!b64) throw new Error("A geração não devolveu imagem.");
    final = `data:image/png;base64,${b64}`;
    onFrame(final, true);
  }
  if (!final) throw new Error("A geração terminou sem a imagem final. Tente de novo.");
  return final;
}

export function generateImage(opts: { projectId: string; prompt: string; aspect: string; transparent?: boolean }, onFrame: (url: string, isFinal: boolean) => void) {
  return streamImage({ projectId: opts.projectId, prompt: opts.prompt, aspect: opts.aspect, transparent: opts.transparent === true }, onFrame);
}

export type EditPreset = "remove_bg" | "enhance" | "custom";
export async function editImage(opts: { projectId: string; preset: EditPreset; prompt?: string; image: Blob }, onFrame: (url: string, isFinal: boolean) => void) {
  const png = opts.image.type && /^image\/(png|jpeg|webp)$/.test(opts.image.type) ? opts.image : await toPng(opts.image);
  const form = new FormData();
  form.append("projectId", opts.projectId);
  form.append("preset", opts.preset);
  if (opts.prompt) form.append("prompt", opts.prompt);
  form.append("image", new File([png], `imagem.${png.type.split("/")[1] ?? "png"}`, { type: png.type || "image/png" }));
  return streamImage(form, onFrame);
}

async function toPng(blob: Blob): Promise<Blob> {
  const bmp = await createImageBitmap(blob);
  const c = document.createElement("canvas");
  c.width = bmp.width; c.height = bmp.height;
  c.getContext("2d")!.drawImage(bmp, 0, 0);
  return new Promise((r, j) => c.toBlob((b) => (b ? r(b) : j(new Error("png"))), "image/png"));
}

/** Decodes a data: URL locally (the site's security policy blocks fetch() on data: URLs). */
export async function dataUrlToBlob(url: string): Promise<Blob> {
  const m = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(url);
  if (!m) throw new Error("Imagem inválida.");
  const mime = m[1] ?? "image/png";
  if (!m[2]) return new Blob([decodeURIComponent(m[3]!)], { type: mime });
  const bin = atob(m[3]!);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

/** Saves a generated/edited/exported image into the project's media. */
export async function saveImageAsset(projectId: string, blob: Blob, name: string, source: string, creatorProjectId?: string | null): Promise<EditorAsset> {
  const ext = blob.type === "image/jpeg" ? "jpg" : "png";
  const path = `${projectId}/ia/${crypto.randomUUID()}.${ext}`;
  const up = await supabase.storage.from("creator-media").upload(path, blob, { contentType: blob.type || "image/png", upsert: false });
  if (up.error) throw new Error(up.error.message.includes("row-level") ? "Seu papel neste projeto só permite ver." : "Não foi possível guardar a imagem.");
  const bmp = await createImageBitmap(blob).catch(() => null);
  const { data, error } = await supabase.from("creator_assets").insert({ project_id: projectId, creator_project_id: creatorProjectId ?? null, name: name.slice(0, 120), asset_type: "image", storage_path: path, source, metadata: { width: bmp?.width ?? null, height: bmp?.height ?? null, size: blob.size } }).select("id").single();
  if (error || !data) throw new Error("Não foi possível registrar a imagem.");
  return { id: data.id, kind: "image", name: name.slice(0, 120), path, duration: null };
}

// ───────────── AI scenes ─────────────

export type SceneJob = { id: string; status: "queued" | "in_progress" | "completed" | "failed"; progress: number; prompt: string; error_message?: string | null };
type SceneAsset = { id: string; name: string; storage_path: string };

export async function createScene(opts: { projectId: string; prompt: string; aspect: "9:16" | "16:9"; seconds: number; imageAssetId?: string | null }): Promise<SceneJob> {
  const res = await fetch("/api/creator/scene", { method: "POST", headers: { Authorization: `Bearer ${await token()}`, "Content-Type": "application/json" }, body: JSON.stringify(opts) });
  if (!res.ok) throw await failure(res);
  return ((await res.json()) as { job: SceneJob }).job;
}

export async function pollScene(projectId: string, id: string): Promise<{ job: SceneJob; asset: SceneAsset | null }> {
  const res = await fetch(`/api/creator/scene?projectId=${encodeURIComponent(projectId)}&id=${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${await token()}` } });
  if (!res.ok) throw await failure(res);
  const body = (await res.json()) as { job: SceneJob; asset?: SceneAsset | null };
  return { job: body.job, asset: body.asset ?? null };
}

/** Polls every 6 s until the scene finishes; reports progress. */
export async function waitScene(projectId: string, id: string, onProgress: (p: number, status: string) => void, signal: AbortSignal): Promise<SceneAsset> {
  for (;;) {
    if (signal.aborted) throw new DOMException("cancelado", "AbortError");
    const { job, asset } = await pollScene(projectId, id);
    onProgress(job.progress / 100, job.status);
    if (job.status === "failed") throw new Error(job.error_message ?? "A geração da cena falhou.");
    if (job.status === "completed" && asset) return asset;
    await new Promise((r) => setTimeout(r, 6000));
  }
}
