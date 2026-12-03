import { ChevronLeft, ChevronRight } from "lucide-react";
import { buildMonthGrid, monthParam, trackingSummary } from "@/services/distribution-channels";
import { channelInfo } from "@/services/distribution-queue";
import type { PostRow } from "@/lib/distribution-data";

const WEEK = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export function DistributionCalendar({ posts, year, month, todayKey, tzOffset, onMonth }: { posts: PostRow[]; year: number; month: number; todayKey: string; tzOffset: number; onMonth: (param: string) => void }) {
  const weeks = buildMonthGrid(posts, year, month, tzOffset);
  const byId = new Map(posts.map((p) => [p.id, p]));
  const undated = posts.filter((p) => !p.scheduled_for && p.status !== "published" && p.status !== "canceled").length;
  return (
    <section aria-label="Calendário de publicação" className="rounded-2xl border border-white/8 bg-black/25 p-3 sm:p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <button type="button" aria-label="Mês anterior" onClick={() => onMonth(monthParam(year, month - 1))} className="rounded-md border border-white/10 p-1.5 text-slate-300 hover:border-white/25"><ChevronLeft size={14} /></button>
        <h2 className="text-sm font-semibold text-white"><span className="capitalize">{MONTHS[month]}</span> de {year}</h2>
        <button type="button" aria-label="Próximo mês" onClick={() => onMonth(monthParam(year, month + 1))} className="rounded-md border border-white/10 p-1.5 text-slate-300 hover:border-white/25"><ChevronRight size={14} /></button>
      </div>
      <div className="overflow-x-auto">
        <div className="grid min-w-[560px] grid-cols-7 gap-1 text-[10px]">
          {WEEK.map((d) => <div key={d} className="px-1 pb-1 text-center uppercase tracking-wider text-slate-500">{d}</div>)}
          {weeks.flat().map((d) => (
            <div key={d.key} data-testid={`dia-${d.key}`} className={`min-h-[72px] rounded-md border p-1 ${d.inMonth ? "border-white/8 bg-black/30" : "border-transparent opacity-40"} ${d.key === todayKey ? "border-red-400/50" : ""}`}>
              <div className={`mb-0.5 text-right ${d.key === todayKey ? "font-bold text-white" : "text-slate-500"}`}>{d.day}</div>
              <ul className="space-y-0.5">
                {d.items.slice(0, 3).map((id) => { const p = byId.get(id); if (!p) return null; return (
                  <li key={id} title={p.body.slice(0, 120)} className={`truncate rounded px-1 py-0.5 ${p.status === "published" ? "bg-emerald-500/15 text-emerald-200" : "bg-white/5 text-slate-200"}`}>{channelInfo(p.channel).label}</li>
                ); })}
                {d.items.length > 3 ? <li className="px-1 text-slate-500">+{d.items.length - 3}</li> : null}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-2 text-[11px] text-slate-500">Publicados aparecem no dia em que você marcou; os demais, no dia agendado. {undated ? `${undated} rascunho(s) sem data não aparecem aqui.` : ""}</p>
    </section>
  );
}

export function TrackingPanel({ posts }: { posts: PostRow[] }) {
  const t = trackingSummary(posts);
  return (
    <section aria-label="Rastreio dos posts publicados" className="rounded-2xl border border-white/8 bg-black/25 p-3 sm:p-4">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">Rastreio</h2>
        <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-slate-400">OBSERVADO · marcado por você na fila</span>
      </div>
      {t.published === 0 ? <p className="text-sm text-slate-400">Nenhum post marcado como publicado ainda.</p> : (
        <>
          <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            <div><dt className="text-[11px] text-slate-500">Publicados</dt><dd className="font-semibold text-white">{t.published}</dd></div>
            <div><dt className="text-[11px] text-slate-500">Com link rastreado</dt><dd className="font-semibold text-emerald-300">{t.publishedTracked}</dd></div>
            <div><dt className="text-[11px] text-slate-500">Sem link rastreado</dt><dd className="font-semibold text-orange-300">{t.publishedUntracked}</dd></div>
            <div><dt className="text-[11px] text-slate-500">Com endereço do post</dt><dd className="font-semibold text-white">{t.publishedWithAddress}</dd></div>
          </dl>
          <ul className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
            {t.channels.map((c) => <li key={c.channel} className="rounded-full border border-white/10 px-2 py-0.5 text-slate-300">{channelInfo(c.channel).label}: {c.published} ({c.tracked} rastreado{c.tracked === 1 ? "" : "s"})</li>)}
          </ul>
          {t.publishedUntracked ? <p className="mt-2 text-[11px] text-orange-300">Posts sem link rastreado não podem ser ligados a vendas — o app não estima de onde vieram.</p> : null}
        </>
      )}
    </section>
  );
}
