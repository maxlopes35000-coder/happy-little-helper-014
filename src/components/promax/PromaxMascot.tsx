import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { ArrowRight, ChevronRight, MessageSquare, Minus, X } from "lucide-react";
import { PromaxCharacter } from "./PromaxCharacter";
import {
  PROMAX_EVENT, STATE_LABEL, TRANSIENT_MS, clampPosition, nextPromaxState, parseStoredMascot, tipsFor,
  type PromaxEvent, type PromaxState,
} from "@/services/promax-mascot";
import { sectionColor, sectionColorVar } from "@/config/section-colors";

const STORAGE_KEY = "ninja:promax-mascot:v1";
const SESSION_KEY = "ninja:promax-greeted";
const SIZE = 84;
const MINI = 48;
const IDLE_VARIANTS = ["look-left", "look-right", "nod", "stretch", "hop"] as const;

type Props = { moduleId?: string | undefined; moduleLabel?: string | undefined };

function readStored() {
  try { return parseStoredMascot(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null")); } catch { return null; }
}

/**
 * Floating PROMAX mascot. Draggable, remembers its place, wears the color of the current workspace,
 * reacts to the Ninja AI chat and gives tips about the screen. It never acts on its own.
 */
export function PromaxMascot({ moduleId, moduleLabel }: Props) {
  const navigate = useNavigate();
  const [mounted, setMounted] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [minimized, setMinimized] = useState(false);
  const [state, setState] = useState<PromaxState>("idle");
  const [idle, setIdle] = useState<string | undefined>();
  const [open, setOpen] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  const [bubble, setBubble] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const [dragging, setDragging] = useState(false);
  const [hopping, setHopping] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ dx: number; dy: number; sx: number; sy: number; moved: boolean } | null>(null);
  const lastInteraction = useRef(Date.now());

  const dispatch = useCallback((event: PromaxEvent) => setState((s) => nextPromaxState(s, event)), []);

  // Mount: restore position, greet once per session.
  useEffect(() => {
    const stored = readStored();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const mobile = vw < 1024;
    const fallback = { x: vw - SIZE - 20, y: vh - SIZE - (mobile ? 104 : 24) };
    setPos(clampPosition(stored ?? fallback, { w: SIZE, h: SIZE }, { w: vw, h: vh }));
    setMinimized(stored?.minimized ?? false);
    let first = false;
    try { first = !sessionStorage.getItem(SESSION_KEY); sessionStorage.setItem(SESSION_KEY, "1"); } catch { /* storage unavailable */ }
    dispatch({ type: "mount", firstVisitThisSession: first });
    if (first) setBubble("Pronto para a missão! Me toque para dicas desta tela.");
    setMounted(true);
  }, [dispatch]);

  const persist = useCallback((next: { x: number; y: number }, mini: boolean) => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...next, minimized: mini, hidden: false })); } catch { /* storage unavailable */ }
  }, []);

  // Keep on screen when the window changes size.
  useEffect(() => {
    if (!mounted) return;
    const onResize = () => setPos((p) => clampPosition(p, { w: SIZE, h: SIZE }, { w: window.innerWidth, h: window.innerHeight }));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [mounted]);

  // Events from other screens (chat, alerts…).
  useEffect(() => {
    const onEvent = (e: Event) => {
      const detail = (e as CustomEvent<PromaxEvent>).detail;
      if (detail) { lastInteraction.current = Date.now(); dispatch(detail); }
    };
    window.addEventListener(PROMAX_EVENT, onEvent);
    return () => window.removeEventListener(PROMAX_EVENT, onEvent);
  }, [dispatch]);

  // Transient states return to idle.
  useEffect(() => {
    const ms = TRANSIENT_MS[state];
    if (!ms) return;
    const t = window.setTimeout(() => dispatch({ type: "timeout" }), ms);
    return () => window.clearTimeout(t);
  }, [state, dispatch]);

  // Inactivity → nap; any input wakes it.
  useEffect(() => {
    const touch = () => {
      lastInteraction.current = Date.now();
      setState((s) => (s === "sleeping" ? nextPromaxState(s, { type: "interact" }) : s));
    };
    window.addEventListener("pointerdown", touch);
    window.addEventListener("keydown", touch);
    const iv = window.setInterval(() => dispatch({ type: "inactive", idleMs: Date.now() - lastInteraction.current }), 15_000);
    return () => { window.removeEventListener("pointerdown", touch); window.removeEventListener("keydown", touch); window.clearInterval(iv); };
  }, [dispatch]);

  // Small random idle gestures so it never looks frozen.
  useEffect(() => {
    if (state !== "idle") return;
    let clear: number | undefined;
    const t = window.setTimeout(() => {
      setIdle(IDLE_VARIANTS[Math.floor(Math.random() * IDLE_VARIANTS.length)]);
      clear = window.setTimeout(() => setIdle(undefined), 1500);
    }, 5000 + Math.random() * 6000);
    return () => { window.clearTimeout(t); if (clear) window.clearTimeout(clear); };
  }, [state, idle]);

  // Eyes follow the pointer (desktop, idle/listening only).
  useEffect(() => {
    if (!mounted || window.matchMedia?.("(pointer: coarse)").matches) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const el = rootRef.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const d = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, d / 300);
        el.style.setProperty("--look-x", `${((dx / d) * 3 * k).toFixed(2)}px`);
        el.style.setProperty("--look-y", `${((dy / d) * 1.6 * k).toFixed(2)}px`);
      });
    };
    window.addEventListener("pointermove", onMove);
    return () => { window.removeEventListener("pointermove", onMove); if (frame) cancelAnimationFrame(frame); };
  }, [mounted]);

  // New workspace: little hop, fresh tips.
  useEffect(() => {
    if (!mounted) return;
    setTipIndex(0);
    setHopping(true);
    const t = window.setTimeout(() => setHopping(false), 900);
    return () => window.clearTimeout(t);
  }, [moduleId, mounted]);

  useEffect(() => {
    if (!bubble) return;
    const t = window.setTimeout(() => setBubble(null), 5200);
    return () => window.clearTimeout(t);
  }, [bubble]);

  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y, sx: e.clientX, sy: e.clientY, moved: false };
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 5) return;
    if (!d.moved) { d.moved = true; setDragging(true); setOpen(false); }
    const size = minimized ? MINI : SIZE;
    setPos(clampPosition({ x: e.clientX - d.dx, y: e.clientY - d.dy }, { w: size, h: size }, { w: window.innerWidth, h: window.innerHeight }));
  };
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    setDragging(false);
    if (d?.moved) { persist(pos, minimized); return; }
    dispatch({ type: "interact" });
    if (minimized) { setMinimized(false); persist(pos, false); return; }
    setBubble(null);
    setOpen((o) => !o);
  };

  if (!mounted) return null;

  const color = sectionColor(moduleId);
  const tips = tipsFor(moduleId);
  const tip = tips[tipIndex % tips.length];
  const size = minimized ? MINI : SIZE;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const panelLeft = pos.x + size / 2 > vw / 2;
  const panelUp = pos.y + size / 2 > vh / 2;
  const style = { left: pos.x, top: pos.y, "--section-color": sectionColorVar(moduleId) } as CSSProperties;

  const ask = () => {
    const q = question.trim();
    setOpen(false);
    setQuestion("");
    dispatch({ type: "chat", phase: q ? "typing" : "ready" });
    void navigate({ to: "/conversa-ia", search: q ? { pergunta: q.slice(0, 500) } : {} });
  };

  return (
    <div
      ref={rootRef}
      className={`promax fixed z-[60] ${hopping ? "promax-hop" : ""}`}
      style={style}
      data-state={state}
      data-idle={idle}
      data-dragging={dragging}
    >
      {bubble && !open && (
        <div className={`promax-bubble absolute w-56 rounded-xl border bg-card/95 px-3 py-2 text-[12px] leading-snug text-card-foreground shadow-lg backdrop-blur ${panelLeft ? "right-full mr-2" : "left-full ml-2"} ${panelUp ? "bottom-2" : "top-2"}`}>
          {bubble}
        </div>
      )}

      {open && (
        <div
          role="dialog"
          aria-label="PROMAX — assistente"
          className={`promax-panel absolute w-[min(20rem,calc(100vw-1.5rem))] rounded-2xl border bg-card/95 p-3 text-card-foreground backdrop-blur-xl ${panelLeft ? "right-0" : "left-0"} ${panelUp ? "bottom-full mb-2" : "top-full mt-2"}`}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="flex items-start gap-2">
            <span className="promax-dot mt-1.5 h-2 w-2 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[9px] uppercase tracking-[.2em] text-muted-foreground">PROMAX · {STATE_LABEL[state]}</p>
              <p className="truncate text-sm font-semibold">{moduleLabel ?? "Central de comando"}</p>
            </div>
            <button type="button" aria-label="Minimizar mascote" onClick={() => { setOpen(false); setMinimized(true); persist(pos, true); }} className="rounded-md p-1 text-muted-foreground hover:text-foreground"><Minus size={14} /></button>
            <button type="button" aria-label="Fechar" onClick={() => setOpen(false)} className="rounded-md p-1 text-muted-foreground hover:text-foreground"><X size={14} /></button>
          </div>

          <div className="promax-accent-bg mt-2 rounded-lg border px-2.5 py-1.5 text-[11px]">
            <span className="promax-accent-text font-semibold">Cor deste espaço</span>
            <span className="text-muted-foreground"> · {color.meaning}</span>
          </div>

          <p className="mt-3 text-[13px] leading-relaxed">{tip}</p>
          {tips.length > 1 && (
            <button type="button" onClick={() => setTipIndex((i) => i + 1)} className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground">
              Próxima dica <ChevronRight size={12} />
            </button>
          )}

          <form className="mt-3 flex items-center gap-1.5" onSubmit={(e) => { e.preventDefault(); ask(); }}>
            <input
              value={question}
              onChange={(e) => { setQuestion(e.target.value); if (e.target.value && state !== "listening") dispatch({ type: "chat", phase: "typing" }); }}
              placeholder="Pergunte ao Ninja AI…"
              aria-label="Pergunta para o Ninja AI"
              className="min-w-0 flex-1 rounded-lg border border-border bg-background/70 px-2.5 py-2 text-[12px] outline-none focus:border-ring"
            />
            <button type="submit" aria-label="Levar pergunta para a conversa" className="promax-accent-bg grid h-9 w-9 shrink-0 place-items-center rounded-lg border"><ArrowRight size={15} className="promax-accent-text" /></button>
          </form>
          <button type="button" onClick={ask} className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground">
            <MessageSquare size={12} /> Abrir conversa completa
          </button>
          <p className="mt-2 text-[10px] text-muted-foreground">A pergunta abre na conversa para você revisar e enviar. Eu não faço nada sozinho.</p>
        </div>
      )}

      <button
        type="button"
        aria-label={minimized ? "Mostrar mascote PROMAX" : open ? "Fechar painel do PROMAX" : "Abrir painel do PROMAX"}
        aria-expanded={open}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { drag.current = null; setDragging(false); }}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (minimized) { setMinimized(false); persist(pos, false); } else setOpen((o) => !o); } }}
        className="promax-avatar block rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ width: size, height: size }}
      >
        <PromaxCharacter state={state} size={size} />
      </button>
    </div>
  );
}
