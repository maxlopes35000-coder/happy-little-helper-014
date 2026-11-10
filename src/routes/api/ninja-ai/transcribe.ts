import { createFileRoute } from "@tanstack/react-router";

// Voice → text for the Ninja chat, using Groq's free Whisper (never the Lovable gateway). Signed-in users only.
export const Route = createFileRoute("/api/ninja-ai/transcribe")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const json = (status: number, error: string) => Response.json({ error }, { status });
        const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
        const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_PUBLISHABLE_KEY, groq = process.env.GROQ_API_KEY?.trim();
        if (token.split(".").length !== 3 || !url || !key) return json(401, "Entre na sua conta para usar o áudio.");
        const { createClient } = await import("@supabase/supabase-js");
        const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
        const { data, error } = await sb.auth.getClaims(token);
        if (error || !data?.claims?.sub) return json(401, "Sua sessão expirou. Entre de novo.");
        if (!groq) return json(503, "O áudio precisa da chave do Groq, que não está configurada.");
        let audio: File | null = null;
        try { const f = (await request.formData()).get("audio"); audio = f instanceof File ? f : null; } catch { /* invalid */ }
        if (!audio || audio.size === 0) return json(400, "Não recebi o áudio. Grave de novo.");
        if (audio.size > 15 * 1024 * 1024) return json(413, "Áudio longo demais. Grave até uns 5 minutos.");
        const form = new FormData();
        form.append("file", audio, audio.name || "voz.webm");
        form.append("model", "whisper-large-v3-turbo");
        form.append("language", "pt");
        const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", { method: "POST", headers: { Authorization: `Bearer ${groq}` }, body: form, signal: request.signal });
        if (!res.ok) {
          console.error("[transcribe] groq failed", res.status);
          return json(res.status === 429 ? 429 : 502, res.status === 429 ? "Limite do áudio grátis atingido. Tente em alguns minutos." : "Não consegui entender o áudio agora. Tente de novo.");
        }
        const out = (await res.json()) as { text?: string };
        const text = (out.text ?? "").trim();
        if (!text) return json(422, "Não ouvi nada. Fale mais perto do microfone.");
        return Response.json({ text });
      },
    },
  },
});
