import { useMemo, useState } from "react";
import { Globe2, Rotate3D, ZoomIn, ZoomOut } from "lucide-react";
import { MarketOpportunityPanel } from "./MarketOpportunityPanel";
import type { MarketOpportunity } from "../../services/ninja-market-opportunity";
import { rankMarketOpportunities } from "../../services/ninja-market-opportunity";

type Props = { opportunities?: MarketOpportunity[] };

export function MarketGlobe({ opportunities = [] }: Props) {
  const [selected, setSelected] = useState<MarketOpportunity | null>(null);
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(1);
  const ranked = useMemo(() => rankMarketOpportunities(opportunities), [opportunities]);
  return <section className="relative overflow-hidden rounded-2xl border border-red-400/20 bg-[radial-gradient(circle_at_50%_45%,rgba(232,16,43,.16),transparent_55%),#0A0505] p-5">
    <div className="flex items-center justify-between"><div><p className="text-[10px] tracking-[.22em] text-red-300">NINJA MARKET RADAR</p><h2 className="mt-1 text-xl font-semibold text-white">Globo de oportunidades</h2><p className="mt-1 text-xs text-slate-500">Arraste para girar, use o zoom e selecione um sinal.</p></div><Globe2 className="text-red-300" /></div>
    <div className="relative mx-auto mt-5 aspect-square max-w-[620px] touch-pan-y select-none">
      <div className="absolute inset-[7%] rounded-full border border-red-400/20 bg-[radial-gradient(circle_at_35%_30%,rgba(255,255,255,.12),transparent_8%),radial-gradient(circle_at_50%_50%,rgba(232,16,43,.20),rgba(8,4,4,.96)_68%)] shadow-[0_0_80px_rgba(255,26,61,.18)]" style={{ transform: `scale(${zoom}) rotate(${rotation}deg)`, transition: "transform 180ms ease-out" }} onPointerMove={(event) => { if (event.buttons === 1) setRotation((value) => value + event.movementX * 0.45); }}>
        <div className="absolute inset-[4%] rounded-full border border-white/5" />
        {ranked.map((item, index) => { const angle = (index / Math.max(1, ranked.length)) * Math.PI * 2; const x = 50 + Math.cos(angle) * 34; const y = 50 + Math.sin(angle) * 34; return <button key={item.id} title={`${item.region} — ${item.heat}`} onClick={() => setSelected(item)} className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-red-200/60 bg-red-500 shadow-[0_0_18px_rgba(255,26,61,.7)]" style={{ left: `${x}%`, top: `${y}%` }} />; })}
      </div>
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2"><button aria-label="Aumentar zoom" onClick={() => setZoom((v) => Math.min(1.35, v + .1))} className="rounded-lg border border-white/10 bg-black/70 p-2 text-white"><ZoomIn size={16} /></button><button aria-label="Reduzir zoom" onClick={() => setZoom((v) => Math.max(.8, v - .1))} className="rounded-lg border border-white/10 bg-black/70 p-2 text-white"><ZoomOut size={16} /></button><button aria-label="Resetar globo" onClick={() => { setRotation(0); setZoom(1); }} className="rounded-lg border border-white/10 bg-black/70 p-2 text-white"><Rotate3D size={16} /></button></div>
    </div>
    {ranked.length === 0 && <p className="py-8 text-center text-sm text-slate-500">Dados insuficientes — conecte fontes de mercado para exibir calor real.</p>}
    {selected && <MarketOpportunityPanel opportunity={selected} onClose={() => setSelected(null)} />}
  </section>;
}
