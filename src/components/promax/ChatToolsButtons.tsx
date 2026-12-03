import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AudioLines, FileText, Loader2, Mic, Pause, Play, Plus, Square, Volume2, VolumeX, X } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { microphoneError } from "@/lib/audio-permissions";
import { haptic } from "@/lib/device-feel";
import { ATTACH_ACCEPT, useHoldMic, type Attached } from "./ChatTools";

/** Chat buttons (attach, mic, voice, dictation). Kept apart from the ChatTools hooks so React Fast Refresh can reload them. */
const micHelp = () => microphoneError(new DOMException("", "NotAllowedError"));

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

export function SpeakToggle({ on, onToggle, className = "" }: { on: boolean; onToggle: () => void; className?: string }) {
  const label = on ? "Parar de ler as respostas em voz alta" : "Ler as respostas em voz alta";
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={on} onClick={onToggle} className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border ${on ? "border-ring text-foreground" : "border-border text-muted-foreground"} hover:text-foreground ${className}`}>
      {on ? <Volume2 size={15} /> : <VolumeX size={15} />}
    </button>
  );
}

export function HandsFreeButton({ on, phase, onToggle, heard = "", muted = false, onMute, className = "" }: { on: boolean; phase: string; onToggle: () => void; heard?: string; muted?: boolean; onMute?: () => void; className?: string }) {
  const label = on ? `Conversa: ${phase}. ${heard ? `Última fala: ${heard}.` : ""} Encerrar conversa` : "Iniciar conversa por voz com PROMAX";
  return <span className="inline-flex shrink-0 gap-1">
    <Button type="button" variant="outline" aria-label={label} title={label} aria-pressed={on} onClick={onToggle} className={`h-9 gap-1 px-2 text-[11px] ${on ? "text-foreground" : "text-muted-foreground"} ${className}`}><AudioLines size={14} className={on && phase === "ouvindo" ? "animate-pulse" : ""} />{on ? phase : "Conversa"}</Button>
    {on && onMute && <Button type="button" variant="outline" size="icon" className="h-9 w-9" onClick={onMute} aria-label={muted ? "Retomar microfone" : "Silenciar microfone"} title={muted ? "Retomar microfone" : "Silenciar microfone"}>{muted ? <Mic size={14} /> : <VolumeX size={14} />}</Button>}
  </span>;
}

export function AudioSettingsLink() { return <Link to="/teste-microfone" className="text-xs text-muted-foreground underline">Configurar meu áudio</Link>; }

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
