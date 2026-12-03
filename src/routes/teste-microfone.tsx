import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, CircleDashed, Loader2, Mic, XCircle, Volume2, Square } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "@/components/ui/button";
import { audioEnvironment, permissionState, requestMicrophone, retainMicrophone, recordingMime, newAudioContext, microphoneError, type AccessState, type AudioEnvironment } from "@/lib/audio-permissions";
import { transcribeAudio } from "@/lib/audio-transcription";
import { speak, stopSpeaking, unlockSpeech, pickMaleVoice, useHandsFree } from "@/components/promax/ChatTools";
import { HandsFreeButton } from "@/components/promax/ChatToolsButtons";
import { VoiceSettings } from "@/components/promax/VoiceSettings";
import { firstFailure, micSteps, type MicFacts } from "../services/mic-test";
import { askPromax } from "@/lib/promax-brain-client";
import { useCurrentProject } from "@/lib/ninja-data";
import { selectSpeakingVoice, voiceGender } from "@/services/promax-voice";

const TITLE = "Central de áudio e permissões — NINJA PROMAX";
const DESCRIPTION = "Diagnóstico real de captura, gravação, transcrição e reprodução de voz do PROMAX.";
export const Route = createFileRoute("/teste-microfone")({
  head: () => ({ meta: [{ title: TITLE }, { name: "description", content: DESCRIPTION }, { property: "og:title", content: TITLE }, { property: "og:description", content: DESCRIPTION }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: MicTestPage,
});
const EMPTY: MicFacts = { supported: false, inIframe: false, secure: true, permission: "unknown", peakLevel: null, bytes: null, transcript: null, transcribeError: null };
const ACCESS: Record<AccessState, string> = { granted: "Liberado", prompt: "Aguardando autorização", denied: "Bloqueado", unknown: "Não verificado", unsupported: "Não suportado" };

function MicTestPage() {
  const [f, setF] = useState<MicFacts>(EMPTY); const [env, setEnv] = useState<AudioEnvironment | null>(null);
  const [camera, setCamera] = useState<AccessState>("unknown");
  const [level, setLevel] = useState(0); const [running, setRunning] = useState(false);
  const [stage, setStage] = useState(""); const [format, setFormat] = useState("");
  const [audioUrl, setAudioUrl] = useState<string | null>(null); const urlRef = useRef<string | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]); const [voiceURI, setVoiceURI] = useState("");
  const [playback, setPlayback] = useState<"untested" | "playing" | "finished" | "failed">("untested");
  const [heardVoice, setHeardVoice] = useState<boolean | null>(null); const [voiceError, setVoiceError] = useState("");
  const [continuous, setContinuous] = useState("");
  const { data: project } = useCurrentProject();
  const projectId = project?.projectId ?? null;
  const [brain, setBrain] = useState<{ state: "untested" | "waiting" | "ok" | "failed"; text: string }>({ state: "untested", text: "" });
  const mounted = useRef(true); const cleanup = useRef<(() => void) | null>(null); const abort = useRef<AbortController | null>(null);
  const hands = useHandsFree((text) => { setContinuous(text); void speak(`Ouvi: ${text}`).catch((e: unknown) => setVoiceError(e instanceof Error ? e.message : "Falha na voz.")); }, false);
  useEffect(() => {
    mounted.current = true;
    const refresh = () => { const e = audioEnvironment(); setEnv(e); setF((p) => ({ ...p, supported: e.microphone && e.recording && e.analyser, inIframe: e.iframe, secure: e.secure }));
      void permissionState("microphone").then((permission) => { if (mounted.current) setF((p) => ({ ...p, permission: permission === "unsupported" ? "unknown" : permission })); });
      void permissionState("camera").then((permission) => { if (mounted.current) setCamera(permission); });
    };
    const load = () => { const list = window.speechSynthesis?.getVoices() ?? []; setVoices(list); setVoiceURI((old) => old || pickMaleVoice(list)?.voice.voiceURI || ""); };
    refresh(); load(); window.speechSynthesis?.addEventListener("voiceschanged", load);
    window.addEventListener("focus", refresh); window.addEventListener("online", refresh); window.addEventListener("offline", refresh);
    return () => { mounted.current = false; cleanup.current?.(); abort.current?.abort(); stopSpeaking(); if (urlRef.current) URL.revokeObjectURL(urlRef.current); window.speechSynthesis?.removeEventListener("voiceschanged", load); window.removeEventListener("focus", refresh); window.removeEventListener("online", refresh); window.removeEventListener("offline", refresh); };
  }, []);
  useEffect(() => {
    if (!running) return;
    const pause = () => { cleanup.current?.(); abort.current?.abort(); setStage("Teste pausado ao sair do app. Inicie novamente."); setRunning(false); };
    const visible = () => { if (document.hidden) pause(); };
    document.addEventListener("visibilitychange", visible);
    return () => { document.removeEventListener("visibilitychange", visible); };
  }, [running]);
  async function testVoice(text = "Olá, Max. Este é o teste de voz do PROMAX.") {
    unlockSpeech(); setHeardVoice(null); setPlayback("playing"); setVoiceError("");
    try { await speak(text, voiceURI); if (mounted.current) setPlayback("finished"); }
    catch (e) { if (mounted.current) { setPlayback("failed"); setVoiceError(e instanceof Error ? e.message : "Falha ao reproduzir."); } }
  }
  async function run() {
    if (running) return;
    hands.stop(); unlockSpeech(); setRunning(true); setStage("Abrindo microfone"); setFormat(""); setPlayback("untested"); setVoiceError(""); setHeardVoice(null); setBrain({ state: "untested", text: "" });
    if (urlRef.current) URL.revokeObjectURL(urlRef.current); urlRef.current = null; setAudioUrl(null);
    setF((p) => ({ ...p, peakLevel: null, bytes: null, transcript: null, transcribeError: null }));
    const micPromise = requestMicrophone();
    let ac: AudioContext | null = null; let release: ((end?: boolean) => void) | null = null;
    let tick: ReturnType<typeof setInterval> | null = null; let recorder: MediaRecorder | null = null;
    let cancelWait: (() => void) | null = null; let stopped = false;
    const finish = () => { if (stopped) return; stopped = true; if (tick) clearInterval(tick); if (recorder?.state === "recording") recorder.stop(); cancelWait?.(); void ac?.close().catch(() => {}); release?.(true); };
    cleanup.current = finish;
    try {
      ac = newAudioContext(); await ac.resume(); const stream = await micPromise;
      if (!mounted.current || stopped) { finish(); return; }
      release = retainMicrophone(); setF((p) => ({ ...p, permission: "granted" }));
      const an = ac.createAnalyser(); const src = ac.createMediaStreamSource(stream); src.connect(an);
      const buf = new Uint8Array(an.fftSize); let peak = 0;
      tick = setInterval(() => { an.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128) / 128); peak = Math.max(peak, m); if (mounted.current) setLevel(m); }, 80);
      const mime = recordingMime(); recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      const mr = recorder; const chunks: Blob[] = []; mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      const completion = new Promise<void>((resolve, reject) => { mr.onstop = () => resolve(); mr.onerror = () => reject(new Error("O aparelho interrompeu a gravação.")); });
      const duration = new Promise<void>((resolve) => { const timer = setTimeout(resolve, 5000); cancelWait = () => { clearTimeout(timer); resolve(); }; });
      setStage("Gravando… diga: \"PROMAX, você está me ouvindo?\" (5 s)"); mr.start(); await duration;
      if (stopped || !mounted.current) return;
      mr.stop(); await completion; const blob = new Blob(chunks, { type: mr.mimeType || mime || "audio/webm" });
      finish(); src.disconnect(); setLevel(0); setFormat(blob.type);
      urlRef.current = URL.createObjectURL(blob); setAudioUrl(urlRef.current); setF((p) => ({ ...p, peakLevel: peak, bytes: blob.size }));
      setStage("Enviando para transcrição"); abort.current = new AbortController();
      const text = await transcribeAudio(blob, abort.current.signal);
      if (!mounted.current) return;
      setF((p) => ({ ...p, transcript: text }));
      if (!text.trim()) { setStage("Nada foi entendido. Fale mais perto do microfone e tente de novo."); return; }
      if (!projectId) { setBrain({ state: "failed", text: "Nenhum projeto aberto; o PROMAX precisa de um projeto para responder." }); setStage("Teste interrompido"); return; }
      setStage("PROMAX pensando…"); setBrain({ state: "waiting", text: "" });
      const reply = await askPromax(projectId, text, "/teste-microfone", abort.current.signal, true);
      if (!mounted.current) return;
      if (!reply.ok) { setBrain({ state: "failed", text: reply.error }); setStage("O PROMAX não respondeu; veja o motivo abaixo e tente de novo."); return; }
      setBrain({ state: "ok", text: reply.text });
      window.dispatchEvent(new Event("ninja:chat-updated"));
      setStage("PROMAX falando…"); await testVoice(reply.text);
      setStage("Fluxo completo executado; confirme se ouviu a resposta");
    } catch (e) {
      await micPromise.catch(() => {});
      if (mounted.current) { const message = microphoneError(e); setF((p) => ({ ...p, permission: e instanceof Error && e.name === "NotAllowedError" ? "denied" : p.permission, transcribeError: message })); setStage("Teste interrompido"); }
    } finally { finish(); if (mounted.current) { setLevel(0); setRunning(false); } }
  }
  const steps = micSteps(f); const fail = firstFailure(steps);
  const rows = [...steps,
    { id: "cerebro", label: "Resposta do PROMAX (mesmo cérebro do chat)", ok: brain.state === "ok" ? true : brain.state === "failed" ? false : null, detail: brain.state === "ok" ? brain.text.slice(0, 400) : brain.state === "failed" ? brain.text : brain.state === "waiting" ? "Pensando…" : "Não testado. Fica salva no histórico da conversa." },
    { id: "formato", label: "Formato da gravação", ok: format ? true : null, detail: format || "Não testado." },
    { id: "voz", label: "Voz do PROMAX", ok: playback === "failed" || heardVoice === false ? false : heardVoice === true && playback === "finished" ? true : null, detail: voiceError || (playback === "finished" ? "Reprodução terminou; confirme abaixo se ouviu." : playback === "playing" ? "Reproduzindo…" : "Não testado.") },
    { id: "continua", label: "Conversa contínua", ok: continuous ? true : null, detail: continuous ? `Fala reconhecida: ${continuous}. Retorno audível ainda exige confirmação.` : "Não testado. Teste separadamente abaixo." },
  ];
  return <AppShell><PageHeader eyebrow="PROMAX // ÁUDIO" title="Central de áudio e permissões" description="Captura, transcrição e voz do PROMAX." />
    <main className="mx-auto max-w-3xl space-y-5 p-4 pb-28">
      <section className="space-y-3 border-b border-border pb-5">
        <h2 className="font-semibold">Este aparelho</h2>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-muted-foreground">Abertura</dt><dd>{env ? env.standalone ? "Aplicativo instalado (standalone)" : "Navegador" : "Não verificado"}</dd></div>
          <div><dt className="text-muted-foreground">Conexão</dt><dd>{env ? env.online ? "Navegador online; servidor será testado na transcrição" : "Sem conexão" : "Não verificado"}</dd></div>
          <div><dt className="text-muted-foreground">Microfone</dt><dd>{ACCESS[f.permission]}</dd></div>
          <div><dt className="text-muted-foreground">Câmera</dt><dd>{env?.camera ? ACCESS[camera] : "Não suportado"} — não solicitada</dd></div>
          <div><dt className="text-muted-foreground">Reconhecimento do navegador</dt><dd>{env ? env.recognition ? "Disponível; não testado" : "Não suportado; transcrição por gravação disponível" : "Não verificado"}</dd></div>
          <div><dt className="text-muted-foreground">Reprodução</dt><dd>{env?.speech ? "Disponível; não exige microfone" : "Não suportado / não verificado"}</dd></div>
        </dl>
        <details className="text-sm text-muted-foreground"><summary className="cursor-pointer">Autorizar no Android</summary><p className="mt-2">A instalação na tela inicial não torna o site um aplicativo nativo. No Chrome, abra Configurações → Configurações do site → Microfone e permita este endereço. No Android, confira Aplicativos → Chrome → Permissões → Microfone. A ausência de Microfone na ficha do atalho não prova bloqueio. Em uma WebView, o aplicativo que a contém precisa oferecer suporte nativo.</p></details>
      </section>
      <section className="space-y-3">
        <Button onClick={() => void run()} disabled={running || !env?.microphone || hands.on} className="h-auto min-h-10 w-full whitespace-normal py-3"><span className="flex items-center gap-2">{running ? <Loader2 size={18} className="shrink-0 animate-spin" /> : <Mic size={18} className="shrink-0" />}{running ? stage : "Testar comunicação completa com PROMAX"}</span></Button>
        <p role="status" className="text-sm text-muted-foreground">{stage || "Aguardando teste de captura, gravação, transcrição e voz."}</p>
        <progress max={1} value={Math.min(1, level * 3)} aria-label="Nível de áudio" className="h-2 w-full accent-primary" />
        <ul className="divide-y divide-border">{rows.map((s) => <li key={s.id} className="flex gap-3 py-3">{s.ok === true ? <CheckCircle2 className="h-5 w-5 shrink-0 text-foreground" /> : s.ok === false ? <XCircle className="h-5 w-5 shrink-0 text-destructive" /> : <CircleDashed className="h-5 w-5 shrink-0 text-muted-foreground" />}<div className="min-w-0"><p className="text-sm font-medium">{s.label}</p><p className="break-words text-xs text-muted-foreground">{s.detail}</p></div></li>)}</ul>
        {fail && <p className="border-l-2 border-destructive pl-3 text-sm">Problema encontrado: {fail.label} — {fail.detail}</p>}
        {audioUrl && <audio controls src={audioUrl} className="w-full" aria-label="Ouvir gravação" />}
      </section>
      <section className="space-y-3 border-t border-border pt-5"><h2 className="font-semibold">Voz do PROMAX</h2>
        <label className="block text-sm">Voz do aparelho<select value={voiceURI} onChange={(e) => setVoiceURI(e.target.value)} className="mt-1 w-full rounded border border-border bg-background p-2 text-foreground"><option value="">{voices.length ? "Automática (masculina; senão melhor voz em português)" : "Nenhuma voz disponível"}</option>{voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang}) · {voiceGender(v)}</option>)}</select></label>
        <p className="text-xs text-muted-foreground" role="status">{(() => { const chosen = voiceURI ? voices.find((v) => v.voiceURI === voiceURI) : selectSpeakingVoice(voices)?.voice; if (!voices.length) return "O navegador ainda não informou vozes."; if (!chosen) return "Nenhuma voz em português neste aparelho. Instale Português (Brasil) na saída de texto para fala do Android."; const g = voiceGender(chosen); return `Vai falar com: ${chosen.name} (${chosen.lang}) — ${g === "masculina" ? "masculina pelo nome" : g === "feminina" ? "feminina pelo nome" : "gênero não identificado pelo nome; ouça e escolha outra se preferir"}.`; })()}</p>
        <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => void testVoice()} disabled={!env?.speech || playback === "playing"}><Volume2 size={16} />Testar voz</Button><Button variant="outline" onClick={() => { stopSpeaking(); setPlayback("untested"); }}><Square size={16} />Interromper</Button></div>
        {playback === "finished" && <div className="flex flex-wrap items-center gap-2 text-sm"><span>Você ouviu?</span><Button variant="outline" onClick={() => setHeardVoice(true)}>Sim</Button><Button variant="outline" onClick={() => setHeardVoice(false)}>Não</Button></div>}
      </section>
      <section className="space-y-3 border-t border-border pt-5"><h2 className="font-semibold">Conversa contínua</h2><HandsFreeButton on={hands.on} phase={hands.phase} heard={hands.heard} onToggle={hands.toggle} muted={hands.muted} onMute={hands.toggleMute} /><p role="status" className="text-sm text-muted-foreground">{continuous || "Aguardando uma fala. Este teste devolve o texto por voz; a inteligência e o histórico são testados na conversa completa."}</p><Link to="/conversa-ia" className="inline-block text-sm underline">Abrir conversa completa com PROMAX</Link></section>
      <VoiceSettings />
    </main></AppShell>;
}
