import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/** Server-only AI helpers for the video editor (captions + narration). Never import from browser code. */
// Owner rule: never spend Lovable AI credits. Only the free providers (Groq, Cloudflare) are used here.
const env = (k: string) => process.env[k]?.trim() || undefined;
const OFF = "Desligado: a NINJA não usa créditos da Lovable e ainda não há uma IA gratuita para isso.";
const MAX_WINDOW_BYTES = 4 * 1024 * 1024;

function json(status: number, error: string, extra: Record<string, unknown> = {}) {
  return Response.json({ error, ...extra }, { status });
}

/** Plain-language messages for gateway failures; `stop` tells the browser to halt the whole batch. */
function gatewayFailure(status: number) {
  if (status === 402) return json(402, "A IA gratuita recusou o pedido (limite da conta gratuita). Tente mais tarde.", { stop: true });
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
  return { sb, userId: claims.claims.sub, projectId } as const;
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
  const groq = env("GROQ_API_KEY");
  if (!groq) return json(503, "Transcrição gratuita (Groq) não configurada.");
  const body = new FormData();
  body.append("model", env("GROQ_WHISPER_MODEL") ?? "whisper-large-v3-turbo");
  body.append("file", file, file.name || "trecho.wav");
  body.append("response_format", "json");
  const lang = form.get("language");
  if (typeof lang === "string" && /^[a-z]{2}$/.test(lang)) body.append("language", lang);
  const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", { method: "POST", headers: { Authorization: `Bearer ${groq}` }, body });
  if (!res.ok) {
    console.error("[creator-transcribe]", res.status);
    return gatewayFailure(res.status);
  }
  const text = ((await res.json().catch(() => ({}))) as { text?: string }).text?.trim();
  if (text === undefined) return json(502, "A transcrição terminou incompleta. Tente de novo.", { retryable: true });
  return Response.json({ text });
}

/** POST json { projectId, text, voice } → narration WAV saved to the project's media + asset row. */
export async function handleNarrate(request: Request): Promise<Response> {
  let input: { projectId?: unknown };
  try { input = await request.json(); } catch { return json(400, "Envio inválido."); }
  const auth = await authorize(request, input.projectId);
  if ("error" in auth) return auth.error;
  return json(503, `Narração por IA: ${OFF}`, { stop: true });
}

// ───────────── Images (free: Cloudflare Workers AI) ─────────────

const CF_IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell";

/** POST json { projectId, prompt, aspect, stream? } → image via Cloudflare (free tier). Edits stay off: no free editor. */
export async function handleImage(request: Request): Promise<Response> {
  if ((request.headers.get("content-type") ?? "").includes("multipart/form-data")) {
    let form: FormData;
    try { form = await request.formData(); } catch { return json(400, "Envio inválido."); }
    const auth = await authorize(request, form.get("projectId"));
    if ("error" in auth) return auth.error;
    return json(503, `Editar imagem por IA: ${OFF}`, { stop: true });
  }
  let input: { projectId?: unknown; prompt?: unknown; stream?: unknown };
  try { input = await request.json(); } catch { return json(400, "Envio inválido."); }
  const auth = await authorize(request, input.projectId);
  if ("error" in auth) return auth.error;
  const prompt = typeof input.prompt === "string" ? input.prompt.replace(/\s+/g, " ").trim().slice(0, 2000) : "";
  if (prompt.length < 3) return json(400, "Descreva a imagem que você quer.");
  const account = env("CLOUDFLARE_ACCOUNT_ID"), cfToken = env("CLOUDFLARE_API_TOKEN");
  if (!account || !cfToken) return json(503, "Imagem gratuita (Cloudflare) não configurada.");
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${CF_IMAGE_MODEL}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${cfToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, steps: 4 }),
  });
  if (!res.ok) {
    console.error("[creator-image-gen]", res.status);
    return gatewayFailure(res.status);
  }
  const b64 = ((await res.json().catch(() => ({}))) as { result?: { image?: string } }).result?.image;
  if (!b64) return json(502, "A IA gratuita não devolveu imagem. Tente outra descrição.");
  if (input.stream === false) return Response.json({ data: [{ b64_json: b64 }] });
  const event = `event: image_generation.completed\ndata: ${JSON.stringify({ type: "image_generation.completed", b64_json: b64 })}\n\n`;
  return new Response(event, { headers: { "Content-Type": "text/event-stream" } });
}

// ───────────── AI scenes (video) ─────────────
// Off: no free video provider exists among the NINJA's companions, and Lovable credits are never used.

export async function handleSceneCreate(request: Request): Promise<Response> {
  let input: { projectId?: unknown };
  try { input = await request.json(); } catch { return json(400, "Envio inválido."); }
  const auth = await authorize(request, input.projectId);
  if ("error" in auth) return auth.error;
  return json(503, `Cena de vídeo por IA: ${OFF}`, { stop: true });
}

/** GET ?projectId&id → returns stored scenes; unfinished old jobs are closed as failed (nothing is polled at Lovable). */
export async function handleScenePoll(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const auth = await authorize(request, url.searchParams.get("projectId"));
  if ("error" in auth) return auth.error;
  const id = url.searchParams.get("id") ?? "";
  const { data: row } = await auth.sb.from("creator_scene_jobs").select("id, status, progress, asset_id, error_message, prompt, created_at").eq("id", id).eq("project_id", auth.projectId).maybeSingle();
  if (!row) return json(404, "Pedido de cena não encontrado.");
  if (row.status === "completed" && row.asset_id) {
    const { data: asset } = await auth.sb.from("creator_assets").select("id, name, asset_type, storage_path, metadata").eq("id", row.asset_id).maybeSingle();
    return Response.json({ job: row, asset });
  }
  if (row.status === "failed") return Response.json({ job: row });
  const msg = "Geração de vídeo desligada (sem créditos da Lovable).";
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin.from("creator_scene_jobs").update({ status: "failed", error_message: msg, updated_at: new Date().toISOString() }).eq("id", row.id);
  return Response.json({ job: { ...row, status: "failed", error_message: msg } });
}
