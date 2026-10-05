import { ExternalLink, Flame, FileText, GraduationCap, MapPin, Sparkles } from "lucide-react";
import { formatDateLocalized, formatDateTimeLocalized } from "@/i18n/runtime";
import type { MarketOpportunity } from "../../services/ninja-market-opportunity";
import { buildProductAngles } from "../../services/ninja-market-opportunity";

type Props = { opportunity: MarketOpportunity | null; onClose: () => void };

function formatEvidenceDate(value?: string) {
  if (!value) return "Não informado";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return formatDateTimeLocalized(date);
}

export function MarketOpportunityPanel({ opportunity, onClose }: Props) {
  if (!opportunity) return null;
  const angles = buildProductAngles(opportunity);
  const evidenceLabel = opportunity.evidenceStatus === "observed" ? "OBSERVED" : opportunity.evidenceStatus === "estimated" ? "ESTIMATED" : "DEMO";

  return (
    <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l border-red-400/20 bg-[#0A0505]/95 p-6 shadow-2xl backdrop-blur-xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] tracking-[.22em] text-red-300">MARKET RADAR</p>
          <h2 className="mt-2 text-xl font-semibold text-white">{opportunity.region}</h2>
          <p className="mt-1 text-sm text-slate-400"><MapPin size={13} className="mr-1 inline" />{opportunity.countryCode}{opportunity.city ? ` • ${opportunity.city}` : ""}</p>
        </div>
        <button onClick={onClose} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">Fechar</button>
      </div>

      <div className="mt-6 rounded-xl border border-red-400/20 bg-red-500/[.06] p-4">
        <div className="flex items-center gap-2"><Flame size={17} className="text-red-300" /><span className="text-sm text-white">Calor: {opportunity.heat}</span></div>
        <p className="mt-2 text-xs leading-5 text-slate-400">Sinal: {opportunity.demandSignal}</p>
        {opportunity.seasonalSignal && <p className="mt-2 text-xs leading-5 text-slate-400">Sazonalidade: {opportunity.seasonalSignal}</p>}
        <div className="mt-4 grid grid-cols-2 gap-2 text-[10px]">
          <div className="rounded-lg border border-white/8 bg-black/20 p-3"><p className="uppercase tracking-[.14em] text-slate-500">Evidência</p><p className="mt-1 font-semibold text-slate-200">{evidenceLabel}</p></div>
          <div className="rounded-lg border border-white/8 bg-black/20 p-3"><p className="uppercase tracking-[.14em] text-slate-500">Confiança</p><p className="mt-1 font-semibold text-slate-200">{typeof opportunity.confidence === "number" ? `${opportunity.confidence}%` : "Não informado"}</p></div>
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-white/8 bg-white/[.02] p-4 text-xs">
        <p className="uppercase tracking-[.16em] text-slate-500">Proveniência e atualização</p>
        <dl className="mt-3 space-y-2 text-slate-400">
          <div className="flex justify-between gap-4"><dt>Fonte</dt><dd className="text-right text-slate-200">{opportunity.source ?? "Não conectada"}</dd></div>
          <div className="flex justify-between gap-4"><dt>Última atualização</dt><dd className="text-right text-slate-200">{formatEvidenceDate(opportunity.updatedAt)}</dd></div>
        </dl>
        {opportunity.sourceUrl && <a href={opportunity.sourceUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-red-300 hover:text-red-200">Abrir fonte <ExternalLink size={12} /></a>}
      </div>

      <div className="mt-6"><p className="text-xs uppercase tracking-[.16em] text-slate-500">Ângulos de infoproduto</p><div className="mt-3 space-y-2">{angles.map(({ angle, format }) => <div key={`${angle}-${format}`} className="flex items-center gap-3 rounded-lg border border-white/8 bg-white/[.025] p-3"><Sparkles size={15} className="text-red-300" /><div><p className="text-sm text-slate-200">{angle}</p><p className="text-xs text-slate-500">{format}</p></div></div>)}</div></div>
      <div className="mt-6 grid grid-cols-2 gap-2"><div className="rounded-lg border border-white/8 p-3"><FileText size={15} className="text-slate-400" /><p className="mt-2 text-xs text-slate-300">PDF / E-book</p></div><div className="rounded-lg border border-white/8 p-3"><GraduationCap size={15} className="text-slate-400" /><p className="mt-2 text-xs text-slate-300">Curso</p></div></div>
    </aside>
  );
}
