import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AudioLines, FileText, Loader2, Mic, Pause, Play, Plus, Square, Volume2, VolumeX, X } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { requestMicrophone, retainMicrophone, recordingMime, microphoneError, newAudioContext } from "@/lib/audio-permissions";
import { transcribeAudio } from "@/lib/audio-transcription";
import { isBargeIn, judgeHeard } from "@/services/voice-call";
import { haptic, keepScreenOn } from "@/lib/device-feel";
import { selectMaleVoice, selectSpeakingVoice } from "@/services/promax-voice";
import { getVoicePreferences, setVoicePreferences, useVoicePreferences } from "@/lib/promax-voice-preferences";
import { composeDocumentMessage, documentFormat } from "@/services/chat-documents";
import { readChatDocument } from "@/lib/chat-document-reader";

/** Text files the AI can read (their text goes into the message). Images go to the free vision models. */
export const ATTACH_ACCEPT = "image/png,image/jpeg,image/webp,image/gif,.pdf,.docx,.txt,.md,.csv,.json,.tsv,.html,.htm,.xml,.log,text/plain";

export type Attached = { kind: "image"; url: string; mediaType: string; name: string } | { kind: "doc"; name: string; text: string; partial?: boolean; note?: string };

export function useAttachments() {
  const [items, setItems] = useState<Attached[]>([]);
  const [pending, setPending] = useState(0);
  const epoch = useRef(0);
  useEffect(() => () => { epoch.current += 1; }, []);
  const add = (files: FileList | File[] | null) => {
    const run = epoch.current;
    for (const f of Array.from(files ?? [])) {
      if (/^image\/(png|jpeg|webp|gif)$/.test(f.type)) {
        if (f.size > 5 * 1024 * 1024) { toast.error(`${f.name}: imagem acima de 5 MB.`); continue; }
        const r = new FileReader();
        setPending(p => p + 1);
        r.onload = () => { if (epoch.current === run) setItems((cur) => (cur.filter((i) => i.kind === "image").length >= 4 ? (toast.error("Até 4 imagens por mensagem."), cur) : [...cur, { kind: "image", url: String(r.result), mediaType: f.type, name: f.name }])); };
        r.onerror = () => { if (epoch.current === run) toast.error(`${f.name}: falha ao ler imagem.`); };
        r.onloadend = () => { if (epoch.current === run) setPending(p => Math.max(0, p - 1)); };
        r.readAsDataURL(f);
      } else if (documentFormat(f.name, f.type)) {
        setPending(p => p + 1);
        void readChatDocument(f).then((result) => {
          if (epoch.current !== run) return;
          if (result.partial) toast.message(`${f.name}: leitura parcial. ${result.note || "Somente o início foi extraído."}`);
          setItems((cur) => [...cur, { kind: "doc", name: f.name, ...result }]);
        }).catch((error: unknown) => { if (epoch.current === run) toast.error(`${f.name}: ${error instanceof Error ? error.message : "Não foi possível ler o arquivo."}`); })
          .finally(() => { if (epoch.current === run) setPending(p => Math.max(0, p - 1)); });
      } else toast.error(`${f.name}: envie imagem, PDF, DOCX ou arquivo de texto.`);
    }
  };
  const images = items.flatMap((i) => (i.kind === "image" ? [i] : []));
  /** Typed text + the content of attached text files. */
  const composeText = (typed: string) => {
    const docs = items.flatMap((i) => i.kind === "doc" ? [i] : []);
    const message = composeDocumentMessage(typed, docs, images.length > 0);
    if (message.partial) toast.message("Limite da mensagem: parte dos anexos não será enviada.");
    return message.text;
  };
  return { items, images, pending, add, composeText, remove: (idx: number) => setItems((c) => c.filter((_, j) => j !== idx)), clear: () => { epoch.current += 1; setPending(0); setItems([]); } };
}

