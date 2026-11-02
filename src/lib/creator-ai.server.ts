import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/** Server-only AI helpers for the video editor (captions + narration). Never import from browser code. */
const GATEWAY = "https://ai.gateway.lovable.dev";
const TRANSCRIBE_MODEL = "openai/gpt-transcribe";
const SPEECH_MODEL = "google/gemini-3.1-flash-tts-preview";
export const NARRATION_VOICES = ["Kore", "Puck", "Charon", "Aoede"] as const;
const MAX_WINDOW_BYTES = 4 * 1024 * 1024;
const MAX_NARRATION_CHARS = 1500;

function json(status: number, error: string, extra: Record<string, unknown> = {}) {
  return Response.json({ error, ...extra }, { status });
}

/** Plain-language messages for gateway failures; `stop` tells the browser to halt the whole batch. */
function gatewayFailure(status: number) {
  if (status === 402) return json(402, "Os créditos de IA acabaram. Adicione créditos no seu plano para continuar.", { stop: true });
  if (status === 403) return json(403, "O uso de IA está bloqueado nesta conta. Fale com quem administra o espaço de trabalho.", { stop: true });
  if (status === 429) return json(429, "Muitos pedidos seguidos. Espere um minuto e tente de novo.", { retryable: true });
  if (status === 400) return json(400, "O áudio deste trecho não pôde ser lido.");
  if (status >= 500) return json(502, "O serviço de IA falhou agora. Tente de novo em instantes.", { retryable: true });
  return json(502, "Não foi possível concluir agora.");
}

async function authorize(request: Request, projectId: unknown) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (token.split(".").length !== 3) return { error: json(401, "Entre na sua conta.") } as const;
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return { error: json(500, "O app não está configurado.") } as const;
  const sb = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: { Authorization: `Bearer ${token}` },
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
  const { data: claims, error } = await sb.auth.getClaims(token);
  if (error || !claims?.claims?.sub) return { error: json(401, "Sua sessão expirou. Entre de novo.") } as const;
  if (typeof projectId !== "string" || !/^[0-9a-f-]{36}$/i.test(projectId)) return { error: json(400, "Projeto inválido.") } as const;
  const { data: canWrite } = await sb.rpc("can_write_project", { _project: projectId });
  if (canWrite !== true) return { error: json(403, "Seu papel neste projeto não permite editar.") } as const;
  const apiKey = process.env.LOVABLE_API_KEY;
  if (!apiKey) return { error: json(500, "A IA ainda não está configurada neste app.") } as const;
  return { sb, apiKey, userId: claims.claims.sub, projectId } as const;
}

/** Reads the transcription SSE stream to the end and returns the final text. */
async function readTranscript(res: Response): Promise<string | null> {
  if (!res.body) return null;
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "", text = "", done = false;
  for (;;) {
    const { value, done: end } = await reader.read();
    if (end) break;
    buf += dec.decode(value, { stream: true });
    let i: number;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (!data || data === "[DONE]") continue;
      try {
        const ev = JSON.parse(data) as { type?: string; delta?: string; text?: string };
        if (ev.type === "transcript.text.delta" && ev.delta) text += ev.delta;
        if (ev.type === "transcript.text.done") { text = ev.text ?? text; done = true; }
        if (ev.type === "error") return null;
      } catch { /* partial line */ }
    }
  }
  return done ? text.trim() : null;
}

/** POST multipart { projectId, file: audio/wav ≤4 MB, language? } → { text } */
export async function handleTranscribe(request: Request): Promise<Response> {
  const len = Number(request.headers.get("content-length") ?? 0);
  if (len > MAX_WINDOW_BYTES + 64 * 1024) return json(413, "Trecho de áudio grande demais.");
  let form: FormData;
  try { form = await request.formData(); } catch { return json(400, "Envio inválido."); }
  const auth = await authorize(request, form.get("projectId"));
  if ("error" in auth) return auth.error;
  const file = form.get("file");
  if (!(file instanceof File) || !file.size || file.size > MAX_WINDOW_BYTES || !file.type.startsWith("audio/")) return json(400, "Trecho de áudio inválido.");
  const body = new FormData();
  body.append("model", TRANSCRIBE_MODEL);
  body.append("file", file, file.name || "trecho.wav");
  body.append("response_format", "json");
  body.append("stream", "true");
  const lang = form.get("language");
  if (typeof lang === "string" && /^[a-z]{2}$/.test(lang)) body.append("languages", lang);
  const res = await fetch(`${GATEWAY}/v1/audio/transcriptions`, { method: "POST", headers: { Authorization: `Bearer ${auth.apiKey}` }, body });
  if (!res.ok) {
    console.error("[creator-transcribe]", res.status, (await res.text()).slice(0, 300));
    return gatewayFailure(res.status);
  }
  const text = await readTranscript(res);
  if (text === null) return json(502, "A transcrição terminou incompleta. Tente de novo.", { retryable: true });
  return Response.json({ text });
}

