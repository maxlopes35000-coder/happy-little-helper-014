import { Flame, FileText, GraduationCap, MapPin, Sparkles } from "lucide-react";
import type { MarketOpportunity } from "../../services/ninja-market-opportunity";
import { buildProductAngles } from "../../services/ninja-market-opportunity";

type Props = { opportunity: MarketOpportunity | null; onClose: () => void };

export function MarketOpportunityPanel({ opportunity, onClose }: Props) {
  if (!opportunity) return null;
  const angles = buildProductAngles(opportunity);
  return (
    <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-md border-l border-red-400/20 bg-[#0A0505]/95 p-6 shadow-2xl backdrop-blur-xl">
      <div className="flex items-start justify-between gap-4">
        <div><p className="text-[10px] tracking-[.22em] text-red-300">MARKET RADAR</p><h2 className="mt-2 text-xl font-semibold text-white">{opportunity.region}</h2><p className="mt-1 text-sm text-slate-400"><MapPin size={13} className="mr-1 inline" />{opportunity.countryCode}{opportunity.city ? ` • ${opportunity.city}` : ""}</p></div>
        <button onClick={onClose} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">Fechar</button>
      </div>
      <div className="mt-6 rounded-xl border border-red-400/20 bg-red-500/[.06] p-4"><div className="flex items-center gap-2"><Flame size={17} className="text-red-300" /><span className="text-sm text-white">Calor: {opportunity.heat}</span></div><p className="mt-2 text-xs leading-5 text-slate-400">Sinal: {opportunity.demandSignal}</p>{opportunity.seasonalSignal && <p className="mt-2 text-xs leading-5 text-slate-400">Sazonalidade: {opportunity.seasonalSignal}</p>}<p className="mt-3 text-[10px] uppercase tracking-[.14em] text-slate-500">Evidência: {opportunity.evidenceStatus}</p></div>
      <div className="mt-6"><p className="text-xs uppercase tracking-[.16em] text-slate-500">Ângulos de infoproduto</p><div className="mt-3 space-y-2">{angles.map(({ angle, format }) => <div key={`${angle}-${format}`} className="flex items-center gap-3 rounded-lg border border-white/8 bg-white/[.025] p-3"><Sparkles size={15} className="text-red-300" /><div><p className="text-sm text-slate-200">{angle}</p><p className="text-xs text-slate-500">{format}</p></div></div>)}</div></div>
      <div className="mt-6 grid grid-cols-2 gap-2"><div className="rounded-lg border border-white/8 p-3"><FileText size={15} className="text-slate-400" /><p className="mt-2 text-xs text-slate-300">PDF / E-book</p></div><div className="rounded-lg border border-white/8 p-3"><GraduationCap size={15} className="text-slate-400" /><p className="mt-2 text-xs text-slate-300">Curso</p></div></div>
    </aside>
  );
}