export function AttachPreview({ items, onRemove }: { items: Attached[]; onRemove: (i: number) => void }) {
  if (!items.length) return null;
  return (
    <div className="mb-2 flex flex-wrap gap-2">
      {items.map((it, i) => (
        <div key={i} className="relative">
          {it.kind === "image"
            ? <img src={it.url} alt={it.name} className="h-14 w-14 rounded-lg border border-border object-cover" />
            : <div title={it.note} className="flex h-14 max-w-[12rem] items-center gap-1 rounded-lg border border-border bg-background/60 px-2 text-[11px]"><FileText size={14} className="shrink-0" /><span className="min-w-0"><span className="block truncate">{it.name}</span>{it.partial && <span className="text-muted-foreground">Leitura parcial</span>}</span></div>}
          <Button type="button" variant="outline" size="icon" aria-label={`Remover ${it.name}`} onClick={() => onRemove(i)} className="absolute -right-1.5 -top-1.5 size-5 rounded-full p-0.5"><X size={11} /></Button>
        </div>
      ))}
    </div>
  );
}

export function AttachButton({ onFiles, className = "" }: { onFiles: (f: FileList | null) => void; className?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input ref={ref} type="file" accept={ATTACH_ACCEPT} multiple hidden onChange={(e) => { onFiles(e.currentTarget.files); e.currentTarget.value = ""; }} />
      <Button type="button" variant="outline" size="icon" aria-label="Anexar imagem ou arquivo" title="Anexar imagem, PDF, DOCX ou texto" onClick={() => ref.current?.click()} className={`h-9 w-9 shrink-0 text-muted-foreground hover:text-foreground ${className}`}><Plus size={16} /></Button>
    </>
  );
}

const pickMime = recordingMime;
const micHelp = () => microphoneError(new DOMException("", "NotAllowedError"));
const openMic = requestMicrophone;
async function transcribe(chunks: Blob[], mime: string): Promise<string> {
  return transcribeAudio(new Blob(chunks, { type: mime || "audio/webm" }));
}

/** The chat and mascot use the same complete-recording path, not browser dictation. */
export function MicButton({ onText, disabled, className = "", onState }: { onText: (t: string) => void; disabled?: boolean; className?: string; onState?: (s: "idle" | "rec" | "busy") => void }) {
  const mic = useHoldMic(onText);
  // D8: lets the composer show a "gravando" LED and the elapsed time, without changing how recording works.
  const stateRef = useRef(onState); stateRef.current = onState;
  useEffect(() => { stateRef.current?.(mic.state); }, [mic.state]);
  const label = mic.state === "rec" ? "Parar e enviar áudio" : "Falar por áudio";
  return <Button type="button" variant="outline" size="icon" aria-label={label} title={label} disabled={disabled || mic.state === "busy"} {...mic.props}
    className={`h-9 w-9 shrink-0 ${mic.state === "rec" ? "animate-pulse border-destructive text-destructive" : "text-muted-foreground"} ${className}`}>
    {mic.state === "busy" ? <Loader2 size={15} className="animate-spin" /> : mic.state === "rec" ? <Square size={13} /> : <Mic size={15} />}
  </Button>;
}