/** POST json { projectId, text, voice } → narration WAV saved to the project's media + asset row. */
export async function handleNarrate(request: Request): Promise<Response> {
  let input: { projectId?: unknown; text?: unknown; voice?: unknown };
  try { input = await request.json(); } catch { return json(400, "Envio inválido."); }
  const auth = await authorize(request, input.projectId);
  if ("error" in auth) return auth.error;
  const text = typeof input.text === "string" ? input.text.replace(/\s+/g, " ").trim() : "";
  if (text.length < 3 || text.length > MAX_NARRATION_CHARS) return json(400, `Escreva entre 3 e ${MAX_NARRATION_CHARS} letras.`);
  const voice = NARRATION_VOICES.includes(input.voice as (typeof NARRATION_VOICES)[number]) ? (input.voice as string) : "Kore";
  const res = await fetch(`${GATEWAY}/v1/audio/speech`, {
    method: "POST",
    headers: { Authorization: `Bearer ${auth.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: SPEECH_MODEL,
      contents: [{ role: "user", parts: [{ text }] }],
      generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } },
      stream_format: "audio",
    }),
  });
  if (!res.ok) {
    console.error("[creator-narrate]", res.status, (await res.text()).slice(0, 300));
    return gatewayFailure(res.status);
  }
  const audio = new Uint8Array(await res.arrayBuffer());
  if (audio.byteLength < 1000) return json(502, "A narração voltou vazia. Tente outro texto.");
  const path = `${auth.projectId}/narracao/${crypto.randomUUID()}.wav`;
  const up = await auth.sb.storage.from("creator-media").upload(path, audio, { contentType: "audio/wav", upsert: false });
  if (up.error) return json(500, "Não foi possível guardar a narração.");
  const name = `Narração — ${text.slice(0, 40)}${text.length > 40 ? "…" : ""}`;
  const { data, error } = await auth.sb.from("creator_assets").insert({ project_id: auth.projectId, name, asset_type: "audio", storage_path: path, source: "ai_narration", metadata: { voice, chars: text.length } }).select("id, name, asset_type, storage_path").single();
  if (error || !data) return json(500, "Não foi possível registrar a narração.");
  return Response.json({ asset: data });
}

// ───────────── Images (generate / edit) ─────────────

const IMAGE_MODEL = "openai/gpt-image-2.5-sunburst";
const IMAGE_SIZES: Record<string, string> = { "9:16": "1088x1920", "16:9": "1920x1088", "1:1": "1280x1280", "4:5": "1152x1440" };
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const EDIT_PROMPTS: Record<string, string> = {
  remove_bg: "Remove the background completely and leave it transparent. Keep the main subject exactly the same: same shape, proportions, colors, texture, text and edges. Do not add anything.",
  enhance: "Enhance this photo: sharper details, balanced exposure and contrast, natural vivid colors, less noise and blur. Keep the composition, the subject, any text and every detail exactly the same. Do not add or remove anything.",
};

/** Forwards the gateway's image SSE stream unchanged so the browser can show blurred previews. */
function forwardImageStream(res: Response): Response {
  if (!res.ok || !res.body) return gatewayFailure(res.status);
  return new Response(res.body, { status: 200, headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" } });
}

/**
 * POST json { projectId, prompt, aspect, transparent?, stream } → generation SSE
 * POST multipart { projectId, preset: remove_bg|enhance|custom, prompt?, image, stream } → edit SSE
 */
export async function handleImage(request: Request): Promise<Response> {
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("multipart/form-data")) {
    if (Number(request.headers.get("content-length") ?? 0) > MAX_IMAGE_BYTES + 256 * 1024) return json(413, "Imagem grande demais (máx. 20 MB).");
    let form: FormData;
    try { form = await request.formData(); } catch { return json(400, "Envio inválido."); }
    const auth = await authorize(request, form.get("projectId"));
    if ("error" in auth) return auth.error;
    const image = form.get("image");
    if (!(image instanceof File) || !image.size || image.size > MAX_IMAGE_BYTES || !/^image\/(png|jpeg|webp)$/.test(image.type)) return json(400, "Use uma imagem PNG, JPG ou WebP de até 20 MB.");
    const preset = String(form.get("preset") ?? "custom");
    const custom = String(form.get("prompt") ?? "").replace(/\s+/g, " ").trim().slice(0, 1000);
    const prompt = preset in EDIT_PROMPTS ? EDIT_PROMPTS[preset]! : custom.length >= 3 ? `${custom}. Keep everything else in the image exactly the same.` : "";
    if (!prompt) return json(400, "Descreva a mudança que você quer.");
    const stream = form.get("stream") !== "false";
    const body = new FormData();
    body.append("model", IMAGE_MODEL);
    body.append("image", image, image.name || "imagem.png");
    body.append("prompt", prompt);
    body.append("quality", "medium");
    body.append("output_format", "png");
    if (preset === "remove_bg") body.append("background", "transparent");
    if (stream) { body.append("stream", "true"); body.append("partial_images", "1"); }
    const res = await fetch(`${GATEWAY}/v1/images/edits`, { method: "POST", headers: { Authorization: `Bearer ${auth.apiKey}` }, body });
    if (!res.ok) console.error("[creator-image-edit]", res.status, (await res.clone().text()).slice(0, 300));
    return stream ? forwardImageStream(res) : res.ok ? new Response(res.body, { headers: { "Content-Type": "application/json" } }) : gatewayFailure(res.status);
  }
  let input: { projectId?: unknown; prompt?: unknown; aspect?: unknown; transparent?: unknown; stream?: unknown };
  try { input = await request.json(); } catch { return json(400, "Envio inválido."); }
  const auth = await authorize(request, input.projectId);
  if ("error" in auth) return auth.error;
  const prompt = typeof input.prompt === "string" ? input.prompt.replace(/\s+/g, " ").trim().slice(0, 2000) : "";
  if (prompt.length < 3) return json(400, "Descreva a imagem que você quer.");
  const size = IMAGE_SIZES[String(input.aspect)] ?? "1280x1280";
  const stream = input.stream !== false;
  const res = await fetch(`${GATEWAY}/v1/images/generations`, {
    method: "POST",
    headers: { Authorization: `Bearer ${auth.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: IMAGE_MODEL, prompt, size, quality: "medium", output_format: "png", ...(input.transparent === true ? { background: "transparent" } : {}), ...(stream ? { stream: true, partial_images: 1 } : {}) }),
  });
  if (!res.ok) console.error("[creator-image-gen]", res.status, (await res.clone().text()).slice(0, 300));
  return stream ? forwardImageStream(res) : res.ok ? new Response(res.body, { headers: { "Content-Type": "application/json" } }) : gatewayFailure(res.status);
}

