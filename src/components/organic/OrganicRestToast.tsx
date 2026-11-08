import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Pause, Play, X } from "lucide-react";
import { pauseRest, resumeRest, stopRest, useOrganicRest } from "@/lib/organic-rest";

/** Floating notice on every page while a Ninja Orgânica rest is running or paused. */
export function OrganicRestToast() {
  const s = useOrganicRest();
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (!s.endsAt && s.pausedLeftMs == null) return null;
  const left = s.endsAt ? Math.max(0, s.endsAt - now) : (s.pausedLeftMs ?? 0);
  const ready = !!s.endsAt && left === 0;
  const mm = `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, "0")}`;
  return (
    <div role="status" className="fixed bottom-24 left-4 z-50 w-72 rounded-xl border border-red-400/40 bg-black/90 p-3 text-sm text-white shadow-lg backdrop-blur">
      <div className="flex items-start justify-between gap-2">
        <p className="font-bold">{ready ? "Pode publicar de novo" : s.endsAt ? `Descansando ${mm}` : `Pausado (${mm})`}</p>
        <button aria-label="Parar" onClick={stopRest}><X className="h-4 w-4 text-slate-400" /></button>
      </div>
      {s.groupName && <p className="text-xs text-slate-400">Último grupo: {s.groupName}</p>}
      <div className="mt-2 flex gap-2">
        {s.endsAt && !ready && <button onClick={pauseRest} className="rounded border border-white/15 px-2 py-1 text-xs"><Pause className="mr-1 inline h-3 w-3" />Pausar</button>}
        {s.pausedLeftMs != null && <button onClick={resumeRest} className="rounded border border-white/15 px-2 py-1 text-xs"><Play className="mr-1 inline h-3 w-3" />Continuar</button>}
        <Link to="/ninja-organica" search={{ titulo: undefined, link: undefined }} className="rounded bg-red-600 px-2 py-1 text-xs font-bold">{ready ? "Publicar agora" : "Abrir"}</Link>
      </div>
    </div>
  );
}
