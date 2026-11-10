/** Small live overlay on the globe: real UTC clock (the globe's sun follows it), point count and live link state. */
import { useEffect, useState } from "react";

export function LiveHud({ points, pulses, live }: { points: number; pulses: number; live: boolean }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const id = window.setInterval(() => setNow(new Date()), 1000); return () => window.clearInterval(id); }, []);
  const hhmm = now ? now.toISOString().slice(11, 19) : "--:--:--";
  return (
    <div className="pointer-events-none absolute left-2 top-2 z-10 space-y-1 font-mono text-[10px] tracking-[.14em] text-radar-silver" aria-live="off">
      <div className="radar-cut-sm border border-radar-line bg-radar-bg/80 px-2 py-1 backdrop-blur-sm">
        <span className={`mr-1.5 inline-block h-1.5 w-1.5 rounded-full ${live ? "animate-pulse bg-radar-positive" : "bg-radar-muted"}`} />
        {live ? "AO VIVO" : "SEM CONEXÃO AO VIVO"} · UTC {hhmm}
      </div>
      <div className="radar-cut-sm border border-radar-line bg-radar-bg/80 px-2 py-1 text-radar-muted backdrop-blur-sm">
        {points} ponto(s) · {pulses} novo(s) · sol e noite em hora real
      </div>
    </div>
  );
}
