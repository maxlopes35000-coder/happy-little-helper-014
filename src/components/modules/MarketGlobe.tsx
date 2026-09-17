import { useMemo, useState } from "react";
import { Globe2, Rotate3D, ZoomIn, ZoomOut } from "lucide-react";
import { MarketOpportunityPanel } from "./MarketOpportunityPanel";
import type { MarketOpportunity } from "../../services/ninja-market-opportunity";
import { PUBLIC_MARKET_SNAPSHOT, rankMarketOpportunities } from "../../services/ninja-market-opportunity";

type Props = { opportunities?: MarketOpportunity[] };

/** Evidence-first globe: no training currency or fake KPI is introduced here. */
export function MarketGlobe({ opportunities = PUBLIC_MARKET_SNAPSHOT }: Props) {
  const [selected, setSelected] = useState<MarketOpportunity | null>(null);
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(1);
  const ranked = useMemo(() => rankMarketOpportunities(opportunities), [opportunities]);

  return (
    <section className="relative overflow-hidden rounded-2xl border border-red-400/20 bg-[radial-gradient(circle_at_50%_45%,rgba(232,16,43,.16),transparent_55%),#0A0505] p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[10px] tracking-[.22em] text-red-300">NINJA MARKET RADAR</p>
          <h2 className="mt-1 text-xl font-semibold text-white">Globo de inteligência global</h2>
          <p className="mt-1 text-xs text-slate-500">Somente sinais com evidência explícita entram no mapa.</p>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-slate-500"><span className="h-2 w-2 rounded-full bg-red-400 shadow-[0_0_12px_rgba(255,26,61,.8)]" />{ranked.length} sinais<Globe2 className="ml-2 text-red-300" /></div>
      </div>

      <div className="relative mx-auto mt-5 aspect-square max-w-[620px] touch-pan-y select-none">
        <div className="absolute inset-[5%] rounded-full border border-red-400/20 bg-[radial-gradient(circle_at_35%_28%,rgba(255,255,255,.12),transparent_7%),radial-gradient(circle_at_52%_48%,rgba(232,16,43,.20),rgba(8,4,4,.97)_68%)] shadow-[0_0_100px_rgba(255,26,61,.18)]" style={{ transform: `scale(${zoom})`, transition: "transform 180ms ease-out" }} onPointerMove={(event) => { if (event.buttons === 1) setRotation((value) => value + event.movementX * 0.45); }}>
          <div className="absolute inset-[4%] overflow-hidden rounded-full" style={{ transform: `rotate(${rotation}deg)`, transition: "transform 80ms linear" }}>
            <div className="absolute inset-[8%] rounded-full border border-white/10" />
            <div className="absolute inset-[18%] rounded-full border border-white/[.07]" />
            <div className="absolute inset-[30%] rounded-full border border-white/[.05]" />
            <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-white/[.06]" />
            <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 rotate-[28deg] bg-white/[.05]" />
            <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 -rotate-[28deg] bg-white/[.05]" />
            <div className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-white/[.06]" />
            <div className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 rotate-[28deg] bg-white/[.05]" />
            <div className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 -rotate-[28deg] bg-white/[.05]" />
            {ranked.map((item, index) => {
              const angle = (index / Math.max(1, ranked.length)) * Math.PI * 2;
              const x = 50 + Math.cos(angle) * 35;
              const y = 50 + Math.sin(angle * 1.7) * 28;
              return <button key={item.id} title={`${item.region} — ${item.heat} — ${item.evidenceStatus}`} aria-label={`Abrir ${item.region}, evidência ${item.evidenceStatus}`} onClick={() => setSelected(item)} className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-red-100/70 bg-red-500 shadow-[0_0_18px_rgba(255,26,61,.75)] transition hover:scale-150" style={{ left: `${x}%`, top: `${y}%` }} />;
            })}
          </div>
          <div className="pointer-events-none absolute inset-[16%] rounded-full bg-[radial-gradient(circle_at_25%_30%,rgba(255,255,255,.07),transparent_18%),linear-gradient(90deg,transparent,rgba(255,26,61,.07),transparent)]" />
        </div>

        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2"><button aria-label="Aumentar zoom" onClick={() => setZoom((v) => Math.min(1.35, v + .1))} className="rounded-lg border border-white/10 bg-black/70 p-2 text-white"><ZoomIn size={16} /></button><button aria-label="Reduzir zoom" onClick={() => setZoom((v) => Math.max(.8, v - .1))} className="rounded-lg border border-white/10 bg-black/70 p-2 text-white"><ZoomOut size={16} /></button><button aria-label="Resetar globo" onClick={() => { setRotation(0); setZoom(1); }} className="rounded-lg border border-white/10 bg-black/70 p-2 text-white"><Rotate3D size={16} /></button></div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-4 text-[10px] text-slate-500"><span>OBSERVED = fonte conectada • ESTIMATED = fonte pública/projeção • DEMO = não operacional</span><span>Sem evidência confiável: não renderizar como oportunidade.</span></div>
      {ranked.length === 0 && <p className="py-8 text-center text-sm text-slate-500">Dados insuficientes — conecte fontes de mercado para exibir calor real.</p>}
      {selected && <MarketOpportunityPanel opportunity={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}