// ───────────── AI scenes (short video clips) ─────────────

const VIDEO_MODEL = "google/gemini-omni-1.1-flash";
const MAX_SCENE_IMAGE_BYTES = 10 * 1024 * 1024;

function toBase64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/** POST json { projectId, prompt, aspect: 9:16|16:9, seconds: 3..10, imageAssetId? } → { job } */
export async function handleSceneCreate(request: Request): Promise<Response> {
  let input: { projectId?: unknown; prompt?: unknown; aspect?: unknown; seconds?: unknown; imageAssetId?: unknown };
  try { input = await request.json(); } catch { return json(400, "Envio inválido."); }
  const auth = await authorize(request, input.projectId);
  if ("error" in auth) return auth.error;
  const prompt = typeof input.prompt === "string" ? input.prompt.replace(/\s+/g, " ").trim().slice(0, 2000) : "";
  if (prompt.length < 3) return json(400, "Descreva a cena que você quer.");
  const aspect = input.aspect === "16:9" ? "16:9" : "9:16";
  const seconds = Math.min(10, Math.max(3, Math.round(Number(input.seconds) || 5)));
  let parts: unknown = prompt;
  if (typeof input.imageAssetId === "string" && input.imageAssetId) {
    const { data: asset } = await auth.sb.from("creator_assets").select("storage_path, asset_type").eq("id", input.imageAssetId).eq("project_id", auth.projectId).maybeSingle();
    if (!asset?.storage_path || asset.asset_type !== "image") return json(400, "Imagem de partida não encontrada neste projeto.");
    const file = await auth.sb.storage.from("creator-media").download(asset.storage_path);
    if (file.error || !file.data) return json(400, "Não foi possível abrir a imagem de partida.");
    if (file.data.size > MAX_SCENE_IMAGE_BYTES) return json(400, "A imagem de partida passa de 10 MB.");
    const mime = /^image\/(png|jpeg|webp)$/.test(file.data.type) ? file.data.type : "image/png";
    parts = [{ type: "image", data: toBase64(new Uint8Array(await file.data.arrayBuffer())), mime_type: mime }, { type: "text", text: `<FIRST_FRAME> ${prompt}` }];
  }
  const res = await fetch(`${GATEWAY}/v1/videos`, {
    method: "POST",
    headers: { Authorization: `Bearer ${auth.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: VIDEO_MODEL, input: parts, response_format: { type: "video", resolution: "720p", duration: `${seconds}s`, aspect_ratio: aspect } }),
  });
  if (!res.ok) {
    console.error("[creator-scene-create]", res.status, (await res.text()).slice(0, 300));
    return gatewayFailure(res.status);
  }
  const job = (await res.json()) as { id?: string; status?: string };
  if (!job.id) return json(502, "O serviço de vídeo não devolveu um pedido válido.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: row, error } = await supabaseAdmin.from("creator_scene_jobs").insert({ project_id: auth.projectId, created_by: auth.userId, gateway_job_id: job.id, prompt, aspect, seconds, status: "queued" }).select("id, status, progress, prompt, created_at").single();
  if (error || !row) return json(500, "Não foi possível registrar o pedido da cena.");
  return Response.json({ job: row });
}

/** GET ?projectId&id → job status; on completion the MP4 is stored in the project's media and returned as an asset. */
export async function handleScenePoll(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const auth = await authorize(request, url.searchParams.get("projectId"));
  if ("error" in auth) return auth.error;
  const id = url.searchParams.get("id") ?? "";
  const { data: row } = await auth.sb.from("creator_scene_jobs").select("id, gateway_job_id, status, progress, asset_id, error_message, prompt, created_at").eq("id", id).eq("project_id", auth.projectId).maybeSingle();
  if (!row) return json(404, "Pedido de cena não encontrado.");
  const assetOf = async (assetId: string) => (await auth.sb.from("creator_assets").select("id, name, asset_type, storage_path, metadata").eq("id", assetId).maybeSingle()).data;
  if (row.status === "completed" && row.asset_id) return Response.json({ job: row, asset: await assetOf(row.asset_id) });
  if (row.status === "failed") return Response.json({ job: row });
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const res = await fetch(`${GATEWAY}/v1/videos/${encodeURIComponent(row.gateway_job_id)}`, { headers: { Authorization: `Bearer ${auth.apiKey}` } });
  if (!res.ok) {
    if (res.status === 429 || res.status >= 500) return Response.json({ job: row, retryLater: true });
    return gatewayFailure(res.status);
  }
  const g = (await res.json()) as { status?: string; progress?: number; error?: { code?: string; message?: string } };
  const now = new Date().toISOString();
  if (g.status === "failed") {
    const msg = g.error?.code === "moderation_blocked" ? "A cena foi bloqueada pelo filtro de segurança. Tente outra descrição ou outra imagem." : (g.error?.message ?? "A geração da cena falhou.").slice(0, 300);
    await supabaseAdmin.from("creator_scene_jobs").update({ status: "failed", error_message: msg, updated_at: now }).eq("id", row.id);
    return Response.json({ job: { ...row, status: "failed", error_message: msg } });
  }
  if (g.status !== "completed") {
    const status = g.status === "in_progress" ? "in_progress" : "queued";
    const progress = Math.max(0, Math.min(99, Math.round(g.progress ?? row.progress)));
    await supabaseAdmin.from("creator_scene_jobs").update({ status, progress, updated_at: now }).eq("id", row.id);
    return Response.json({ job: { ...row, status, progress } });
  }
  // Completed: download now (the link expires) and keep our own copy.
  const content = await fetch(`${GATEWAY}/v1/videos/${encodeURIComponent(row.gateway_job_id)}/content`, { headers: { Authorization: `Bearer ${auth.apiKey}` } });
  if (!content.ok) return Response.json({ job: row, retryLater: true });
  const bytes = new Uint8Array(await content.arrayBuffer());
  const path = `${auth.projectId}/cenas/${row.id}.mp4`;
  const up = await auth.sb.storage.from("creator-media").upload(path, bytes, { contentType: "video/mp4", upsert: true });
  if (up.error) return json(500, "Não foi possível guardar a cena.");
  const name = `Cena IA — ${row.prompt.slice(0, 40)}${row.prompt.length > 40 ? "…" : ""}`;
  const { data: asset, error } = await auth.sb.from("creator_assets").insert({ project_id: auth.projectId, name, asset_type: "video", storage_path: path, source: "ai_scene", metadata: { scene_job: row.id } }).select("id, name, asset_type, storage_path, metadata").single();
  if (error || !asset) return json(500, "Não foi possível registrar a cena.");
  const { data: claimed } = await supabaseAdmin.from("creator_scene_jobs").update({ status: "completed", progress: 100, asset_id: asset.id, updated_at: now }).eq("id", row.id).is("asset_id", null).select("asset_id").maybeSingle();
  if (!claimed) {
    // Another poll stored it first: drop our duplicate row and return theirs.
    await auth.sb.from("creator_assets").delete().eq("id", asset.id);
    const { data: again } = await auth.sb.from("creator_scene_jobs").select("asset_id").eq("id", row.id).maybeSingle();
    return Response.json({ job: { ...row, status: "completed", progress: 100 }, asset: again?.asset_id ? await assetOf(again.asset_id) : null });
  }
  return Response.json({ job: { ...row, status: "completed", progress: 100, asset_id: asset.id }, asset });
}
