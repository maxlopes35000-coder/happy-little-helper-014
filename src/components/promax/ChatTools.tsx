import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AudioLines, FileText, Loader2, Mic, Pause, Play, Plus, Square, Volume2, VolumeX, X } from "lucide-react";
import { getFreshAccessToken } from "@/lib/session-retry";
import { isBargeIn, judgeHeard } from "@/services/voice-call";
import { haptic, keepScreenOn } from "@/lib/device-feel";

/** Text files the AI can read (their text goes into the message). Images go to the free vision models. */
const TEXT_EXT = /\.(txt|md|csv|json|tsv|html?|xml|log)$/i;
const MAX_DOC_CHARS = 18_000;
export const ATTACH_ACCEPT = "image/png,image/jpeg,image/webp,image/gif,.txt,.md,.csv,.json,.tsv,.html,.htm,.xml,.log,text/plain";

export type Attached = { kind: "image"; url: string; mediaType: string; name: string } | { kind: "doc"; name: string; text: string };

export function useAttachments() {
  const [items, setItems] = useState<Attached[]>([]);
  const add = (files: FileList | File[] | null) => {
    for (const f of Array.from(files ?? [])) {
      if (/^image\/(png|jpeg|webp|gif)$/.test(f.type)) {
        if (f.size > 5 * 1024 * 1024) { toast.error(`${f.name}: imagem acima de 5 MB.`); continue; }
        const r = new FileReader();
        r.onload = () => setItems((cur) => (cur.filter((i) => i.kind === "image").length >= 4 ? (toast.error("Até 4 imagens por mensagem."), cur) : [...cur, { kind: "image", url: String(r.result), mediaType: f.type, name: f.name }]));
        r.readAsDataURL(f);
      } else if (TEXT_EXT.test(f.name) || f.type.startsWith("text/")) {
        if (f.size > 2 * 1024 * 1024) { toast.error(`${f.name}: arquivo acima de 2 MB.`); continue; }
        void f.text().then((t) => {
          if (t.length > MAX_DOC_CHARS) toast.message(`${f.name}: só o começo do arquivo será lido.`);
          setItems((cur) => [...cur, { kind: "doc", name: f.name, text: t.slice(0, MAX_DOC_CHARS) }]);
        });
      } else toast.error(`${f.name}: envie imagem (PNG, JPG, WEBP, GIF) ou arquivo de texto (TXT, CSV, MD, JSON).`);
    }
  };
  const images = items.flatMap((i) => (i.kind === "image" ? [i] : []));
  /** Typed text + the content of attached text files. */
  const composeText = (typed: string) => {
    const docs = items.flatMap((i) => (i.kind === "doc" ? [`\n\n[Arquivo: ${i.name}]\n${i.text}`] : []));
    const base = typed.trim() || (images.length ? "Analise esta imagem." : docs.length ? "Analise este arquivo." : "");
    return (base + docs.join("")).slice(0, 24_000);
  };
  return { items, images, add, composeText, remove: (idx: number) => setItems((c) => c.filter((_, j) => j !== idx)), clear: () => setItems([]) };
}