// ---------- Voz do PROMAX: grátis, do próprio aparelho, masculina e o mais natural possível ----------
export function pickMaleVoice(voices: SpeechSynthesisVoice[]) {
  return selectMaleVoice(voices);
}
let speakingNow = false;
const speakListeners = new Set<() => void>();
function setSpeaking(v: boolean) { speakingNow = v; speakListeners.forEach((f) => f()); }
export function isSpeaking() { return speakingNow; }
let unlocked = false;
/** iPhone/Android só liberam a voz depois de um toque: falamos um "nada" no primeiro toque. */
export function unlockSpeech() {
  if (typeof speechSynthesis === "undefined") return;
  // Destrava a cada toque (barato); alguns Androids "esquecem" a liberação.
  try { if (speechSynthesis.paused) speechSynthesis.resume(); if (!unlocked || !speechSynthesis.speaking) { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); } unlocked = true; } catch { /* ignore */ }
}
function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  const now = speechSynthesis.getVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise((r) => { const done = () => { clearTimeout(timer); speechSynthesis.removeEventListener("voiceschanged", done); r(speechSynthesis.getVoices()); }; const timer = setTimeout(done, 1500); speechSynthesis.addEventListener("voiceschanged", done, { once: true }); });
}
let speechRun = 0;
let cancelSpeech: (() => void) | null = null;
let currentUtterance: SpeechSynthesisUtterance | null = null;
/** Resolves on actual end/error/cancel, never just after queueing. */
export async function speak(text: string, voiceURI?: string): Promise<void> {
  stopSpeaking();
  const run = speechRun;
  if (typeof speechSynthesis === "undefined") throw new Error("Voz não suportada neste navegador.");
  const clean = text.replace(/```[\s\S]*?```/g, " ").replace(/\[F\d+\]/g, " ").replace(/[*#_`>|[\]()]/g, " ").replace(/\s+/g, " ").trim().slice(0, 4000);
  if (!clean) return;
  const voices = await loadVoices(); if (run !== speechRun) return;
  const prefs = getVoicePreferences();
  const desired = voiceURI || prefs.voiceURI;
  const voice = desired ? voices.find((v) => v.voiceURI === desired) : selectSpeakingVoice(voices, prefs.language)?.voice;
  if (!voice && desired) throw new Error("A voz escolhida não está disponível neste aparelho. Escolha outra em Identidade e voz do PROMAX.");
  if (!voice) throw new Error("Este aparelho não tem nenhuma voz em português instalada. No Android: Configurações → Acessibilidade → Saída de texto para fala → instale Português (Brasil).");
  const parts = clean.match(/[^.!?;:]+[.!?;:]?/g)?.flatMap((p) => p.match(/.{1,180}(?:\s|$)|.{1,180}/g) ?? [p]) ?? [clean];
  setSpeaking(true);
  try {
    for (const part of parts) {
      if (run !== speechRun) break;
      await new Promise<void>((resolve, reject) => {
        const u = new SpeechSynthesisUtterance(part.trim()); currentUtterance = u;
        u.lang = voice.lang; u.voice = voice; u.rate = prefs.rate; u.pitch = prefs.pitch; u.volume = prefs.volume;
        const watchdog = setTimeout(() => { speechSynthesis.cancel(); finish(new Error("A reprodução não terminou. Verifique a saída de texto para fala do aparelho.")); }, 30000);
        const resume = setInterval(() => { if (speechSynthesis.paused) speechSynthesis.resume(); }, 1000);
        let ended = false;
        const finish = (error?: Error) => { if (ended) return; ended = true; clearTimeout(watchdog); clearInterval(resume); cancelSpeech = null; currentUtterance = null; if (error) reject(error); else resolve(); };
        cancelSpeech = () => finish();
        u.onend = () => finish(); u.onerror = (e) => finish(e.error === "canceled" || e.error === "interrupted" ? undefined : new Error(`Reprodução de voz falhou: ${e.error}.`));
        speechSynthesis.speak(u);
      });
      if (prefs.style === "conciso" && run === speechRun) await new Promise((resolve) => setTimeout(resolve, 160));
    }
  } finally { if (run === speechRun) setSpeaking(false); }
}
export function stopSpeaking() { speechRun += 1; cancelSpeech?.(); cancelSpeech = null; if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); currentUtterance = null; setSpeaking(false); }
export function useSpeaking() {
  const [value, setValue] = useState(false);
  useEffect(() => { const update = () => setValue(speakingNow); speakListeners.add(update); update(); return () => { speakListeners.delete(update); }; }, []);
  return value;
}

/** Reads finished assistant answers aloud with the device's own voice (free, nothing leaves the device). */
export function useSpeakReplies(lastAssistant: { id: string; text: string } | null, done: boolean, force = false) {
  const prefs = useVoicePreferences();
  const on = prefs.spokenReplies;
  const spoken = useRef<string | null>(null);
  useEffect(() => { spoken.current = lastAssistant?.text.trim() ?? null; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const active = on || force;
  useEffect(() => {
    // Keyed by text: the history refresh after a reply swaps message ids, which used to restart the same answer.
    if (!active || !done || !lastAssistant || spoken.current === lastAssistant.text.trim()) return;
    spoken.current = lastAssistant.text.trim();
    void speak(lastAssistant.text).catch((e: unknown) => toast.error(e instanceof Error ? e.message : "Falha ao reproduzir voz."));
  }, [active, done, lastAssistant]);
  const toggle = (forceOff = false) => {
    unlockSpeech();
    const next = forceOff ? false : !on; setVoicePreferences({ spokenReplies: next });
    if (!next) stopSpeaking();
  };
  return { on, toggle };
}

export function SpeakToggle({ on, onToggle, className = "" }: { on: boolean; onToggle: () => void; className?: string }) {
  const label = on ? "Parar de ler as respostas em voz alta" : "Ler as respostas em voz alta";
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={on} onClick={onToggle} className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border ${on ? "border-ring text-foreground" : "border-border text-muted-foreground"} hover:text-foreground ${className}`}>
      {on ? <Volume2 size={15} /> : <VolumeX size={15} />}
    </button>
  );
}

/** Conversa livre: ouve, percebe quando você parou de falar, envia, espera a resposta ser lida e volta a ouvir. */
export function useHandsFree(onText: (t: string) => void, busy: boolean) {
  const [on, setOn] = useState(false);
  const [phase, setPhase] = useState<"off" | "ouvindo" | "pensando" | "falando" | "silenciado">("off");
  const [muted, setMuted] = useState(false); const mutedRef = useRef(false);
  const [heard, setHeard] = useState("");
  const onRef = useRef(false); const starting = useRef(false); const epoch = useRef(0);
  const busyRef = useRef(busy); const textRef = useRef(onText); busyRef.current = busy; textRef.current = onText;
  const stream = useRef<MediaStream | null>(null); const ctx = useRef<AudioContext | null>(null);
  const recorder = useRef<MediaRecorder | null>(null); const release = useRef<((end?: boolean) => void) | null>(null);
  const transcriptionAbort = useRef<AbortController | null>(null);
  const stop = () => {
    const active = onRef.current;
    epoch.current += 1; onRef.current = false; setOn(false); setPhase("off"); setHeard(""); mutedRef.current = false; setMuted(false);
    transcriptionAbort.current?.abort(); transcriptionAbort.current = null;
    if (recorder.current?.state === "recording") recorder.current.stop(); recorder.current = null;
    release.current?.(true); release.current = null; stream.current = null;
    void ctx.current?.close().catch(() => {}); ctx.current = null;
    if (active) { stopSpeaking(); void keepScreenOn(false); }
  };
  useEffect(() => {
    const pause = () => { if (onRef.current) { stop(); toast.message("Conversa pausada ao sair do app. Toque em Conversa para retomar."); } };
    const visible = () => { if (document.hidden) pause(); };
    // Only a hidden tab pauses: window blur also fires for the Android permission prompt and killed the call at start.
    document.addEventListener("visibilitychange", visible);
    return () => { document.removeEventListener("visibilitychange", visible); stop(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const waitIdle = async (run: number) => {
    const ac = ctx.current; const s = stream.current; if (!ac || !s) return;
    const an = ac.createAnalyser(); an.fftSize = 1024; const src = ac.createMediaStreamSource(s); src.connect(an);
    const buf = new Uint8Array(1024); let loud = 0;
    try {
      while (onRef.current && run === epoch.current && (busyRef.current || speakingNow || mutedRef.current)) {
        setPhase(mutedRef.current ? "silenciado" : speakingNow ? "falando" : "pensando");
        await new Promise((r) => setTimeout(r, 100));
        if (!mutedRef.current && speakingNow) { an.getByteTimeDomainData(buf); let sum = 0; for (const v of buf) sum += (v - 128) ** 2;
          const rms = Math.sqrt(sum / buf.length); loud = rms > 14 ? loud + 100 : 0;
          if (isBargeIn(loud, rms)) stopSpeaking();
        }
      }
    } finally { src.disconnect(); }
  };
  const listenOnce = (s: MediaStream, ac: AudioContext, run: number) => new Promise<{ chunks: Blob[]; mime: string }>((resolve, reject) => {
    const mime = pickMime(); const mr = mime ? new MediaRecorder(s, { mimeType: mime }) : new MediaRecorder(s); recorder.current = mr;
    const chunks: Blob[] = []; const an = ac.createAnalyser(); an.fftSize = 1024; const src = ac.createMediaStreamSource(s); src.connect(an);
    const buf = new Uint8Array(1024); let heard = false; let loudFrames = 0; let lastLoud = Date.now(); const began = Date.now();
    const tick: { current?: ReturnType<typeof setInterval> } = {};
    const clean = () => { if (tick.current !== undefined) clearInterval(tick.current); src.disconnect(); if (recorder.current === mr) recorder.current = null; };
    mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    mr.onerror = () => { clean(); reject(new Error("A gravação foi interrompida pelo aparelho.")); };
    mr.onstop = () => { clean(); resolve({ chunks: heard && !mutedRef.current ? chunks : [], mime: mr.mimeType || mime }); };
    mr.start(); // one complete file, flushed on stop
    tick.current = setInterval(() => {
      if (!onRef.current || epoch.current !== run || mutedRef.current) { if (mr.state !== "inactive") mr.stop(); return; }
      if (!s.getAudioTracks().some((t) => t.readyState === "live")) { clean(); reject(new Error("O aparelho encerrou o microfone. Inicie a conversa novamente.")); return; }
      an.getByteTimeDomainData(buf); let sum = 0; for (const v of buf) sum += (v - 128) ** 2;
      if (Math.sqrt(sum / buf.length) > 6) { loudFrames += 1; heard = loudFrames >= 3; lastLoud = Date.now(); }
      if ((heard && Date.now() - lastLoud > 1300) || (!heard && Date.now() - began > 15000) || Date.now() - began > 60000) { if (mr.state !== "inactive") mr.stop(); }
    }, 100);
  });
  const loop = async (run: number) => {
    try {
      while (onRef.current && epoch.current === run) {
        await waitIdle(run); if (!onRef.current || run !== epoch.current || !stream.current || !ctx.current) break;
        setPhase("ouvindo"); const audio = await listenOnce(stream.current, ctx.current, run);
        if (!onRef.current || run !== epoch.current || !audio.chunks.length) continue;
        setPhase("pensando"); transcriptionAbort.current = new AbortController();
        const v = judgeHeard(await transcribeAudio(new Blob(audio.chunks, { type: audio.mime || "audio/webm" }), transcriptionAbort.current.signal));
        transcriptionAbort.current = null;
        if (!onRef.current || run !== epoch.current || v.kind === "ignore") continue;
        if (v.kind === "stop") { stop(); break; }
        haptic("tap"); setHeard(v.text); textRef.current(v.text); await new Promise((r) => setTimeout(r, 600));
      }
    } catch (e) { if (run === epoch.current) { stop(); toast.error(e instanceof Error ? e.message : "Falha na conversa. Inicie novamente."); } }
  };
  const start = async () => {
    if (!getVoicePreferences().continuous) { toast.message("Conversa contínua desativada em Identidade e voz do PROMAX."); return; }
    if (starting.current) return; starting.current = true; const run = ++epoch.current; unlockSpeech();
    const micPromise = openMic(); // getUserMedia directly in the user gesture
    try {
      ctx.current = newAudioContext(); await ctx.current.resume(); const s = await micPromise;
      if (epoch.current !== run) { try { retainMicrophone()(true); } catch { /* another conversation owns it */ } return; }
      release.current = retainMicrophone(); stream.current = s; onRef.current = true; setOn(true); void loop(run); haptic("start"); void keepScreenOn(true);
    } catch (e) { await micPromise.catch(() => {}); stop(); toast.error(microphoneError(e)); } finally { starting.current = false; }
  };
  const toggleMute = () => { mutedRef.current = !mutedRef.current; setMuted(mutedRef.current); stream.current?.getAudioTracks().forEach((t) => { t.enabled = !mutedRef.current; }); if (mutedRef.current) stopSpeaking(); };
  return { on, phase, heard, muted, toggleMute, stop, toggle: () => onRef.current ? stop() : void start() };
}

export function HandsFreeButton({ on, phase, onToggle, heard = "", muted = false, onMute, className = "" }: { on: boolean; phase: string; onToggle: () => void; heard?: string; muted?: boolean; onMute?: () => void; className?: string }) {
  const label = on ? `Conversa: ${phase}. ${heard ? `Última fala: ${heard}.` : ""} Encerrar conversa` : "Iniciar conversa por voz com PROMAX";
  return <span className="inline-flex shrink-0 gap-1">
    <Button type="button" variant="outline" aria-label={label} title={label} aria-pressed={on} onClick={onToggle} className={`h-9 gap-1 px-2 text-[11px] ${on ? "text-foreground" : "text-muted-foreground"} ${className}`}><AudioLines size={14} className={on && phase === "ouvindo" ? "animate-pulse" : ""} />{on ? phase : "Conversa"}</Button>
    {on && onMute && <Button type="button" variant="outline" size="icon" className="h-9 w-9" onClick={onMute} aria-label={muted ? "Retomar microfone" : "Silenciar microfone"} title={muted ? "Retomar microfone" : "Silenciar microfone"}>{muted ? <Mic size={14} /> : <VolumeX size={14} />}</Button>}
  </span>;
}
export function AudioSettingsLink() { return <Link to="/teste-microfone" className="text-xs text-muted-foreground underline">Configurar meu áudio</Link>; }

export function lastAssistantText(messages: { id: string; role: string; parts: { type: string; text?: string }[] }[]) {
  const m = [...messages].reverse().find((x) => x.role === "assistant");
  return m ? { id: m.id, text: m.parts.map((p) => (p.type === "text" ? p.text ?? "" : "")).join("") } : null;
}

// ---------- Ditado ao vivo: um clique, o texto aparece enquanto fala; pausar/continuar ----------
type SR = { lang: string; continuous: boolean; interimResults: boolean; start: () => void; stop: () => void; onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };
function getSR(): (new () => SR) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Live dictation into the text box (free, device speech recognition). Falls back to MicButton when unsupported. */
export function DictateButton({ value, onChange, disabled, className = "" }: { value: string; onChange: (t: string) => void; disabled?: boolean; className?: string }) {
  const [state, setState] = useState<"idle" | "on" | "paused">("idle");
  const [supported, setSupported] = useState(true);
  const rec = useRef<SR | null>(null);
  const base = useRef(""); const finals = useRef(""); const want = useRef(false);
  const changeRef = useRef(onChange); changeRef.current = onChange;
  useEffect(() => { setSupported(!!getSR()); return () => { want.current = false; rec.current?.stop(); }; }, []);
  if (!supported) return <MicButton disabled={!!disabled} className={className} onText={(t) => onChange(value ? `${value} ${t}` : t)} />;

  const listen = () => {
    const C = getSR(); if (!C) return;
    const r = new C(); r.lang = "pt-BR"; r.continuous = true; r.interimResults = true;
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) { const res = e.results[i]; if (!res) continue; if (res.isFinal) finals.current += res[0].transcript + " "; else interim += res[0].transcript; }
      const spoken = (finals.current + interim).trim();
      changeRef.current(base.current ? `${base.current} ${spoken}` : spoken);
    };
    r.onerror = (e) => { if (e.error === "not-allowed" || e.error === "service-not-allowed") { want.current = false; setState("idle"); toast.error(micHelp()); } };
    r.onend = () => { if (want.current) { try { r.start(); } catch { /* reinício */ } } };
    rec.current = r; want.current = true;
    try { r.start(); } catch { toast.error(micHelp()); want.current = false; setState("idle"); return; }
  };
  const start = () => { haptic("start"); base.current = value.trim(); finals.current = ""; listen(); setState("on"); };
  const pause = () => { want.current = false; rec.current?.stop(); setState("paused"); };
  const resume = () => { base.current = value.trim(); finals.current = ""; listen(); setState("on"); };
  const stop = () => { want.current = false; rec.current?.stop(); setState("idle"); };

  const btn = "grid h-9 w-9 shrink-0 place-items-center rounded-lg border disabled:opacity-40";
  if (state === "idle") return (
    <button type="button" aria-label="Falar e escrever" title="Falar e escrever" disabled={disabled} onClick={start} className={`${btn} border-border text-muted-foreground hover:text-foreground ${className}`}><Mic size={15} /></button>
  );
  return (
    <span className="flex gap-1">
      <button type="button" aria-label={state === "on" ? "Pausar ditado" : "Continuar ditado"} title={state === "on" ? "Pausar" : "Continuar"} onClick={state === "on" ? pause : resume}
        className={`${btn} ${state === "on" ? "animate-pulse border-destructive text-destructive" : "border-border text-foreground"} ${className}`}>
        {state === "on" ? <Pause size={14} /> : <Play size={14} />}
      </button>
      <button type="button" aria-label="Encerrar ditado" title="Encerrar ditado" onClick={stop} className={`${btn} border-border text-muted-foreground hover:text-foreground ${className}`}><Square size={12} /></button>
    </span>
  );
}

/**
 * Microfone que funciona igual no celular (toque) e no notebook (mouse):
 * - segurar e soltar = grava enquanto segura e envia ao soltar;
 * - toque rápido = começa a gravar; outro toque = para e envia.
 */
export function useHoldMic(onText: (t: string) => void) {
  const [state, setState] = useState<"idle" | "rec" | "busy">("idle");
  const rec = useRef<MediaRecorder | null>(null); const starting = useRef(false); const mounted = useRef(true);
  const textRef = useRef(onText); textRef.current = onText;
  const cleanup = useRef<(() => void) | null>(null); const abort = useRef<AbortController | null>(null); const cancelled = useRef(false);
  const finish = () => { if (rec.current && rec.current.state !== "inactive") rec.current.stop(); };
  useEffect(() => {
    mounted.current = true;
    const pause = () => { if ((document.hidden || !document.hasFocus()) && rec.current) { cancelled.current = true; abort.current?.abort(); finish(); cleanup.current?.(); } };
    document.addEventListener("visibilitychange", pause); window.addEventListener("blur", pause);
    return () => { mounted.current = false; cancelled.current = true; abort.current?.abort(); finish(); cleanup.current?.(); document.removeEventListener("visibilitychange", pause); window.removeEventListener("blur", pause); };
  }, []);
  const begin = async () => {
    starting.current = true; cancelled.current = false; unlockSpeech(); stopSpeaking();
    const micPromise = openMic();
    let ac: AudioContext | null = null;
    try {
      ac = newAudioContext(); await ac.resume(); const stream = await micPromise;
      if (!mounted.current || cancelled.current) { void ac.close(); try { retainMicrophone()(true); } catch { /* another conversation owns it */ } return; }
      const release = retainMicrophone(); const mime = pickMime();
      const mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream); const chunks: Blob[] = [];
      const an = ac.createAnalyser(); an.fftSize = 1024; const src = ac.createMediaStreamSource(stream); src.connect(an);
      const buf = new Uint8Array(1024); let heard = false; let loudFrames = 0; let lastLoud = Date.now(); const began = Date.now();
      const tick: { current?: ReturnType<typeof setInterval> } = {}; let cleaned = false;
      cleanup.current = () => { if (cleaned) return; cleaned = true; if (tick.current !== undefined) clearInterval(tick.current); src.disconnect(); void ac?.close().catch(() => {}); release(cancelled.current); };
      mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      mr.onerror = () => { cancelled.current = true; cleanup.current?.(); if (mounted.current) { setState("idle"); toast.error("A gravação foi interrompida pelo aparelho."); } };
      mr.onstop = async () => {
        cleanup.current?.(); rec.current = null;
        if (!mounted.current) return;
        if (cancelled.current) { setState("idle"); return; }
        if (!heard) { setState("idle"); toast.message("Não detectei fala. Confira o microfone em Configurar meu áudio."); return; }
        setState("busy"); abort.current = new AbortController();
        try { const raw = await transcribeAudio(new Blob(chunks, { type: mr.mimeType || mime }), abort.current.signal); const verdict = judgeHeard(raw); if (mounted.current && !cancelled.current && verdict.kind === "send") textRef.current(verdict.text); }
        catch (e) { if (!cancelled.current && mounted.current) toast.error(e instanceof Error ? e.message : "Não consegui transcrever o áudio."); }
        if (mounted.current) setState("idle");
      };
      rec.current = mr; mr.start(); setState("rec"); haptic("start");
      tick.current = setInterval(() => {
        if (mr.state === "inactive") { cleanup.current?.(); return; }
        an.getByteTimeDomainData(buf); let sum = 0; for (const v of buf) sum += (v - 128) ** 2;
        if (Math.sqrt(sum / buf.length) > 6) { loudFrames += 1; heard = loudFrames >= 3; lastLoud = Date.now(); }
        if ((heard && Date.now() - lastLoud > 5000) || (!heard && Date.now() - began > 15000) || Date.now() - began > 300000) finish();
      }, 100);
    } catch (e) { await micPromise.catch(() => {}); void ac?.close().catch(() => {}); cleanup.current?.(); if (mounted.current) { setState("idle"); toast.error(microphoneError(e)); } }
    finally { starting.current = false; }
  };
  const toggle = () => { if (state === "busy" || starting.current) return; if (rec.current) finish(); else void begin(); };
  return { state, props: { onClick: (e: { stopPropagation: () => void }) => { e.stopPropagation(); toggle(); } } };
}
