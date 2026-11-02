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
