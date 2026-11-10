import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CheckCircle2, CircleDashed, Loader2, Mic, XCircle } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { getFreshAccessToken } from "@/lib/session-retry";
import { firstFailure, micSteps, type MicFacts } from "../services/mic-test";

const TITLE = "Teste de microfone — NINJA PROMAX";
const DESCRIPTION = "Veja passo a passo se o microfone abre, capta som, grava e vira texto.";

export const Route = createFileRoute("/teste-microfone")({
  head: () => ({ meta: [
    { title: TITLE }, { name: "description", content: DESCRIPTION },
    { property: "og:title", content: TITLE }, { property: "og:description", content: DESCRIPTION },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: MicTestPage,
});

const EMPTY: MicFacts = { supported: false, inIframe: false, secure: true, permission: "unknown", peakLevel: null, bytes: null, transcript: null, transcribeError: null };

function MicTestPage() {
  const [f, setF] = useState<MicFacts>(EMPTY);
  const [level, setLevel] = useState(0);
  const [running, setRunning] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  useEffect(() => {
    const supported = !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined";
    setF((p) => ({ ...p, supported, inIframe: window.self !== window.top, secure: window.isSecureContext }));
    navigator.permissions?.query({ name: "microphone" as PermissionName }).then((r) => setF((p) => ({ ...p, permission: r.state }))).catch(() => {});
  }, []);

  async function run() {
    setRunning(true); setAudioUrl(null);
    setF((p) => ({ ...p, peakLevel: null, bytes: null, transcript: null, transcribeError: null }));
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); setF((p) => ({ ...p, permission: "granted" })); }
    catch (e) { setF((p) => ({ ...p, permission: (e as Error).name === "NotAllowedError" ? "denied" : p.permission, transcribeError: `Microfone não abriu: ${(e as Error).name}` })); setRunning(false); return; }
    const ctx = new AudioContext(); const an = ctx.createAnalyser(); ctx.createMediaStreamSource(stream).connect(an);
    const buf = new Uint8Array(an.fftSize); let peak = 0;
    const tick = setInterval(() => { an.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128) / 128); peak = Math.max(peak, m); setLevel(m); }, 80);
    const mime = ["audio/webm", "audio/mp4", "audio/ogg"].find((t) => MediaRecorder.isTypeSupported?.(t)) ?? "";
    const mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    const chunks: Blob[] = []; mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    const stopped = new Promise((r) => (mr.onstop = r)); mr.start(); await new Promise((r) => setTimeout(r, 4000)); mr.stop(); await stopped;
    clearInterval(tick); stream.getTracks().forEach((t) => t.stop()); void ctx.close(); setLevel(0);
    const type = (mr.mimeType || mime || "audio/webm").split(";")[0]!;
    const blob = new Blob(chunks, { type }); setAudioUrl(URL.createObjectURL(blob));
    setF((p) => ({ ...p, peakLevel: peak, bytes: blob.size }));
    try {
      const form = new FormData(); form.append("audio", blob, type.includes("mp4") ? "voz.mp4" : type.includes("ogg") ? "voz.ogg" : "voz.webm");
      const token = await getFreshAccessToken();
      const res = await fetch("/api/ninja-ai/transcribe", { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: form });
      const out = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
      setF((p) => ({ ...p, transcript: res.ok ? (out.text ?? "").trim() : null, transcribeError: res.ok ? null : `Transcrição falhou (${res.status}): ${out.error ?? "sem detalhe"}` }));
    } catch (e) { setF((p) => ({ ...p, transcribeError: `Transcrição falhou: ${(e as Error).message}` })); }
    setRunning(false);
  }

  const steps = micSteps(f); const fail = firstFailure(steps);
  return (
    <AppShell>
      <PageHeader eyebrow="VOZ" title="Teste de microfone" description="Fale qualquer frase por 4 segundos. Cada etapa mostra o que realmente aconteceu." />
      <div className="mx-auto max-w-2xl space-y-4 p-4">
        <button onClick={run} disabled={running || !f.supported} className="inline-flex items-center gap-2 rounded-lg border border-primary/50 px-4 py-2 text-sm text-foreground hover:border-primary disabled:opacity-40">
          {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mic className="h-4 w-4" />}{running ? "Gravando… fale agora" : "Testar microfone (4 s)"}
        </button>
        <div className="h-2 overflow-hidden rounded bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${Math.min(100, level * 300)}%` }} /></div>
        <ul className="space-y-2">
          {steps.map((s) => (
            <li key={s.id} className="flex items-start gap-3 rounded-lg border border-border bg-card/40 p-3">
              {s.ok === true ? <CheckCircle2 className="h-5 w-5 text-emerald-400" /> : s.ok === false ? <XCircle className="h-5 w-5 text-destructive" /> : <CircleDashed className="h-5 w-5 text-muted-foreground" />}
              <div><p className="text-sm font-medium text-foreground">{s.label}</p><p className="text-xs text-muted-foreground">{s.detail}</p></div>
            </li>
          ))}
        </ul>
        {fail && <p className="rounded-lg border border-destructive/40 p-3 text-sm text-foreground">Problema encontrado: <b>{fail.label}</b> — {fail.detail}</p>}
        {audioUrl && <div><p className="mb-1 text-xs text-muted-foreground">Ouça o que foi gravado:</p><audio controls src={audioUrl} className="w-full" /></div>}
      </div>
    </AppShell>
  );
}
