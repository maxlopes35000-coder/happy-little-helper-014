import { useEffect, useMemo, useState } from "react";
import { Globe2, Rotate3D, ZoomIn, ZoomOut } from "lucide-react";
import { MarketOpportunityPanel } from "./MarketOpportunityPanel";
import { NinjaWebGLGlobe } from "./NinjaWebGLGlobe";
import type { MarketOpportunity } from "../../services/ninja-market-opportunity";
import { PUBLIC_MARKET_SNAPSHOT, rankMarketOpportunities } from "../../services/ninja-market-opportunity";

type Props = { opportunities?: MarketOpportunity[] };

export function MarketGlobe({ opportunities = PUBLIC_MARKET_SNAPSHOT }: Props) {
  const [selected, setSelected] = useState<MarketOpportunity | null>(null);
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [webglAvailable, setWebglAvailable] = useState(false);
  const ranked = useMemo(() => rankMarketOpportunities(opportunities), [opportunities]);
  const evidenceSummary = useMemo(() => opportunities.reduce((summary, item) => {
    summary[item.evidenceStatus] += 1;
    return summary;
  }, { observed: 0, estimated: 0, demo: 0 }), [opportunities]);

  useEffect(() => {
    try { setWebglAvailable(Boolean(document.createElement("canvas").getContext("webgl"))); }
    catch { setWebglAvailable(false); }
  }, []);

  return (
    <section className="relative overflow-hidden rounded-2xl border border-red-400/20 bg-[radial-gradient(circle_at_50%_45%,rgba(0,240,255,.10),transparent_55%),#05070B] p-5" aria-label="NINJA Market Radar">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[10px] tracking-[.22em] text-cyan-300">NINJA MARKET RADAR</p>
          <h2 className="mt-1 text-xl font-semibold text-white">Global Intelligence Globe</h2>
          <p className="mt-1 text-xs text-slate-500">{webglAvailable ? "WebGL 3D renderer ativo • arraste, zoom e selecione sinais" : "WebGL indisponível • fallback 2D seguro ativo"}</p>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-slate-500"><span className="h-2 w-2 animate-pulse rounded-full bg-[#39FF14] shadow-[0_0_12px_#39FF14]" />{ranked.length} sinais<Globe2 className="ml-2 text-cyan-300" /></div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 text-[10px]" aria-label="Resumo de evidências">
        <span className="rounded-full border border-emerald-400/20 bg-emerald-400/5 px-2 py-1 text-emerald-300">OBSERVED {evidenceSummary.observed}</span>
        <span className="rounded-full border border-amber-400/20 bg-amber-400/5 px-2 py-1 text-amber-300">ESTIMATED {evidenceSummary.estimated}</span>
        <span className="rounded-full border border-white/10 bg-white/5 px-2 py-1 text-slate-400">DEMO {evidenceSummary.demo}</span>
      </div>

      <div className="relative mx-auto mt-5 aspect-square max-w-[620px] overflow-hidden rounded-full border border-cyan-300/10 bg-[#03050A] shadow-[0_0_110px_rgba(0,240,255,.12)]">
        {webglAvailable ? (
          <NinjaWebGLGlobe opportunities={ranked} onSelect={setSelected} />
        ) : (
          <FallbackGlobe opportunities={ranked} rotation={rotation} zoom={zoom} onSelect={setSelected} />
        )}
        {!webglAvailable ? (
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
            <button type="button" aria-label="Aumentar zoom" onClick={() => setZoom(v => Math.min(1.35, v + .1))} className="rounded-lg border border-white/10 bg-black/80 p-2 text-white"><ZoomIn size={16}/></button>
            <button type="button" aria-label="Reduzir zoom" onClick={() => setZoom(v => Math.max(.8, v - .1))} className="rounded-lg border border-white/10 bg-black/80 p-2 text-white"><ZoomOut size={16}/></button>
            <button type="button" aria-label="Resetar globo" onClick={() => { setRotation(0); setZoom(1); }} className="rounded-lg border border-white/10 bg-black/80 p-2 text-white"><Rotate3D size={16}/></button>
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-4 text-[10px] text-slate-500">
        <span>OBSERVED = fonte conectada • ESTIMATED = fonte pública/projeção • DEMO = não operacional</span>
        <span>{webglAvailable ? "Renderer WebGL ativo" : "Sem WebGL: fallback 2D"}</span>
      </div>
      {ranked.length === 0 && <p className="py-8 text-center text-sm text-slate-500" role="status">Dados insuficientes — conecte fontes de mercado para exibir calor real.</p>}
      {selected && <MarketOpportunityPanel opportunity={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}

function FallbackGlobe({ opportunities, rotation, zoom, onSelect }: { opportunities: MarketOpportunity[]; rotation: number; zoom: number; onSelect: (item: MarketOpportunity) => void }) {
  return <div className="absolute inset-[7%] rounded-full border border-cyan-300/20 bg-[radial-gradient(circle_at_35%_25%,rgba(255,255,255,.12),transparent_8%),radial-gradient(circle_at_50%_50%,rgba(0,240,255,.14),rgba(3,5,10,.98)_68%)] shadow-[0_0_80px_rgba(0,240,255,.16)]" style={{ transform: `scale(${zoom})` }}>
    <div className="absolute inset-[5%] rounded-full border border-white/10" style={{ transform: `rotate(${rotation}deg)` }}>
      {[18,30,42].map(size => <div key={size} className="absolute inset-0 rounded-full border border-white/[.05]" style={{ transform: `scale(${size/50})` }}/>)}
      {opportunities.map((item, index) => { const a=(index/Math.max(1,opportunities.length))*Math.PI*2; return <button key={item.id} type="button" title={item.region} onClick={() => onSelect(item)} className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-100 bg-[#39FF14] shadow-[0_0_18px_rgba(57,255,20,.75)]" style={{left:`${50+Math.cos(a)*35}%`,top:`${50+Math.sin(a*1.7)*28}%`}}/>; })}
    </div>
  </div>;
}
