import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { FileText, Loader2, Mic, Plus, Square, Volume2, VolumeX, X } from "lucide-react";
import { getFreshAccessToken } from "@/lib/session-retry";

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

/** Hold-free voice: tap to record, tap again to stop; the speech becomes text (free Whisper on Groq). */
export function MicButton({ onText, disabled, className = "" }: { onText: (t: string) => void; disabled?: boolean; className?: string }) {
  const [state, setState] = useState<"idle" | "rec" | "busy">("idle");
  const rec = useRef<MediaRecorder | null>(null);
  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") { toast.error("Seu navegador não permite gravar áudio."); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream); const chunks: Blob[] = [];
      mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setState("busy");
        try {
          const type = mr.mimeType || "audio/webm";
          const form = new FormData();
          form.append("audio", new Blob(chunks, { type }), type.includes("mp4") ? "voz.mp4" : type.includes("ogg") ? "voz.ogg" : "voz.webm");
          const token = await getFreshAccessToken();
          const res = await fetch("/api/ninja-ai/transcribe", { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: form });
          const out = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
          if (!res.ok || !out.text) toast.error(out.error ?? "Não consegui entender o áudio.");
          else onText(out.text);
        } catch { toast.error("Não consegui enviar o áudio. Tente de novo."); }
        setState("idle");
      };
      rec.current = mr; mr.start(); setState("rec");
    } catch { toast.error("Libere o microfone no navegador para falar com o PROMAX. Se estiver no editor, abra o app em uma aba própria."); }
  };
  const label = state === "rec" ? "Parar e enviar áudio" : "Falar por áudio";
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled || state === "busy"} onClick={() => (state === "rec" ? rec.current?.stop() : void start())}
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border ${state === "rec" ? "animate-pulse border-destructive text-destructive" : "border-border text-muted-foreground hover:text-foreground"} disabled:opacity-40 ${className}`}>
      {state === "busy" ? <Loader2 size={15} className="animate-spin" /> : state === "rec" ? <Square size={13} /> : <Mic size={15} />}
    </button>
  );
}

const SPEAK_KEY = "ninja.chat.voz";
/** Reads finished assistant answers aloud with the browser's own voice (free, nothing leaves the device). */
export function useSpeakReplies(lastAssistant: { id: string; text: string } | null, done: boolean) {
  const [on, setOn] = useState(false);
  const spoken = useRef<string | null>(null);
  useEffect(() => { setOn(localStorage.getItem(SPEAK_KEY) === "1"); }, []);
  useEffect(() => {
    if (!on || !done || !lastAssistant || spoken.current === lastAssistant.id || typeof speechSynthesis === "undefined") return;
    if (spoken.current === null) { spoken.current = lastAssistant.id; return; } // don't read old history on open
    spoken.current = lastAssistant.id;
    const clean = lastAssistant.text.replace(/[*#_`>|[\]()]/g, " ").replace(/\s+/g, " ").slice(0, 3000);
    const u = new SpeechSynthesisUtterance(clean); u.lang = "pt-BR";
    const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("pt"));
    if (voice) u.voice = voice;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  }, [on, done, lastAssistant]);
  useEffect(() => { if (lastAssistant && spoken.current === null) spoken.current = lastAssistant.id; }, [lastAssistant]);
  const toggle = () => {
    const next = !on; setOn(next); localStorage.setItem(SPEAK_KEY, next ? "1" : "0");
    if (!next && typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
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

export function lastAssistantText(messages: { id: string; role: string; parts: { type: string; text?: string }[] }[]) {
  const m = [...messages].reverse().find((x) => x.role === "assistant");
  return m ? { id: m.id, text: m.parts.map((p) => (p.type === "text" ? p.text ?? "" : "")).join("") } : null;
}
