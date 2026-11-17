import { useCallback, useEffect, useRef, useState } from "react";
import { Bot, Cog, Globe2, Lock, Plug, ShieldCheck, Volume2, VolumeX, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { EffectsControls } from "@/components/ninja-ui/EffectsControls";
import { useShellPreferences } from "@/lib/shell-preferences";
import { useMovimentoReduzido } from "@/lib/design/hooks";
import { LoginPanel } from "./LoginPanel";
import { setSound, soundOn, tick, whoosh } from "./entry-sound";
import type { SceneMode, SceneState } from "./command-scene";
import "./command-entry.css";

const INTRO_KEY = "cmd-intro-visto";
type Gsap = typeof import("gsap").gsap;

/** Cinematic entry: real loading → quantum jump → glass login, then a scroll-driven presentation. */
export function CommandEntry({ checkSession = false }: { checkSession?: boolean }) {
  const prefs = useShellPreferences();
  const systemReduced = useMovimentoReduzido();
  const [status, setStatus] = useState("Iniciando…");
  const [progress, setProgress] = useState(0.05);
  const [phase, setPhase] = useState<"intro" | "on">("intro");
  const [mode, setMode] = useState<SceneMode | null>(null);
  const [som, setSom] = useState(false);
  const state = useRef<SceneState>({ jump: 0, scroll: 0, px: 0, py: 0, flash: 0 });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const loginRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const gsapRef = useRef<Gsap | null>(null);
  const sceneRef = useRef<{ pause: () => void; resume: () => void; dispose: () => void } | null>(null);
  const finished = useRef(false);
  const reduced = useRef(false);

  const finishIntro = useCallback((animate: boolean) => {
    if (finished.current) return;
    finished.current = true;
    try { sessionStorage.setItem(INTRO_KEY, "1"); } catch { /* ignore */ }
    setPhase("on");
    const g = gsapRef.current, box = loginRef.current;
    if (!g || !box || !animate || reduced.current) {
      if (box) { box.style.opacity = "1"; box.style.transform = "none"; box.style.filter = "none"; }
      if (reduced.current && box && g) g.fromTo(box, { opacity: 0 }, { opacity: 1, duration: 0.3 });
      return;
    }
    whoosh();
    const s = state.current;
    const tl = g.timeline();
    tl.to(s, { jump: 1, duration: 0.9, ease: "power2.in" })
      .to(flashRef.current, { opacity: 0.55, duration: 0.04 }).to(flashRef.current, { opacity: 0, duration: 0.04 })
      .to(s, { jump: 0, duration: 0.9, ease: "expo.out" })
      .fromTo(box, { opacity: 0, scale: 0.96, filter: "blur(12px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.9, ease: "expo.out" }, "<");
  }, []);

  /** Short jump that covers the switch to the panel after a successful sign-in. */
  const leaveJump = useCallback(() => new Promise<void>((resolve) => {
    const g = gsapRef.current;
    if (!g || reduced.current) return resolve();
    whoosh();
    g.timeline({ onComplete: resolve }).to(state.current, { jump: 1, duration: 0.6, ease: "power2.in" }).to(rootRef.current, { opacity: 0, duration: 0.2 }, "-=0.2");
  }), []);

  // Real loading: session + fonts + scene. Time cap 3.5 s first time, 0.9 s after.
  useEffect(() => {
    reduced.current = systemReduced || prefs.effects !== "full";
    if (reduced.current && finished.current && loginRef.current) {
      gsapRef.current?.killTweensOf(loginRef.current);
      loginRef.current.style.opacity = "1";
      loginRef.current.style.transform = "none";
      loginRef.current.style.filter = "none";
    }
    try { setSom(sessionStorage.getItem("cmd-som") === "1"); if (sessionStorage.getItem("cmd-som") === "1") setSound(true); } catch { /* ignore */ }
    const seen = (() => { try { return sessionStorage.getItem(INTRO_KEY) === "1"; } catch { return false; } })();
    const cap = seen ? 900 : 3500;
    let alive = true, done = 0;
    let context: ReturnType<Gsap["context"]> | undefined;
    const total = 3;
    const step = (label: string) => { if (!alive) return; done++; setProgress(0.05 + (done / total) * 0.95); if (done < total) setStatus(label); else { setStatus("Pronto."); window.setTimeout(() => finishIntro(true), 120); } };
    const timer = window.setTimeout(() => finishIntro(true), cap);

    void (async () => {
      setStatus("Verificando sessão…");
      if (checkSession) {
        try {
          const { supabase } = await import("@/integrations/supabase/client");
          const { data } = await supabase.auth.getSession();
          if (data.session) { window.location.replace("/onboarding"); return; }
        } catch { /* stay on entry */ }
      }
      step("Carregando fontes…");
      await Promise.race([document.fonts?.ready, new Promise((r) => window.setTimeout(r, 1500))]).catch(() => {});
      step("Preparando a cena…");
    })();

    void (async () => {
      const [{ gsap }, { ScrollTrigger }, sceneMod] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger"), import("./command-scene")]);
      if (!alive) return;
      gsap.registerPlugin(ScrollTrigger);
      gsapRef.current = gsap;
      context = gsap.context(() => { if (!reduced.current) animateCircuits(gsap, rootRef.current); }, rootRef.current ?? undefined);
      const m = reduced.current ? "css" : sceneMod.escolherModo();
      const canvas = canvasRef.current;
      const fallback = () => { sceneRef.current?.dispose(); sceneRef.current = null; setMode("css"); };
      if (m === "css" || !canvas) { setMode("css"); step("Pronto."); }
      else {
        try {
          setMode(m);
          sceneRef.current = sceneMod.createCommandScene(canvas, m, state.current, { onFallback: fallback, onFirstFrame: () => step("Pronto.") });
        } catch { fallback(); step("Pronto."); }
      }
      context.add(() => setupScroll(gsap, ScrollTrigger, rootRef.current, state.current, reduced.current));
    })();

    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") finishIntro(false); };
    window.addEventListener("keydown", onKey);
    return () => { alive = false; window.clearTimeout(timer); window.removeEventListener("keydown", onKey); context?.revert(); sceneRef.current?.dispose(); sceneRef.current = null; };
  }, [checkSession, finishIntro, prefs.effects, systemReduced]);

  // Pause when the tab is hidden or the entry leaves the screen.
  useEffect(() => {
    const vis = () => (document.hidden ? sceneRef.current?.pause() : sceneRef.current?.resume());
    document.addEventListener("visibilitychange", vis);
    const io = new IntersectionObserver(([e]) => (e?.isIntersecting && !document.hidden ? sceneRef.current?.resume() : sceneRef.current?.pause()));
    if (rootRef.current) io.observe(rootRef.current);
    return () => { document.removeEventListener("visibilitychange", vis); io.disconnect(); };
  }, []);

  // Pointer parallax (mouse or finger), cursor glow and magnetic buttons.
  useEffect(() => {
    if (prefs.effects !== "full" || systemReduced) {
      state.current.px = 0; state.current.py = 0;
      rootRef.current?.style.setProperty("--px", "0"); rootRef.current?.style.setProperty("--py", "0");
      return;
    }
    const desktop = window.matchMedia("(pointer: fine)").matches && !reduced.current;
    const glow = rootRef.current?.querySelector<HTMLElement>(".cmd-cursor");
    const move = (e: PointerEvent) => {
      state.current.px = (e.clientX / window.innerWidth - 0.5) * 2;
      state.current.py = (e.clientY / window.innerHeight - 0.5) * 2;
      rootRef.current?.style.setProperty("--px", String(state.current.px));
      rootRef.current?.style.setProperty("--py", String(state.current.py));
      if (desktop && glow) glow.style.transform = `translate(${e.clientX - 160}px, ${e.clientY - 160}px)`;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [prefs.effects, systemReduced]);

  const toggleSom = () => { const n = !som; setSom(n); setSound(n); if (n) tick(); };
  const focusLogin = () => { window.scrollTo({ top: 0, behavior: reduced.current ? "auto" : "smooth" }); window.setTimeout(() => loginRef.current?.querySelector<HTMLInputElement>("input")?.focus(), 350); };

  return (
    <div ref={rootRef} className={`cmd-root ${mode === "css" ? "is-css" : ""}`} data-cena={mode ?? "pendente"}>
      <canvas ref={canvasRef} className="cmd-canvas" aria-hidden />
      <div className="cmd-css-bg" aria-hidden><i className="cmd-stars" /><i className="cmd-floor" /></div>
      <div ref={flashRef} className="cmd-flash" aria-hidden />
      <div className="cmd-cursor" aria-hidden />

      {phase === "intro" && (
        <div className="cmd-loader" role="status" aria-live="polite">
          <svg className="cmd-circuits" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden>
            {CIRCUITS.map((d, i) => <path key={i} d={d} className="cmd-circuit" />)}
          </svg>
          <div className="cmd-mark">N</div>
          <div className="cmd-bar"><span style={{ transform: `scaleX(${progress})` }} /></div>
          <p className="cmd-status">{status}</p>
          <button type="button" className="cmd-skip" onClick={() => finishIntro(false)}>Pular <kbd>Esc</kbd></button>
        </div>
      )}

      <button type="button" onClick={toggleSom} className="cmd-sound" aria-pressed={som} aria-label={som ? "Desligar sons" : "Ligar sons"} title={som ? "Desligar sons" : "Ligar sons"}>
        {som ? <Volume2 size={15} /> : <VolumeX size={15} />}
      </button>
      <div className="cmd-effects">
        <Popover>
          <PopoverTrigger asChild><Button variant="outline" size="sm" aria-label="Efeitos visuais"><Sparkles size={16} />{prefs.effects === "reduced" ? "Otimizada" : "Efeitos"}</Button></PopoverTrigger>
          <PopoverContent align="start" className="w-72 border-border bg-popover p-4"><EffectsControls /></PopoverContent>
        </Popover>
      </div>

      <main className="cmd-main">
        <section className="cmd-hero">
          <div className="cmd-hero-copy" data-anim="hero">
            <p className="cmd-kicker"><span className="cmd-dot" /> NINJA PROMAX · CENTRO DE COMANDO</p>
            <h1>Chega de decidir <em>no escuro.</em></h1>
            <p className="cmd-sub">Radar de mercado, Biblioteca de anúncios, Ninja AI e trava de risco, num só comando.</p>
            <div className="cmd-hero-actions">
              <button type="button" className="cmd-cta cmd-magnet" onClick={focusLogin} onPointerEnter={tick}><span className="relative">Entrar no comando</span></button>
              <a href="#como-funciona" className="cmd-ghost">Ver como funciona</a>
            </div>
          </div>
          <div ref={loginRef} className="cmd-login" style={{ opacity: 0 }}>
            <LoginPanel beforeLeave={leaveJump} />
          </div>
          <a href="#como-funciona" className="cmd-scroll-hint">Role para conhecer ↓</a>
        </section>

        <section id="como-funciona" className="cmd-sec cmd-radar" data-sec="radar">
          <div className="cmd-sec-copy"><span className="cmd-tag">01 · RADAR</span><h2>O que está em alta, por país.</h2><p>Veja o que está em alta por país, com a fonte de cada número.</p></div>
          <div className="cmd-visual cmd-tilt">
            <span className="cmd-demo">DEMONSTRAÇÃO</span>
            <svg viewBox="0 0 300 300" className="cmd-globe" aria-label="Globo ilustrativo com marcadores de demonstração">
              <circle cx="150" cy="150" r="120" />
              {[30, 60, 90].map((r) => <ellipse key={r} cx="150" cy="150" rx={r} ry="120" />)}
              {[-80, -40, 0, 40, 80].map((y) => <ellipse key={y} cx="150" cy={150 + y} rx={Math.sqrt(120 * 120 - y * y)} ry={Math.sqrt(120 * 120 - y * y) * 0.18} />)}
              {MARKERS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" className="cmd-marker" />)}
            </svg>
          </div>
        </section>

        <section className="cmd-sec cmd-fontes" data-sec="fontes">
          <div className="cmd-visual">
            <svg viewBox="0 -14 400 292" className="cmd-net" aria-label="Fontes oficiais ligadas ao comando">
              {SOURCES.map((s, i) => <path key={s.n} d={`M200 130 C ${200 + (s.x - 200) / 2} 130, ${200 + (s.x - 200) / 2} ${s.y}, ${s.x} ${s.y}`} className="cmd-wire" style={{ ["--i" as string]: i }} />)}
              <circle cx="200" cy="130" r="22" className="cmd-hub" /><text x="200" y="135" textAnchor="middle" className="cmd-hub-t">N</text>
              {SOURCES.map((s) => <g key={s.n} className="cmd-node"><circle cx={s.x} cy={s.y} r="7" /><text x={s.x} y={s.y + (s.y < 130 ? -14 : 22)} textAnchor="middle">{s.n}</text></g>)}
            </svg>
          </div>
          <div className="cmd-sec-copy"><span className="cmd-tag"><Plug size={12} /> 02 · FONTES</span><h2>Suas contas oficiais, ligadas.</h2><p>Conecte suas contas oficiais. Nada é raspado.</p></div>
        </section>

        <section className="cmd-sec cmd-ai" data-sec="ai">
          <div className="cmd-sec-copy"><span className="cmd-tag"><Bot size={12} /> 03 · NINJA AI</span><h2>Um analista que olha o seu anúncio.</h2><p>Mande foto, vídeo ou link de um anúncio e receba nota e melhorias.</p></div>
          <div className="cmd-visual cmd-holo cmd-tilt">
            <span className="cmd-demo">DEMONSTRAÇÃO</span>
            <div className="cmd-msg me">Analisa esse criativo pra mim?</div>
            <div className="cmd-msg ai"><b>Gancho:</b> forte, mostra a dor logo de cara.<br /><b>Prova:</b> fraca — falta um depoimento real.<br /><b>Chamada:</b> deixe o botão mais claro.</div>
            <div className="cmd-msg ai small">Exemplo ilustrativo, não é análise de um anúncio real.</div>
          </div>
        </section>

        <section className="cmd-sec cmd-lib" data-sec="lib">
          <div className="cmd-sec-copy wide"><span className="cmd-tag">04 · BIBLIOTECA E VALIDAÇÃO</span><h2>Cada anúncio passa por 5 critérios.</h2><p>A análise é estrutural: mostramos o porquê de cada nota. <span className="cmd-demo inline">DEMONSTRAÇÃO</span></p></div>
          <div className="cmd-cards">
            {CRITERIA.map(([t, d]) => (
              <div key={t} className="cmd-card"><div className="cmd-card-in"><div className="cmd-card-f">{t}</div><div className="cmd-card-b">{d}</div></div></div>
            ))}
          </div>
        </section>

        <section className="cmd-sec cmd-auto" data-sec="auto">
          <div className="cmd-visual cmd-gears" aria-hidden>
            <Cog className="cmd-gear g1" /><Cog className="cmd-gear g2" /><Cog className="cmd-gear g3" />
          </div>
          <div className="cmd-sec-copy">
            <span className="cmd-tag">05 · AUTOMAÇÃO COM TRAVA</span><h2>Radar → Decisão → Ação.</h2>
            <div className="cmd-flow"><span><Globe2 size={14} /> Radar</span><i /><span><ShieldCheck size={14} /> Decisão</span><i /><span><Cog size={14} /> Ação</span></div>
            <p className="cmd-lock"><Lock size={13} /> Trava anti-escuro: você define quanto aceita perder.</p>
          </div>
        </section>

        <section className="cmd-sec cmd-final" data-sec="final">
          <h2>Pronto para assumir o comando?</h2>
          <button type="button" className="cmd-cta cmd-magnet big" onClick={focusLogin} onPointerEnter={tick}><span className="relative">Entrar no comando</span></button>
          <p className="cmd-foot"><a href="/sobre">Sobre a plataforma</a> · <a href="/privacy">Privacidade</a> · <a href="/terms">Termos</a></p>
        </section>
      </main>
    </div>
  );
}

const CIRCUITS = [
  "M0 120 H180 L220 160 H360", "M800 90 H600 L560 130 H430", "M0 480 H140 L190 430 H330", "M800 520 H650 L610 470 H470",
  "M120 0 V90 L160 130", "M680 0 V70 L640 110", "M100 600 V520 L140 480", "M700 600 V530 L660 490", "M260 300 H330", "M470 300 H540",
];
const MARKERS = [[110, 110], [190, 95], [205, 175], [120, 190], [165, 225], [240, 135]] as const;
const SOURCES = [{ n: "Meta", x: 60, y: 50 }, { n: "Google", x: 340, y: 50 }, { n: "TikTok", x: 30, y: 200 }, { n: "Hotmart", x: 370, y: 210 }, { n: "Kiwify", x: 200, y: 245 }, { n: "Stripe", x: 200, y: 18 }];
const CRITERIA = [
  ["Gancho", "Prende nos 3 primeiros segundos?"], ["Dor", "Fala de um problema real do público?"], ["Prova", "Mostra evidência, não só promessa?"],
  ["Oferta", "Está claro o que a pessoa recebe?"], ["Chamada", "Diz exatamente o próximo passo?"],
] as const;

function animateCircuits(g: Gsap, root: HTMLElement | null) {
  const paths = Array.from(root?.querySelectorAll<SVGPathElement>(".cmd-circuit") ?? []);
  paths.forEach((p) => {
    const L = p.getTotalLength(); p.style.strokeDasharray = `${L}`; p.style.strokeDashoffset = `${L}`;
    g.to(p, { strokeDashoffset: 0, duration: 0.6 + Math.random() * 0.8, delay: Math.random() * 1.2, ease: "power2.out" });
  });
}

function setupScroll(g: Gsap, ST: typeof import("gsap/ScrollTrigger").ScrollTrigger, root: HTMLElement | null, s: SceneState, reduced: boolean) {
  if (!root) return;
  ST.create({ trigger: root, start: "top top", end: "bottom bottom", onUpdate: (self) => { s.scroll = self.progress; } });
  if (reduced) return;
  const q = (sel: string) => root.querySelector(sel);
  const sec = (name: string) => q(`[data-sec="${name}"]`);
  // each section enters differently; scrub makes it reversible
  g.from(q('[data-sec="radar"] .cmd-sec-copy'), { x: -60, opacity: 0, scrollTrigger: { trigger: sec("radar"), start: "top 85%", end: "top 40%", scrub: true } });
  g.from(q(".cmd-globe"), { rotate: -60, scale: 0.6, opacity: 0, scrollTrigger: { trigger: sec("radar"), start: "top 85%", end: "top 30%", scrub: true } });
  g.from(root.querySelectorAll(".cmd-marker"), { scale: 0, opacity: 0, transformOrigin: "center", stagger: 0.15, scrollTrigger: { trigger: sec("radar"), start: "top 60%", end: "center 40%", scrub: true } });
  root.querySelectorAll<SVGPathElement>(".cmd-wire").forEach((p) => { const L = p.getTotalLength(); p.style.strokeDasharray = `${L}`; });
  g.fromTo(root.querySelectorAll(".cmd-wire"), { strokeDashoffset: (_i: number, el: SVGPathElement) => el.getTotalLength() }, { strokeDashoffset: 0, stagger: 0.12, scrollTrigger: { trigger: sec("fontes"), start: "top 80%", end: "center 45%", scrub: true } });
  g.from(root.querySelectorAll(".cmd-node"), { opacity: 0.15, stagger: 0.12, scrollTrigger: { trigger: sec("fontes"), start: "top 70%", end: "center 40%", scrub: true } });
  g.from(q('[data-sec="fontes"] .cmd-sec-copy'), { y: 50, opacity: 0, filter: "blur(8px)", scrollTrigger: { trigger: sec("fontes"), start: "top 80%", end: "top 45%", scrub: true } });
  g.from(q(".cmd-holo"), { x: 120, skewY: 6, opacity: 0, scrollTrigger: { trigger: sec("ai"), start: "top 85%", end: "top 35%", scrub: true } });
  g.from(root.querySelectorAll(".cmd-msg"), { y: 20, opacity: 0, stagger: 0.25, scrollTrigger: { trigger: sec("ai"), start: "top 60%", end: "center 45%", scrub: true } });
  g.fromTo(root.querySelectorAll(".cmd-card-in"), { rotateY: 0 }, { rotateY: 180, stagger: 0.1, scrollTrigger: { trigger: sec("lib"), start: "top 60%", end: "bottom 60%", scrub: true } });
  g.from(root.querySelectorAll(".cmd-gear"), { scale: 0, opacity: 0, stagger: 0.15, scrollTrigger: { trigger: sec("auto"), start: "top 85%", end: "top 45%", scrub: true } });
  g.to(q(".g1"), { rotate: 360, scrollTrigger: { trigger: sec("auto"), start: "top bottom", end: "bottom top", scrub: true } });
  g.to(q(".g2"), { rotate: -540, scrollTrigger: { trigger: sec("auto"), start: "top bottom", end: "bottom top", scrub: true } });
  g.to(q(".g3"), { rotate: 450, scrollTrigger: { trigger: sec("auto"), start: "top bottom", end: "bottom top", scrub: true } });
  g.from(root.querySelectorAll(".cmd-flow > *"), { opacity: 0, x: -20, stagger: 0.1, scrollTrigger: { trigger: sec("auto"), start: "top 70%", end: "center 50%", scrub: true } });
  g.from(q('[data-sec="final"]'), { scale: 0.85, opacity: 0, scrollTrigger: { trigger: sec("final"), start: "top 95%", end: "top 55%", scrub: true } });

  // liquid fill origin + light magnetism (desktop only)
  const fine = window.matchMedia("(pointer: fine)").matches;
  root.querySelectorAll<HTMLElement>(".cmd-cta").forEach((b) => {
    b.addEventListener("pointermove", (e) => {
      const r = b.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top;
      b.style.setProperty("--x", `${x}px`); b.style.setProperty("--y", `${y}px`);
      if (fine && b.classList.contains("cmd-magnet")) b.style.translate = `${((x / r.width) - 0.5) * 12}px ${((y / r.height) - 0.5) * 12}px`;
    });
    b.addEventListener("pointerleave", () => { b.style.translate = "0 0"; });
  });
  if (fine) root.querySelectorAll<HTMLElement>(".cmd-tilt").forEach((c) => {
    c.addEventListener("pointermove", (e) => { const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; c.style.transform = `perspective(900px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg)`; });
    c.addEventListener("pointerleave", () => { c.style.transform = ""; });
  });
}

export const isSoundOn = soundOn;
