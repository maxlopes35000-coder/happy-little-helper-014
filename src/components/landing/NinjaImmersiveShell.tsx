import { type ReactNode, useEffect, useRef } from "react";
import { Activity, Cpu, Crosshair, Radar, ShieldCheck } from "lucide-react";

export function NinjaImmersiveShell({ children }: { children: ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    let frame = 0;
    let animation = 0;
    let pointerX = 0.5;
    let pointerY = 0.38;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * ratio);
      canvas.height = Math.floor(window.innerHeight * ratio);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const move = (event: PointerEvent) => {
      pointerX = event.clientX / Math.max(window.innerWidth, 1);
      pointerY = event.clientY / Math.max(window.innerHeight, 1);
      canvas.style.setProperty("--ninja-mx", `${(pointerX - 0.5) * 18}px`);
      canvas.style.setProperty("--ninja-my", `${(pointerY - 0.5) * 18}px`);
    };

    const draw = () => {
      frame += 0.004;
      const width = window.innerWidth;
      const height = window.innerHeight;
      const centerX = width * (0.72 + (pointerX - 0.5) * 0.035);
      const centerY = height * (0.34 + (pointerY - 0.38) * 0.025);
      context.clearRect(0, 0, width, height);
      context.globalAlpha = 0.2;
      context.strokeStyle = "#ff1a3d";
      context.lineWidth = 1;

      for (let ring = 0; ring < 7; ring += 1) {
        const radius = 100 + ring * 82 + Math.sin(frame * 2 + ring) * 9;
        context.beginPath();
        context.arc(centerX, centerY, radius, 0, Math.PI * 2);
        context.stroke();
      }

      context.globalAlpha = 0.22;
      context.beginPath();
      context.moveTo(centerX - 360, centerY);
      context.lineTo(centerX + 360, centerY);
      context.moveTo(centerX, centerY - 260);
      context.lineTo(centerX, centerY + 260);
      context.stroke();

      context.globalAlpha = 0.14;
      for (let i = 0; i < 42; i += 1) {
        const x = (width * ((i * 37) % 101)) / 100;
        const y = ((height * ((i * 61) % 101)) / 100 + frame * 900) % height;
        const size = 1 + (i % 3);
        context.fillStyle = i % 5 === 0 ? "#ffffff" : "#ff1a3d";
        context.fillRect(x, y, size, size);
      }

      context.globalAlpha = 0.32;
      for (let beam = 0; beam < 3; beam += 1) {
        const x = ((frame * (90 + beam * 35) * 100) % (width + 500)) - 250;
        context.fillStyle = "#ff1a3d";
        context.fillRect(x, 0, 1, height);
      }

      if (!reducedMotion) animation = requestAnimationFrame(draw);
    };

    resize();
    draw();
    window.addEventListener("resize", resize);

    const nodes = document.querySelectorAll<HTMLElement>("[data-ninja-reveal]");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("ninja-revealed");
        });
      },
      { threshold: 0.12 },
    );
    nodes.forEach((node) => observer.observe(node));

    const scroll = () => {
      const max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      document.documentElement.style.setProperty("--ninja-scroll-progress", `${window.scrollY / max}`);
    };

    window.addEventListener("scroll", scroll, { passive: true });
    if (!reducedMotion) window.addEventListener("pointermove", move, { passive: true });
    scroll();

    return () => {
      cancelAnimationFrame(animation);
      window.removeEventListener("resize", resize);
      observer.disconnect();
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("pointermove", move);
    };
  }, []);

  return (
    <div className="ninja-immersive-shell">
      <canvas ref={canvasRef} aria-hidden="true" className="ninja-ambient-canvas" />
      <div className="ninja-noise" aria-hidden="true" />
      <div className="ninja-scanline" aria-hidden="true" />
      <div className="pointer-events-none fixed left-5 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-2 font-mono text-[8px] tracking-[.18em] text-red-300/60 xl:flex" aria-hidden="true">
        <span className="border-l border-red-500/40 pl-2">NPMX / 01</span>
        <span className="border-l border-red-500/25 pl-2">NÚCLEO VISUAL</span>
        <span className="border-l border-red-500/25 pl-2">SINAL SEGURO</span>
        <span className="mt-1 h-16 w-px bg-gradient-to-b from-red-500/70 via-red-500/20 to-transparent" />
      </div>
      <div className="ninja-corner ninja-corner-tl" aria-hidden="true" />
      <div className="ninja-corner ninja-corner-tr" aria-hidden="true" />
      <div className="ninja-corner ninja-corner-bl" aria-hidden="true" />
      <div className="ninja-corner ninja-corner-br" aria-hidden="true" />

      <div className="ninja-system-status" aria-hidden="true">
        <span><Activity size={12} /> SISTEMA ONLINE</span>
        <span><Cpu size={12} /> CORE 01</span>
        <span><Radar size={12} /> RADAR ATIVO</span>
        <span><ShieldCheck size={12} /> SECURE</span>
      </div>

      <div className="ninja-command-crosshair" aria-hidden="true"><Crosshair size={20} /></div>
      <div className="ninja-content-layer">{children}</div>
    </div>
  );
}