export function AttachPreview({ items, onRemove }: { items: Attached[]; onRemove: (i: number) => void }) {
  if (!items.length) return null;
  return (
    <div className="mb-2 flex flex-wrap gap-2">
      {items.map((it, i) => (
        <div key={i} className="relative">
          {it.kind === "image"
            ? <img src={it.url} alt={it.name} className="h-14 w-14 rounded-lg border border-border object-cover" />
            : <div className="flex h-14 max-w-[9rem] items-center gap-1 rounded-lg border border-border bg-background/60 px-2 text-[11px]"><FileText size={14} className="shrink-0" /><span className="truncate">{it.name}</span></div>}
          <button type="button" aria-label={`Remover ${it.name}`} onClick={() => onRemove(i)} className="absolute -right-1.5 -top-1.5 rounded-full border border-border bg-background p-0.5"><X size={11} /></button>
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
      <button type="button" aria-label="Anexar imagem ou arquivo" title="Anexar imagem ou arquivo de texto" onClick={() => ref.current?.click()} className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border text-muted-foreground hover:text-foreground ${className}`}><Plus size={16} /></button>
    </>
  );
}

function pickMime() {
  if (typeof MediaRecorder === "undefined") return "";
  for (const t of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus", "audio/aac"]) if (MediaRecorder.isTypeSupported?.(t)) return t;
  return "";
}
function micHelp() {
  if (typeof window !== "undefined" && window.self !== window.top) return "O editor bloqueia o microfone. Abra o app em uma aba própria (ou no site publicado).";
  if (typeof window !== "undefined" && !window.isSecureContext) return "O microfone só funciona em endereço seguro (https).";
  return "Libere o microfone para este site nas configurações do navegador e tente de novo.";
}
let micWatch = false;
function watchMicPermission() {
  if (micWatch || typeof navigator === "undefined" || !navigator.permissions?.query) return;
  micWatch = true;
  navigator.permissions.query({ name: "microphone" as PermissionName }).then((st) => {
    st.onchange = () => { if (st.state === "granted") toast.success("Microfone liberado, Max. Toque no botão de novo para falar."); };
  }).catch(() => { micWatch = false; });
}
async function openMic() {
  watchMicPermission();
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") throw new Error("Seu navegador não permite gravar áudio. No iPhone, use o Safari atualizado.");
  // Reaproveita o microfone já liberado: pedir de novo a cada toque faz o celular mostrar a liberação toda vez.
  if (micStream && micStream.getAudioTracks().some((t) => t.readyState === "live")) { keepMic(); return micStream; }
  micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  keepMic(); return micStream;
}
let micStream: MediaStream | null = null;
let micTimer: ReturnType<typeof setTimeout> | null = null;
/** Desliga o microfone de verdade depois de 3 min sem uso (a luz de gravação apaga). */
function keepMic() {
  if (micTimer) clearTimeout(micTimer);
  micTimer = setTimeout(() => { micStream?.getTracks().forEach((t) => t.stop()); micStream = null; }, 180000);
}
/** Grava a partir do microfone compartilhado sem desligá-lo ao terminar. */
function releaseStream(stream: MediaStream) { if (stream !== micStream) stream.getTracks().forEach((t) => t.stop()); else keepMic(); }
async function transcribe(chunks: Blob[], mime: string): Promise<string | null> {
  const type = (mime || "audio/webm").split(";")[0] ?? "audio/webm";
  const form = new FormData();
  form.append("audio", new Blob(chunks, { type }), type.includes("mp4") || type.includes("aac") ? "voz.mp4" : type.includes("ogg") ? "voz.ogg" : "voz.webm");
  const token = await getFreshAccessToken();
  const res = await fetch("/api/ninja-ai/transcribe", { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: form });
  const out = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
  if (!res.ok || !out.text?.trim()) { if (!res.ok) toast.error(out.error ?? "Não consegui entender o áudio."); return null; }
  return out.text.trim();
}

/** Tap to record, tap again to stop; the speech becomes text (free Whisper on Groq). */
export function MicButton({ onText, disabled, className = "" }: { onText: (t: string) => void; disabled?: boolean; className?: string }) {
  const [state, setState] = useState<"idle" | "rec" | "busy">("idle");
  const rec = useRef<MediaRecorder | null>(null);
  const start = async () => {
    unlockSpeech();
    try {
      const stream = await openMic();
      const mime = pickMime();
      const mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream); const chunks: Blob[] = [];
      mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      mr.onstop = async () => {
        releaseStream(stream);
        setState("busy");
        try { const t = await transcribe(chunks, mr.mimeType || mime); if (t) onText(t); else toast.error("Não ouvi nada. Fale mais perto do microfone."); }
        catch { toast.error("Não consegui enviar o áudio. Tente de novo."); }
        setState("idle");
      };
      rec.current = mr; mr.start(250); setState("rec");
    } catch (e) { toast.error(e instanceof Error && e.message.startsWith("Seu navegador") ? e.message : micHelp()); }
  };
  const label = state === "rec" ? "Parar e enviar áudio" : "Falar por áudio";
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled || state === "busy"} onClick={() => (state === "rec" ? rec.current?.stop() : void start())}
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border ${state === "rec" ? "animate-pulse border-destructive text-destructive" : "border-border text-muted-foreground hover:text-foreground"} disabled:opacity-40 ${className}`}>
      {state === "busy" ? <Loader2 size={15} className="animate-spin" /> : state === "rec" ? <Square size={13} /> : <Mic size={15} />}
    </button>
  );
}

// ---------- Voz do PROMAX: grátis, do próprio aparelho, masculina e o mais natural possível ----------
const MALE = /(antonio|antônio|daniel|felipe|donato|fabio|fábio|humberto|julio|júlio|nicolau|valerio|valério|thiago|ricardo|duarte|cristiano|male|mascul|homem)/i;
const FEMALE = /(francisca|maria|luciana|joana|fernanda|helena|leila|let[ií]cia|manuela|yara|giovanna|brenda|elza|raquel|thalita|camila|vit[oó]ria|female|femin|mulher)/i;
const NATURAL = /(natural|online|neural|premium|enhanced|aprimorad)/i;
export function pickMaleVoice(voices: SpeechSynthesisVoice[]) {
  const pt = voices.filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith("pt"));
  const score = (v: SpeechSynthesisVoice) => (MALE.test(v.name) ? 100 : 0) - (FEMALE.test(v.name) ? 100 : 0) + (NATURAL.test(v.name) ? 30 : 0) + (v.lang.toLowerCase().includes("br") ? 10 : 0) + (v.localService ? 0 : 5);
  const best = [...pt].sort((a, b) => score(b) - score(a))[0];
  return best ? { voice: best, male: MALE.test(best.name) && !FEMALE.test(best.name) } : null;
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
  return new Promise((r) => { const done = () => r(speechSynthesis.getVoices()); speechSynthesis.addEventListener("voiceschanged", done, { once: true }); setTimeout(done, 1500); });
}
export async function speak(text: string) {
  if (typeof speechSynthesis === "undefined") return;
  const clean = text.replace(/```[\s\S]*?```/g, " ").replace(/\[F\d+\]/g, " ").replace(/[*#_`>|[\]()]/g, " ").replace(/\s+/g, " ").trim().slice(0, 4000);
  if (!clean) return;
  const picked = pickMaleVoice(await loadVoices());
  // Frases curtas: o Chrome corta falas longas e assim soa menos robótico.
  const parts = clean.match(/[^.!?;:]+[.!?;:]?/g)?.map((x) => x.trim()).filter(Boolean) ?? [clean];
  // Chrome perde a fala dita logo depois de cancel(): só cancela se houver algo tocando e espera um pouco.
  if (speechSynthesis.speaking || speechSynthesis.pending) { speechSynthesis.cancel(); await new Promise((r) => setTimeout(r, 150)); }
  setSpeaking(true);
  const keep = setInterval(() => { if (!speechSynthesis.speaking && !speechSynthesis.pending) { clearInterval(keep); setSpeaking(false); return; } if (speechSynthesis.paused) speechSynthesis.resume(); }, 1000);
  if (!picked && !speechSynthesis.getVoices().length) toast.message("Seu aparelho não tem voz instalada para português. Instale em Configurações > Idioma > Texto para fala.");
  parts.forEach((p, i) => {
    const u = new SpeechSynthesisUtterance(p); u.lang = picked?.voice.lang ?? "pt-BR";
    if (picked) u.voice = picked.voice;
    u.rate = 0.98; u.pitch = picked?.male ? 0.9 : 0.7; // voz feminina do aparelho fica mais grave
    if (i === parts.length - 1) { u.onend = () => setSpeaking(false); u.onerror = () => setSpeaking(false); }
    speechSynthesis.speak(u);
  });
  // Chrome às vezes trava a fila depois do cancel(); "resume" destrava.
  setTimeout(() => { try { if (speechSynthesis.paused) speechSynthesis.resume(); } catch { /* ignore */ } }, 250);
}
export function stopSpeaking() { if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); setSpeaking(false); }

const SPEAK_KEY = "ninja.chat.voz";
/** Reads finished assistant answers aloud with the device's own voice (free, nothing leaves the device). */
export function useSpeakReplies(lastAssistant: { id: string; text: string } | null, done: boolean, force = false) {
  const [on, setOn] = useState(false);
  const spoken = useRef<string | null>(null);
  useEffect(() => { setOn(localStorage.getItem(SPEAK_KEY) === "1"); }, []);
  const active = on || force;
  useEffect(() => {
    if (!active || !done || !lastAssistant || spoken.current === lastAssistant.id) return;
    if (spoken.current === null) { spoken.current = lastAssistant.id; return; } // don't read old history on open
    spoken.current = lastAssistant.id;
    void speak(lastAssistant.text);
  }, [active, done, lastAssistant]);
  useEffect(() => { if (lastAssistant && spoken.current === null) spoken.current = lastAssistant.id; }, [lastAssistant]);
  const toggle = () => {
    unlockSpeech();
    const next = !on; setOn(next); localStorage.setItem(SPEAK_KEY, next ? "1" : "0");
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
  const [phase, setPhase] = useState<"off" | "ouvindo" | "pensando" | "falando">("off");
  const onRef = useRef(false); const busyRef = useRef(busy); const textRef = useRef(onText);
  busyRef.current = busy; textRef.current = onText;
  const stream = useRef<MediaStream | null>(null); const ctx = useRef<AudioContext | null>(null);
  const stop = () => {
    onRef.current = false; setOn(false); setPhase("off"); setHeard(""); void keepScreenOn(false);
    stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null;
    void ctx.current?.close().catch(() => {}); ctx.current = null; stopSpeaking();
  };
  useEffect(() => () => stop(), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onVis = () => { if (document.hidden && onRef.current) { stop(); toast("Conversa pausada: o celular corta o microfone com a tela apagada ou o app em segundo plano. Toque em Conversa para voltar."); } else if (!document.hidden && onRef.current) void keepScreenOn(true); };
    document.addEventListener("visibilitychange", onVis); return () => document.removeEventListener("visibilitychange", onVis);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [heard, setHeard] = useState("");
  // Enquanto o PROMAX pensa/fala, vigia o microfone: se o Max falar por cima, ele para de falar e volta a ouvir.
  const waitIdle = async () => {
    const ac = ctx.current; const s = stream.current;
    const an = ac && s ? ac.createAnalyser() : null; const src = an && ac && s ? ac.createMediaStreamSource(s) : null;
    if (an && src) { an.fftSize = 1024; src.connect(an); }
    const buf = new Uint8Array(1024); let loudMs = 0;
    while (onRef.current && (busyRef.current || speakingNow)) {
      setPhase(speakingNow ? "falando" : "pensando");
      await new Promise((r) => setTimeout(r, 100));
      if (an && speakingNow) {
        an.getByteTimeDomainData(buf); let sum = 0; for (const v of buf) sum += (v - 128) ** 2;
        const rms = Math.sqrt(sum / buf.length); loudMs = rms > 14 ? loudMs + 100 : 0;
        if (isBargeIn(loudMs, rms)) { stopSpeaking(); break; }
      }
    }
    src?.disconnect();
  };
  const listenOnce = (s: MediaStream, ac: AudioContext) => new Promise<Blob[] & { mime?: string | undefined }>((resolve) => {
    const mime = pickMime();
    const mr = mime ? new MediaRecorder(s, { mimeType: mime }) : new MediaRecorder(s);
    const chunks: Blob[] & { mime?: string | undefined } = []; chunks.mime = mr.mimeType || mime;
    const an = ac.createAnalyser(); an.fftSize = 1024; const src = ac.createMediaStreamSource(s); src.connect(an);
    const buf = new Uint8Array(an.fftSize); let heard = false; let lastLoud = Date.now(); const began = Date.now();
    mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    mr.onstop = () => { src.disconnect(); resolve(heard ? chunks : Object.assign([], { mime: chunks.mime })); };
    mr.start(250);
    const tick = setInterval(() => {
      if (!onRef.current) { clearInterval(tick); if (mr.state !== "inactive") mr.stop(); return; }
      an.getByteTimeDomainData(buf); let sum = 0; for (const v of buf) sum += (v - 128) ** 2;
      const rms = Math.sqrt(sum / buf.length);
      if (rms > 6) { heard = true; lastLoud = Date.now(); }
      const quiet = Date.now() - lastLoud;
      if ((heard && quiet > 1300) || (!heard && Date.now() - began > 15000) || Date.now() - began > 60000) { clearInterval(tick); mr.stop(); }
    }, 100);
  });
  const loop = async () => {
    while (onRef.current) {
      await waitIdle(); if (!onRef.current || !stream.current || !ctx.current) break;
      setPhase("ouvindo");
      const chunks = await listenOnce(stream.current, ctx.current);
      if (!onRef.current || !chunks.length) continue;
      setPhase("pensando");
      try {
        const v = judgeHeard(await transcribe(chunks, chunks.mime ?? ""));
        if (!onRef.current || v.kind === "ignore") continue;
        if (v.kind === "stop") { toast.success("Conversa encerrada. Até já, Max."); stop(); break; }
        haptic("tap"); setHeard(v.text); textRef.current(v.text); await new Promise((r) => setTimeout(r, 600));
      }
      catch { toast.error("Falha ao enviar o áudio. Continuo ouvindo."); }
    }
  };
  const start = async () => {
    unlockSpeech();
    try {
      stream.current = await openMic();
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx.current = new AC(); await ctx.current.resume();
      onRef.current = true; setOn(true); void loop(); haptic("start"); void keepScreenOn(true);
      toast.success("Chamada ligada. Pode falar, Max. Fale por cima para me interromper, ou diga \"encerrar conversa\".");
    } catch (e) { stop(); toast.error(e instanceof Error && e.message.startsWith("Seu navegador") ? e.message : micHelp()); }
  };
  return { on, phase, heard, toggle: () => (onRef.current ? stop() : void start()) };
}

export function HandsFreeButton({ on, phase, onToggle, heard = "", className = "" }: { on: boolean; phase: string; onToggle: () => void; heard?: string; className?: string }) {
  const label = on ? `Chamada: ${phase}.${heard ? ` Última fala: "${heard}".` : ""} Toque para desligar` : "Chamada de voz com o PROMAX (sem digitar)";
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={on} onClick={onToggle}
      className={`flex h-9 shrink-0 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold ${on ? "border-destructive text-destructive" : "border-border text-muted-foreground hover:text-foreground"} ${className}`}>
      <AudioLines size={14} className={on && phase === "ouvindo" ? "animate-pulse" : ""} />{on ? phase : "Conversa"}
    </button>
  );
}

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
      for (let i = e.resultIndex; i < e.results.length; i++) { const res = e.results[i]!; if (res.isFinal) finals.current += res[0].transcript + " "; else interim += res[0].transcript; }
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
  const rec = useRef<MediaRecorder | null>(null);
  const starting = useRef<Promise<void> | null>(null);
  const textRef = useRef(onText); textRef.current = onText;
  const begin = async () => {
    unlockSpeech(); stopSpeaking();
    try {
      const stream = await openMic();
      const mime = pickMime();
      const mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream); const chunks: Blob[] = [];
      mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      mr.onstop = async () => {
        releaseStream(stream); rec.current = null;
        setState("busy");
        try { const t = await transcribe(chunks, mr.mimeType || mime); if (t) textRef.current(t); else toast.error("Não ouvi nada. Fale mais perto do microfone."); }
        catch { toast.error("Não consegui enviar o áudio. Tente de novo."); }
        setState("idle");
      };
      rec.current = mr; mr.start(250); setState("rec"); haptic("start");
      try {
        const ac = new AudioContext(); const an = ac.createAnalyser(); an.fftSize = 1024; ac.createMediaStreamSource(stream).connect(an);
        const buf = new Uint8Array(1024); let heard = false; let lastLoud = Date.now(); const began = Date.now();
        const tick = setInterval(() => {
          if (mr.state === "inactive") { clearInterval(tick); void ac.close().catch(() => {}); return; }
          an.getByteTimeDomainData(buf); let sum = 0; for (const v of buf) sum += (v - 128) ** 2;
          if (Math.sqrt(sum / buf.length) > 6) { heard = true; lastLoud = Date.now(); }
          if ((heard && Date.now() - lastLoud > 5000) || (!heard && Date.now() - began > 15000) || Date.now() - began > 300000) finish();
        }, 100);
      } catch { /* sem detecção de silêncio: toque de novo para enviar */ }
    } catch (e) { setState("idle"); toast.error(e instanceof Error && e.message.startsWith("Seu navegador") ? e.message : micHelp()); }
  };
  const finish = () => { const mr = rec.current; if (mr && mr.state !== "inactive") { haptic("tap"); mr.stop(); } };
  // Um clique só: toca e fala; envia sozinho quando você para de falar (ou toque de novo para enviar já).
  const onPointerDown = (e: { preventDefault: () => void; stopPropagation: () => void; button?: number }) => {
    e.stopPropagation(); if (e.button !== undefined && e.button > 0) return; e.preventDefault();
    if (state === "busy" || starting.current) return;
    if (rec.current) { finish(); return; }
    starting.current = begin().finally(() => { starting.current = null; });
  };
  const onPointerUp = (e: { stopPropagation: () => void }) => { e.stopPropagation(); };
  const props = {
    onPointerDown, onPointerUp, onPointerCancel: onPointerUp,
    onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
    style: { touchAction: "none", WebkitUserSelect: "none", userSelect: "none", WebkitTouchCallout: "none" } as Record<string, string>,
  };
  return { state, props };
}
