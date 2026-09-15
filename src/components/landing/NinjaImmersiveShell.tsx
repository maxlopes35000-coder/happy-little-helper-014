import { useEffect, useRef } from "react";
import { Activity, Cpu, Crosshair, Radar, ShieldCheck } from "lucide-react";

export function NinjaImmersiveShell({ children }: { children: React.ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    let frame = 0;
    let animation = 0;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * ratio);
      canvas.height = Math.floor(window.innerHeight * ratio);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const draw = () => {
      frame += 0.004;
      const width = window.innerWidth;
      const height = window.innerHeight;
      context.clearRect(0, 0, width, height);
      context.globalAlpha = 0.18;
      context.strokeStyle = "#ff1a3d";
      context.lineWidth = 1;

      for (let ring = 0; ring < 5; ring += 1) {
        const radius = 110 + ring * 95 + Math.sin(frame * 2 + ring) * 8;
        context.beginPath();
        context.arc(width * 0.74, height * 0.34, radius, 0, Math.PI * 2);
        context.stroke();
      }

      context.globalAlpha = 0.12;
      for (let i = 0; i < 28; i += 1) {
        const x = (width * ((i * 37) % 101)) / 100;
        const y = ((height * ((i * 61) % 101)) / 100 + frame * 900) % height;
        const size = 1 + (i % 3);
        context.fillStyle = i % 5 === 0 ? "#ffffff" : "#ff1a3d";
        context.fillRect(x, y, size, size);
      }

      animation = requestAnimationFrame(draw);
    };

    resize();
    draw();
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(animation);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div className="ninja-immersive-shell">
      <canvas ref={canvasRef} aria-hidden="true" className="ninja-ambient-canvas" />
      <div className="ninja-noise" aria-hidden="true" />
      <div className="ninja-scanline" aria-hidden="true" />
      <div className="ninja-corner ninja-corner-tl" aria-hidden="true" />
      <div className="ninja-corner ninja-corner-tr" aria-hidden="true" />
      <div className="ninja-corner ninja-corner-bl" aria-hidden="true" />
      <div className="ninja-corner ninja-corner-br" aria-hidden="true" />

      <div className="ninja-system-status" aria-hidden="true">
        <span><Activity size={12} /> SYSTEM ONLINE</span>
        <span><Cpu size={12} /> CORE 01</span>
        <span><Radar size={12} /> RADAR ACTIVE</span>
        <span><ShieldCheck size={12} /> SECURE</span>
      </div>

      <div className="ninja-command-crosshair" aria-hidden="true"><Crosshair size={20} /></div>
      <div className="ninja-content-layer">{children}</div>
    </div>
  );
}
