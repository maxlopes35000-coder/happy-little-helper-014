import { getFreshAccessToken } from "@/lib/session-retry";
import { audioFilename } from "./audio-permissions";
export async function transcribeAudio(blob: Blob, signal?: AbortSignal): Promise<string> {
  if (!blob.size) throw new Error("A gravação ficou vazia. Fale e tente novamente.");
  if (blob.size > 15 * 1024 * 1024) throw new Error("Gravação acima de 15 MB. Grave uma mensagem menor.");
  const token = await getFreshAccessToken();
  if (!token) throw new Error("Entre na sua conta para transcrever o áudio.");
  const form = new FormData(); form.append("audio", blob, audioFilename(blob.type));
  const res = await fetch("/api/ninja-ai/transcribe", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form, ...(signal ? { signal } : {}) });
  const out = await res.json().catch(() => ({})) as { text?: string; error?: string };
  if (!res.ok) throw new Error(out.error || `Transcrição indisponível (${res.status}).`);
  if (!out.text?.trim()) throw new Error("Nenhuma fala reconhecida na gravação.");
  return out.text.trim();
}