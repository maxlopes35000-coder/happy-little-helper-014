import { createFileRoute } from "@tanstack/react-router";

// Voice → text for the Ninja chat. Free team, never the Lovable gateway (A10):
// Groq whisper-large-v3 (most accurate) → Groq whisper-large-v3-turbo (separate limit) → Cloudflare Whisper.
const HINT = "Conversa em português do Brasil com o PROMAX, assistente da plataforma NINJA PROMAX. O dono se chama Max. Termos: Radar, funil, oferta, afiliado, Hotmart, Kiwify, campanha, criativo, Caixa Ninja.";

type Attempt = { provider: string; text?: string; status?: number };

async function groq(audio: File, key: string, model: string, signal: AbortSignal): Promise<Attempt> {
  const form = new FormData();
  form.append("file", audio, audio.name || "voz.webm");
  form.append("model", model); form.append("language", "pt"); form.append("temperature", "0"); form.append("prompt", HINT);
  const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", { method: "POST", headers: { Authorization: `Bearer ${key}` }, body: form, signal });
  if (!res.ok) { console.error("[transcribe] groq", model, res.status); return { provider: `Groq ${model}`, status: res.status }; }
  return { provider: `Groq ${model}`, text: (((await res.json()) as { text?: string }).text ?? "").trim() };
}

async function cloudflare(audio: File, account: string, token: string, signal: AbortSignal): Promise<Attempt> {
  const bytes = new Uint8Array(await audio.arrayBuffer()); let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/@cf/openai/whisper-large-v3-turbo`, {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, signal,
    body: JSON.stringify({ audio: btoa(bin), language: "pt", initial_prompt: HINT }),
  });
  if (!res.ok) { console.error("[transcribe] cloudflare", res.status); return { provider: "Cloudflare Whisper", status: res.status }; }
  const out = (await res.json()) as { result?: { text?: string } };
  return { provider: "Cloudflare Whisper", text: (out.result?.text ?? "").trim() };
}

export const Route = createFileRoute("/api/ninja-ai/transcribe")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const json = (status: number, error: string) => Response.json({ error }, { status });
        const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
        const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_PUBLISHABLE_KEY;
        const groqKey = process.env.GROQ_API_KEY?.trim(), cfAcc = process.env.CLOUDFLARE_ACCOUNT_ID?.trim(), cfTok = process.env.CLOUDFLARE_API_TOKEN?.trim();
        if (token.split(".").length !== 3 || !url || !key) return json(401, "Entre na sua conta para usar o áudio.");
        const { createClient } = await import("@supabase/supabase-js");
        const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
        const { data, error } = await sb.auth.getClaims(token);
        if (error || !data?.claims?.sub) return json(401, "Sua sessão expirou. Entre de novo.");
        if (!groqKey && !(cfAcc && cfTok)) return json(503, "O áudio precisa da chave do Groq ou da Cloudflare, e nenhuma está configurada.");
        let audio: File | null = null;
        try { const f = (await request.formData()).get("audio"); audio = f instanceof File ? f : null; } catch { /* invalid */ }
        if (!audio || audio.size === 0) return json(400, "Não recebi o áudio. Grave de novo.");
        if (audio.size > 15 * 1024 * 1024) return json(413, "Áudio longo demais. Grave até uns 5 minutos.");
        const started = Date.now(); const tried: Attempt[] = [];
        const steps: (() => Promise<Attempt>)[] = [];
        if (groqKey) steps.push(() => groq(audio!, groqKey, "whisper-large-v3", request.signal), () => groq(audio!, groqKey, "whisper-large-v3-turbo", request.signal));
        if (cfAcc && cfTok && audio.size <= 8 * 1024 * 1024) steps.push(() => cloudflare(audio!, cfAcc, cfTok, request.signal));
        for (const step of steps) {
          let a: Attempt;
          try { a = await step(); } catch (e) { if (request.signal.aborted) throw e; a = { provider: "?", status: 0 }; }
          tried.push(a);
          if (a.text !== undefined) {
            if (!a.text) return json(422, "Não ouvi nada. Fale mais perto do microfone.");
            return Response.json({ text: a.text, provider: a.provider, ms: Date.now() - started });
          }
          if (a.status === 400 || a.status === 413) break; // formato recusado: outro provedor não ajuda
        }
        const limited = tried.length > 0 && tried.every((t) => t.status === 429);
        return json(limited ? 429 : 502, limited ? "Limite do áudio grátis atingido em todos os provedores. Tente em alguns minutos." : "Não consegui entender o áudio agora. Tente de novo.");
      },
    },
  },
});
