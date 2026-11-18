/** Browser call to the single PROMAX brain (/api/ninja-ai/chat): same history, project facts and providers as the written chat. */
import { getFreshAccessToken } from "@/lib/session-retry";

export type BrainReply = { ok: true; text: string } | { ok: false; error: string; status: number | null };

let nextIsVoice = false;
/** Marks the next chat send as spoken (mic/hands-free), consumed once by the chat transport. */
export function markNextAsVoice() { nextIsVoice = true; }
export function takeVoiceFlag(): boolean { const v = nextIsVoice; nextIsVoice = false; return v; }

export async function askPromax(projectId: string, text: string, screen: string, signal?: AbortSignal, voice = false): Promise<BrainReply> {
  const token = await getFreshAccessToken();
  let res: Response;
  try {
    res = await fetch("/api/ninja-ai/chat", {
      method: "POST", signal: signal ?? null,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ projectId, message: { id: crypto.randomUUID(), text }, screen, ...(voice ? { voice: true } : {}) }),
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    return { ok: false, error: "Sem conexão com o servidor do PROMAX.", status: null };
  }
  if (!res.ok || !res.body) {
    let error = `O PROMAX não respondeu (código ${res.status}).`;
    try { const j = (await res.json()) as { error?: string }; if (j.error) error = j.error; } catch { /* sem JSON */ }
    return { ok: false, error, status: res.status };
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "", out = "", erro = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const linhas = buf.split("\n"); buf = linhas.pop() ?? "";
    for (const l of linhas) {
      if (!l.startsWith("data:")) continue;
      try {
        const ev = JSON.parse(l.slice(5).trim()) as { type?: string; delta?: string; errorText?: string };
        if (ev.type === "text-delta" && ev.delta) out += ev.delta;
        if (ev.type === "error") erro = ev.errorText || "A IA falhou ao responder.";
      } catch { /* [DONE] */ }
    }
  }
  if (out.trim()) return { ok: true, text: out.trim() };
  return { ok: false, error: erro || "O PROMAX terminou sem texto. Tente de novo.", status: res.status };
}
