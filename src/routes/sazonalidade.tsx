import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Archive, CalendarDays, ChevronLeft, ChevronRight, Loader2, Sparkles, ThumbsDown, ThumbsUp, Check, X, RotateCcw } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { ProjectSwitcher } from "../components/layout/TopBar";
import { PageHeader } from "../components/ui/PageHeader";
import { PublicSignalOpportunities } from "../components/offers/PublicSignalOpportunities";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentProject } from "../lib/ninja-data";
import { generateSeasonalIdeas } from "../lib/seasonality.functions";
import { buildOfferPlan } from "../lib/offer-plans.functions";
import { useNavigate } from "@tanstack/react-router";
import { datesForYear, daysUntil, launchWindow, todayUtc, upcoming, upcomingCandidates, HEALTH_WARNING, type ManualRow, type Override, type SeasonalDate } from "../services/seasonal-calendar";
import { AUDIENCES, DISCARD_REASONS, DOWN_REASONS, FUNNEL, UP_REASONS, likeChance, tasteProfile, type AudienceType } from "../services/offer-ideas";

const TITLE = "Sazonalidade — NINJA PROMAX";
const DESCRIPTION = "Calendário de datas que puxam venda no Brasil, ideias de oferta low ticket por data e notas que ensinam seu gosto.";
export const Route = createFileRoute("/sazonalidade")({
  head: () => ({ meta: [{ title: TITLE }, { name: "description", content: DESCRIPTION }, { property: "og:title", content: TITLE }, { property: "og:description", content: DESCRIPTION }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: SeasonalityPage,
});

const MONTHS = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
const WD = ["dom","seg","ter","qua","qui","sex","sáb"];
const WIN = { produzir: "Hora de produzir", anunciar: "Hora de anunciar", passou: "Passou", cedo: "Ainda cedo" } as const;
const AUD_LABEL: Record<AudienceType, string> = { cliente_final: "Consumidor final", profissional: "Vende para profissional", misto: "Misto" };
const money = (c: number) => `R$ ${(c / 100).toFixed(2).replace(".", ",")}`;
type Idea = { id: string; title: string; audience: string; audience_type: string; promise: string; delivery_format: string; price_min_cents: number; price_max_cents: number; why_now: string; saturation: string; tags: string[]; seal: string; status: string; quality: number | null; quality_reasons: string[]; date_key: string; date_label: string; discard_reason: string | null; created_at: string };

function SeasonalityPage() {
  const project = useCurrentProject();
  const pid = project.data?.projectId;
  const qc = useQueryClient();
  const today = todayUtc();
  const [ym, setYm] = useState({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) });
  const [filter, setFilter] = useState<{ cat: string; str: string }>({ cat: "", str: "" });
  const [tab, setTab] = useState("nova");
  const [genOpen, setGenOpen] = useState<string[] | null>(null);
  const [genFocus, setGenFocus] = useState("");

  const q = useQuery({
    queryKey: ["a19", pid], enabled: !!pid,
    queryFn: async () => {
      // Each optional table is isolated: one missing/denied table must not hide the
      // deterministic calendar that is computed locally from BASE_DATES.
      const safeRead = async <T,>(request: PromiseLike<{ data: T | null; error: unknown | null }>) => {
        try {
          const result = await request;
          return { data: result.error ? null : result.data, failed: Boolean(result.error) };
        } catch {
          return { data: null, failed: true };
        }
      };
      const [ov, man, ideas, ts] = await Promise.all([
        safeRead(supabase.from("seasonal_date_overrides").select("date_key, active, production_days, ad_days").eq("project_id", pid!)),
        safeRead(supabase.from("seasonal_dates").select("*").eq("project_id", pid!)),
        safeRead(supabase.from("offer_ideas").select("*").eq("project_id", pid!).order("created_at", { ascending: false }).limit(1000)),
        safeRead<{ paused: boolean; reset_at: string | null; forgotten: string[] }>(supabase.from("taste_settings").select("paused, reset_at, forgotten").eq("project_id", pid!).maybeSingle() as unknown as PromiseLike<{ data: { paused: boolean; reset_at: string | null; forgotten: string[] } | null; error: unknown | null }>),
      ]);
      const warnings = [
        ov.failed ? "Preferências de datas não foram carregadas." : null,
        man.failed ? "Datas personalizadas não foram carregadas." : null,
        ideas.failed ? "Ideias salvas não foram carregadas." : null,
        ts.failed ? "Perfil de gosto não foi carregado." : null,
      ].filter((item): item is string => Boolean(item));
      return {
        ov: (ov.data ?? []) as Override[],
        man: (man.data ?? []) as unknown as ManualRow[],
        ideas: (ideas.data ?? []) as Idea[],
        ts: ts.data,
        warnings,
      };
    },
  });
  const ov = useMemo(() => q.data?.ov ?? [], [q.data]), man = useMemo(() => q.data?.man ?? [], [q.data]);
  const yearDates = useMemo(() => datesForYear(ym.y, ov, man), [ym.y, ov, man]);
  const nextDates = useMemo(() => upcomingCandidates(today, 90, ov, man), [today, ov, man]);
  const monthDates = yearDates.filter((d) => Number(d.date.slice(5, 7)) === ym.m && d.active && (!filter.cat || d.category === filter.cat) && (!filter.str || d.strength === filter.str));
  const cats = [...new Set(yearDates.map((d) => d.category))];
  const ideas = useMemo(() => q.data?.ideas ?? [], [q.data]);
  const ts = q.data?.ts;
  const profile = useMemo(() => ts?.paused ? [] : tasteProfile(ideas.filter((i) => !ts?.reset_at || i.created_at > ts.reset_at), ts?.forgotten ?? []), [ideas, ts]);
  const refresh = () => qc.invalidateQueries({ queryKey: ["a19", pid] });

  const setOverride = async (d: SeasonalDate, patch: Partial<Override>) => {
    if (!pid) return;
    const base = { project_id: pid, workspace_id: "00000000-0000-0000-0000-000000000000", date_key: d.key, active: d.active, production_days: d.productionDays, ad_days: d.adDays, ...patch };
    const { error } = d.origin === "base" ? await supabase.from("seasonal_date_overrides").upsert(base) : await supabase.from("seasonal_dates").update({ active: base.active, production_days: base.production_days, ad_days: base.ad_days, ...(patch as { confirmed?: boolean }) }).eq("id", d.id!);
    if (error) toast.error("Não foi possível salvar. Seu papel pode só permitir ver."); else refresh();
  };

  if (!project.isLoading && !pid) return (
    <AppShell>
      <PageHeader eyebrow="A19 · SAZONALIDADE" title="Sazonalidade" description="Seu espaço de oportunidades começa com um projeto ativo." />
      <section className="mt-6 max-w-2xl rounded-2xl border border-red-400/25 bg-red-500/[.04] p-5 sm:p-6">
        <p className="font-mono text-[10px] tracking-[.2em] text-red-300">CONFIGURAÇÃO INICIAL · 1 ETAPA</p>
        <h2 className="mt-2 text-lg font-semibold text-white">Vamos abrir seu primeiro projeto</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">As ofertas, ideias salvas e análises ficam organizadas dentro de um projeto. Crie um agora para liberar esta tela; isso não conecta contas de anúncios nem gera custos de mídia.</p>
        <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-3">
          <ProjectSwitcher compact />
        </div>
        <p className="mt-3 text-xs text-slate-500">Sugestão de nome: NINJA PROMAX — Operação principal. Você poderá criar outros projetos depois.</p>
      </section>
    </AppShell>
  );
  return (
    <AppShell>
      <PageHeader eyebrow="A19 · SAZONALIDADE" title="Calendário de datas fortes" description="Datas calculadas pelo código (não pela IA). Prazos de produção e anúncio são ESTIMADO — regra prática editável por data." />
      {q.isLoading && <p className="flex items-center gap-2 text-sm text-slate-400"><Loader2 className="h-4 w-4 animate-spin" /> Carregando…</p>}
      {q.error && <p className="rounded-xl border border-red-400/30 p-4 text-sm text-red-200">Não foi possível ler os dados. <button className="underline" onClick={() => q.refetch()}>Tentar de novo</button></p>}
      {q.data && <>
        {q.data.warnings.length ? <p role="status" className="mb-4 rounded-xl border border-amber-400/30 bg-amber-400/5 p-3 text-xs text-amber-200">O calendário usa as datas oficiais calculadas localmente. Alguns dados opcionais não carregaram: {q.data.warnings.join(" ")}</p> : null}
        <Funnel ideas={ideas} onPick={setTab} />
        <PublicSignalOpportunities onUseSignal={(term, category, sources) => {
          setGenFocus(`Investigue uma oferta digital low ticket relacionada ao sinal público “${term}” (${category}). Fontes que registraram o sinal: ${sources.join(", ") || "fonte pública"}. Trate isso apenas como pista de interesse; não afirme vendas, faturamento, volume mensal ou baixa concorrência sem evidência independente.`);
          setGenOpen([]);
        }} />
        <Ideas ideas={ideas} tab={tab} setTab={setTab} profile={profile} pid={pid!} onChange={refresh} />
        <section className="mt-6 rounded-2xl border border-white/10 bg-white/[.02] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-white">Próximas oportunidades · 90 dias</h2>
            <span className="text-[10px] text-slate-500">DATAS CALCULADAS · PRAZOS ESTIMADOS</span>
          </div>
          {!nextDates.length ? <p className="mt-3 text-sm text-slate-400">Nenhuma data confirmada ou sugerida neste horizonte.</p> : (
            <ul className="mt-3 grid gap-2 lg:grid-cols-2">
              {nextDates.map((date) => <DateRow key={date.key} d={date} today={today} onGen={() => { setGenFocus(""); setGenOpen([date.key]); }} onSave={(patch) => setOverride(date, patch)} />)}
            </ul>
          )}
        </section>
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,380px)_1fr]">
          <Calendar ym={ym} setYm={setYm} dates={yearDates.filter((d) => d.active)} today={today} />
          <section className="rounded-2xl border border-white/10 bg-white/[.02] p-4">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <h2 className="mr-auto text-sm font-semibold text-white">{MONTHS[ym.m - 1]} {ym.y}</h2>
              <select aria-label="Categoria" className="h-11 rounded-lg border border-white/10 bg-black px-2 text-sm" value={filter.cat} onChange={(e) => setFilter({ ...filter, cat: e.target.value })}><option value="">Todas categorias</option>{cats.map((c) => <option key={c}>{c}</option>)}</select>
              <select aria-label="Força" className="h-11 rounded-lg border border-white/10 bg-black px-2 text-sm" value={filter.str} onChange={(e) => setFilter({ ...filter, str: e.target.value })}><option value="">Forte e nicho</option><option value="forte">Forte</option><option value="nicho">Nicho</option></select>
              <button className="h-11 rounded-lg bg-white px-3 text-sm font-semibold text-black" onClick={() => { setGenFocus(""); setGenOpen([]); }}><Sparkles className="mr-1 inline h-4 w-4" />Gerar ideias</button>
            </div>
            {!monthDates.length && <p className="py-6 text-center text-sm text-slate-500">Nenhuma data neste mês com esses filtros.</p>}
            <ul className="space-y-2">{monthDates.map((d) => <DateRow key={d.key} d={d} today={today} onGen={() => { setGenFocus(""); setGenOpen([d.key]); }} onSave={(p) => setOverride(d, p)} />)}</ul>
            <ManualDate pid={pid!} onDone={refresh} />
          </section>
        </div>
        
        <Taste profile={profile} ts={ts} pid={pid!} onChange={refresh} />
        {genOpen && <GenerateDialog pid={pid!} preset={genOpen} initialFocus={genFocus} options={upcoming(today, 90, ov, man)} onClose={() => { setGenOpen(null); setGenFocus(""); }} onDone={() => { refresh(); setTab("nova"); }} />}
      </>}
    </AppShell>
  );
}

function Funnel({ ideas, onPick }: { ideas: Idea[]; onPick: (s: string) => void }) {
  const max = Math.max(1, ...FUNNEL.map((f) => ideas.filter((i) => i.status === f.id).length));
  return <section className="rounded-2xl border border-white/10 bg-white/[.02] p-4"><h2 className="text-sm font-semibold text-white">Funil operacional — onde cada ideia está hoje <span className="text-[10px] text-slate-500">(contagem real do banco)</span></h2>
    <div className="mt-3 grid gap-2 sm:grid-cols-5">{FUNNEL.map((f) => { const n = ideas.filter((i) => i.status === f.id).length; return <button key={f.id} onClick={() => onPick(f.id)} className="min-h-11 rounded-lg border border-white/10 p-2 text-left hover:bg-white/5"><div className="text-xs text-slate-400">{f.label}</div><div className="text-xl font-semibold text-white">{n}</div><div className="mt-1 h-1 rounded bg-white/10"><div className="h-1 rounded bg-slate-200" style={{ width: `${(n / max) * 100}%` }} /></div></button>; })}</div></section>;
}

function Calendar({ ym, setYm, dates, today }: { ym: { y: number; m: number }; setYm: (v: { y: number; m: number }) => void; dates: SeasonalDate[]; today: string }) {
  const first = new Date(Date.UTC(ym.y, ym.m - 1, 1)).getUTCDay(), len = new Date(Date.UTC(ym.y, ym.m, 0)).getUTCDate();
  const byDay = new Map<number, SeasonalDate[]>(); dates.filter((d) => Number(d.date.slice(5, 7)) === ym.m).forEach((d) => { const k = Number(d.date.slice(8)); byDay.set(k, [...(byDay.get(k) ?? []), d]); });
  const move = (n: number) => { const m = ym.m + n; setYm(m < 1 ? { y: ym.y - 1, m: 12 } : m > 12 ? { y: ym.y + 1, m: 1 } : { y: ym.y, m }); };
  return <section className="rounded-2xl border border-white/10 bg-white/[.02] p-4">
    <div className="flex items-center justify-between"><button aria-label="Mês anterior" className="h-11 w-11" onClick={() => move(-1)}><ChevronLeft className="mx-auto" /></button><span className="font-semibold text-white"><CalendarDays className="mr-1 inline h-4 w-4" />{MONTHS[ym.m - 1]} {ym.y}</span><button aria-label="Próximo mês" className="h-11 w-11" onClick={() => move(1)}><ChevronRight className="mx-auto" /></button></div>
    <div className="mt-2 grid grid-cols-7 gap-1 text-center text-[11px] text-slate-500">{WD.map((w) => <div key={w}>{w}</div>)}</div>
    <div className="grid grid-cols-7 gap-1">{Array.from({ length: first }).map((_, i) => <div key={`e${i}`} />)}{Array.from({ length: len }, (_, i) => i + 1).map((day) => { const ds = byDay.get(day) ?? []; const iso = `${ym.y}-${String(ym.m).padStart(2, "0")}-${String(day).padStart(2, "0")}`; const strong = ds.some((d) => d.strength === "forte");
      return <div key={day} title={ds.map((d) => d.name).join(", ")} className={`flex aspect-square flex-col items-center justify-center rounded-full text-sm ${strong ? "bg-slate-100 font-semibold text-black" : ds.length ? "bg-white/15 text-white" : "text-slate-400"} ${iso === today ? "ring-2 ring-slate-300" : ""}`}>{day}</div>; })}</div>
    <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-slate-400"><span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-slate-100" />Data forte</span><span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-white/30" />Data de nicho</span><span><i className="mr-1 inline-block h-2 w-2 rounded-full ring-2 ring-slate-300" />Hoje</span></div>
    <p className="mt-2 text-[11px] text-slate-500">O que é isso? Data forte vende para muita gente (Dia das Mães). Data de nicho vende para um grupo menor (Dia do Dentista), com menos concorrência.</p>
  </section>;
}

function DateRow({ d, today, onGen, onSave }: { d: SeasonalDate; today: string; onGen: () => void; onSave: (p: Partial<Override> & { confirmed?: boolean }) => void }) {
  const [edit, setEdit] = useState(false); const [p, setP] = useState(d.productionDays); const [a, setA] = useState(d.adDays);
  const n = daysUntil(d.date, today), w = launchWindow(d, today), wd = WD[new Date(`${d.date}T00:00:00Z`).getUTCDay()];
  return <li className="rounded-xl border border-white/10 p-3">
    <div className="flex flex-wrap items-start gap-3"><div className="w-12 text-center"><div className="text-[11px] uppercase text-slate-500">{wd}</div><div className="text-xl font-semibold text-white">{d.date.slice(8)}</div></div>
      <div className="min-w-0 flex-1"><div className="font-medium text-white">{d.name} {!d.confirmed && <span className="ml-1 rounded border border-amber-400/40 px-1 text-[10px] text-amber-300">SUGERIDA, confirme</span>}</div>
        <div className="text-xs text-slate-400">{d.category} · {d.strength === "forte" ? "Forte" : "Nicho"} · {n >= 0 ? `faltam ${n} dias` : `há ${-n} dias`} · <span className="text-slate-200">{WIN[w]}</span> <span className="text-[10px] text-slate-500">(ESTIMADO {d.productionDays}/{d.adDays} dias)</span></div>
        <p className="mt-1 text-xs text-slate-300">{d.opportunity}</p>{d.health && <p className="mt-1 text-xs text-amber-300">⚠ {HEALTH_WARNING}</p>}</div>
      <div className="flex flex-wrap gap-2">{!d.confirmed ? <button className="h-11 rounded-lg border border-white/20 px-3 text-sm" onClick={() => onSave({ confirmed: true })}>Confirmar</button> : n >= 0 && <button className="h-11 rounded-lg bg-white px-3 text-sm font-semibold text-black" onClick={onGen}>Gerar oferta</button>}
        <button className="h-11 rounded-lg border border-white/10 px-3 text-sm" onClick={() => setEdit(!edit)}>Prazos</button><button className="h-11 rounded-lg border border-white/10 px-3 text-sm text-slate-400" onClick={() => onSave({ active: false })}>Desligar</button></div></div>
    {edit && <div className="mt-2 flex flex-wrap items-end gap-2 text-xs"><label>Dias para produzir<input type="number" min={1} max={365} className="ml-1 h-11 w-20 rounded border border-white/10 bg-black px-2" value={p} onChange={(e) => setP(Number(e.target.value))} /></label><label>Dias para anunciar<input type="number" min={1} max={365} className="ml-1 h-11 w-20 rounded border border-white/10 bg-black px-2" value={a} onChange={(e) => setA(Number(e.target.value))} /></label><button className="h-11 rounded-lg bg-white px-3 font-semibold text-black" onClick={() => { onSave({ production_days: p, ad_days: a }); setEdit(false); }}>Salvar</button></div>}
  </li>;
}

function ManualDate({ pid, onDone }: { pid: string; onDone: () => void }) {
  const [open, setOpen] = useState(false); const [f, setF] = useState({ name: "", date: "", category: "Outra", strength: "nicho", oneYear: false });
  const save = async () => {
    if (f.name.trim().length < 2 || !f.date) { toast.error("Preencha nome e data."); return; }
    const [y = 0, m = 1, d = 1] = f.date.split("-").map(Number);
    const { error } = await supabase.from("seasonal_dates").insert({ project_id: pid, workspace_id: "00000000-0000-0000-0000-000000000000", name: f.name.trim(), month: m, day: d, year: f.oneYear ? y : null, category: f.category, strength: f.strength, origin: "manual", health: f.category === "Saúde" });
    if (error) toast.error("Não foi possível salvar a data."); else { toast.success("Data adicionada (MANUAL)."); setOpen(false); onDone(); }
  };
  if (!open) return <button className="mt-3 h-11 rounded-lg border border-dashed border-white/20 px-3 text-sm text-slate-300" onClick={() => setOpen(true)}>+ Adicionar minha data</button>;
  return <div className="mt-3 grid gap-2 rounded-xl border border-white/10 p-3 sm:grid-cols-2"><input placeholder="Nome (ex.: Eleições municipais)" className="h-11 rounded border border-white/10 bg-black px-2 text-sm" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /><input type="date" className="h-11 rounded border border-white/10 bg-black px-2 text-sm" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
    <input placeholder="Categoria" className="h-11 rounded border border-white/10 bg-black px-2 text-sm" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} /><select className="h-11 rounded border border-white/10 bg-black px-2 text-sm" value={f.strength} onChange={(e) => setF({ ...f, strength: e.target.value })}><option value="nicho">Nicho</option><option value="forte">Forte</option></select>
    <label className="flex items-center gap-2 text-xs text-slate-300"><input type="checkbox" checked={f.oneYear} onChange={(e) => setF({ ...f, oneYear: e.target.checked })} />Só neste ano (ex.: eleição)</label><div className="flex gap-2"><button className="h-11 flex-1 rounded-lg bg-white text-sm font-semibold text-black" onClick={save}>Salvar</button><button className="h-11 rounded-lg border border-white/10 px-3 text-sm" onClick={() => setOpen(false)}>Cancelar</button></div></div>;
}

function GenerateDialog({ pid, preset, initialFocus, options, onClose, onDone }: { pid: string; preset: string[]; initialFocus: string; options: SeasonalDate[]; onClose: () => void; onDone: () => void }) {
  const gen = useServerFn(generateSeasonalIdeas);
  const [sel, setSel] = useState<string[]>(preset); const [qty, setQty] = useState(8); const [aud, setAud] = useState<AudienceType>("cliente_final"); const [focus, setFocus] = useState(initialFocus); const [niche, setNiche] = useState(""); const [search, setSearch] = useState("");
  const m = useMutation({ mutationFn: () => gen({ data: { projectId: pid, dateKeys: sel, quantity: qty, audience: aud, focus: focus || undefined, niche: niche || undefined } }),
    onSuccess: (r) => { if (r.status !== "ok") return void toast.error(r.message); toast.success(`${r.created} ideias geradas${r.duplicates ? ` · ${r.duplicates} repetidas foram ignoradas` : ""}${r.mode === "molde" ? " · MOLDE, não é IA" : ` · IA: ${r.provider}`}`); onDone(); onClose(); },
    onError: () => toast.error("Não foi possível gerar agora.") });
  const list = options.filter((o) => o.name.toLowerCase().includes(search.toLowerCase()));
  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4" role="dialog" aria-label="Gerar ideias sazonais"><div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-white/10 bg-[#0D0E12] p-5 sm:rounded-2xl">
    <h2 className="text-lg font-semibold text-white">Gerar ideias sazonais</h2><p className="mt-1 text-xs text-slate-400">A oferta só nasce para as datas marcadas, sem extrapolar para outros períodos.</p>
    <input placeholder="Buscar data (próximos 90 dias)" className="mt-3 h-11 w-full rounded border border-white/10 bg-black px-2 text-sm" value={search} onChange={(e) => setSearch(e.target.value)} />
    <div className="mt-2 max-h-48 space-y-1 overflow-y-auto">{!list.length && <p className="text-xs text-slate-500">Nenhuma data confirmada nos próximos 90 dias.</p>}{list.map((o) => <label key={o.key + o.date} className="flex min-h-11 items-center gap-2 rounded px-2 text-sm hover:bg-white/5"><input type="checkbox" checked={sel.includes(o.key)} onChange={(e) => setSel(e.target.checked ? [...sel, o.key] : sel.filter((k) => k !== o.key))} />{o.name} <span className="text-xs text-slate-500">{o.date.slice(8)}/{o.date.slice(5, 7)}</span></label>)}</div>
    <label className="mt-3 block text-sm">Quantidade: {qty}<input type="range" min={1} max={20} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="w-full" /></label>
    <div className="mt-2 grid gap-2 sm:grid-cols-3">{AUDIENCES.map((a) => <button key={a} onClick={() => setAud(a)} className={`min-h-11 rounded-lg border px-2 text-sm ${aud === a ? "border-slate-200 bg-white/10" : "border-white/10"}`}>{AUD_LABEL[a]}{a === "cliente_final" && " (recomendado)"}</button>)}</div>
    <p className="mt-1 text-[11px] text-slate-500">HIPÓTESE: cliente final costuma converter melhor; misture só se a oferta servir os dois lados.</p>
    <input placeholder="Nicho (opcional)" className="mt-3 h-11 w-full rounded border border-white/10 bg-black px-2 text-sm" value={niche} onChange={(e) => setNiche(e.target.value)} />
    <textarea placeholder="O que você quer testar nessa leva? (opcional)" maxLength={300} className="mt-2 w-full rounded border border-white/10 bg-black p-2 text-sm" value={focus} onChange={(e) => setFocus(e.target.value)} />
    <p className="mt-2 text-[11px] text-slate-500">Não gasta crédito da Lovable. Responde a IA grátis privada disponível (Groq ou Cloudflare); sem cota, entra o MODO MOLDE. Faixa de preço ESTIMADO R$ 9,90–67,00.</p>
    <div className="mt-4 flex gap-2"><button disabled={!sel.length || m.isPending} className="h-11 flex-1 rounded-lg bg-white text-sm font-semibold text-black disabled:opacity-40" onClick={() => m.mutate()}>{m.isPending ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : `Gerar ${qty} ideias`}</button><button className="h-11 rounded-lg border border-white/10 px-4 text-sm" onClick={onClose}>Fechar</button></div>
  </div></div>;
}

const TABS = [["nova", "Novas"], ["aprovada", "Aprovadas"], ["descartada", "Descartadas"], ["arquivada", "Arquivadas"], ["em_producao", "Em produção"], ["em_teste", "Em teste"], ["escalando", "Escalando"]] as const;
function Ideas({ ideas, tab, setTab, profile, pid, onChange }: { ideas: Idea[]; tab: string; setTab: (t: string) => void; profile: ReturnType<typeof tasteProfile>; pid: string; onChange: () => void }) {
  const list = ideas.filter((i) => i.status === tab).map((i) => ({ i, c: likeChance({ tags: i.tags, audience_type: i.audience_type, delivery_format: i.delivery_format, date_key: i.date_key, price_max_cents: i.price_max_cents }, profile) })).sort((a, b) => b.c.score - a.c.score);
  return <section className="mt-6"><div className="mb-3"><h2 className="text-base font-semibold text-white">Ideias de oferta</h2><p className="mt-1 text-xs text-slate-400">{ideas.length} ideia(s) salvas neste projeto. Hipóteses precisam de validação antes de virar oferta comercial.</p></div><div className="flex gap-1 overflow-x-auto">{TABS.map(([id, l]) => <button key={id} onClick={() => setTab(id)} className={`h-11 shrink-0 rounded-lg px-3 text-sm ${tab === id ? "bg-white/10 text-white" : "text-slate-400"}`}>{l} ({ideas.filter((x) => x.status === id).length})</button>)}</div>
    {!list.length && <p className="py-8 text-center text-sm text-slate-500">Nada aqui ainda. Escolha datas e toque em "Gerar ideias".</p>}
    <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{list.map(({ i, c }) => <IdeaCard key={i.id} i={i} because={c.because} pid={pid} onChange={onChange} />)}</div></section>;
}

function IdeaCard({ i, because, pid, onChange }: { i: Idea; because: string | null; pid: string; onChange: () => void }) {
  const [chips, setChips] = useState<null | "up" | "down" | "discard">(null);
  const build = useServerFn(buildOfferPlan); const navigate = useNavigate();
  const mb = useMutation({ mutationFn: () => build({ data: { projectId: pid, ideaId: i.id } }), onSuccess: (r) => { if (r.status !== "ok") return void toast.error(r.message); if (r.mode === "molde") toast("IAs sem cota: oferta criada com campos vazios para você preencher."); void navigate({ to: "/oferta/$id", params: { id: r.planId } }); }, onError: () => toast.error("Não foi possível montar agora.") });
  const apply = async (patch: Partial<Idea>, kind: "ok" | "nao_ok" | "up" | "down" | "undo" | null, reason?: string, undoable = true) => {
    const prev = { status: i.status, quality: i.quality, discard_reason: i.discard_reason, quality_reasons: i.quality_reasons };
    const { error } = await supabase.from("offer_ideas").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", i.id);
    if (error) return void toast.error("Não foi possível salvar. Seu papel pode só permitir ver.");
    if (kind) await supabase.from("idea_feedback").insert({ project_id: pid, workspace_id: "00000000-0000-0000-0000-000000000000", idea_id: i.id, kind, reason: reason ?? null });
    onChange();
    if (undoable) toast("Nota registrada", { duration: 8000, action: { label: "Desfazer", onClick: () => void apply(prev, "undo", undefined, false) } });
  };
  const toggleReason = (r: string) => apply({ quality_reasons: i.quality_reasons.includes(r) ? i.quality_reasons.filter((x) => x !== r) : [...i.quality_reasons, r] }, null, undefined, false);
  return <article className="flex flex-col rounded-2xl border border-white/10 bg-white/[.02] p-4">
    <div className="flex flex-wrap gap-1 text-[10px]"><span className="rounded border border-white/15 px-1">{AUD_LABEL[i.audience_type as AudienceType] ?? i.audience_type}</span><span className="rounded border border-white/15 px-1">{i.date_label}</span><span className="rounded border border-amber-400/30 px-1 text-amber-200">{i.seal === "MOLDE" ? "MOLDE, não é IA" : "HIPÓTESE DA IA · sem dado de mercado ainda"}</span></div>
    <h3 className="mt-2 font-semibold text-white">{i.title}</h3><p className="text-xs text-slate-400">{i.audience}</p><p className="mt-1 text-sm text-slate-200">{i.promise}</p>
    <dl className="mt-2 space-y-0.5 text-xs text-slate-400"><div>Entrega: {i.delivery_format}</div><div>Preço: {money(i.price_min_cents)}–{money(i.price_max_cents)} <span className="text-[10px]">ESTIMADO</span></div><div>Saturação: {i.saturation} <span className="text-[10px]">HIPÓTESE</span></div><div>Por que agora: {i.why_now}</div></dl>
    {because && <p className="mt-1 text-[11px] text-slate-300">Sugeri porque você costuma gostar de {because}.</p>}
    {i.discard_reason && <p className="mt-1 text-[11px] text-slate-500">Motivo: {i.discard_reason}</p>}
    <div className="mt-auto pt-3"><div className="grid grid-cols-4 gap-1">
      <button title="OK: aprova" aria-label="OK" className={`h-11 rounded-lg border ${i.status === "aprovada" ? "border-slate-200 bg-white/15" : "border-white/10"}`} onClick={() => apply({ status: "aprovada", discard_reason: null }, "ok")}><Check className="mx-auto h-4 w-4" /></button>
      <button title="NÃO OK: descarta" aria-label="Não OK" className={`h-11 rounded-lg border ${i.status === "descartada" ? "border-red-400/50 bg-red-500/10" : "border-white/10"}`} onClick={() => setChips(chips === "discard" ? null : "discard")}><X className="mx-auto h-4 w-4" /></button>
      <button title="👍 ideia boa" aria-label="Gostei" className={`h-11 rounded-lg border ${i.quality === 1 ? "border-slate-200 bg-white/15" : "border-white/10"}`} onClick={() => { void apply({ quality: 1, quality_reasons: [] }, "up"); setChips("up"); }}><ThumbsUp className="mx-auto h-4 w-4" /></button>
      <button title="👎 ideia fraca" aria-label="Não gostei" className={`h-11 rounded-lg border ${i.quality === -1 ? "border-red-400/50 bg-red-500/10" : "border-white/10"}`} onClick={() => { void apply({ quality: -1, quality_reasons: [] }, "down"); setChips("down"); }}><ThumbsDown className="mx-auto h-4 w-4" /></button></div>
      {chips === "discard" && <div className="mt-2 flex flex-wrap gap-1">{DISCARD_REASONS.map((r) => <button key={r} className="min-h-9 rounded-full border border-white/15 px-2 text-[11px]" onClick={() => { void apply({ status: "descartada", discard_reason: r }, "nao_ok", r); setChips(null); }}>{r}</button>)}<button className="min-h-9 rounded-full border border-white/15 px-2 text-[11px] text-slate-400" onClick={() => { void apply({ status: "descartada", discard_reason: null }, "nao_ok"); setChips(null); }}>sem motivo</button></div>}
      {(chips === "up" || chips === "down") && <div className="mt-2 flex flex-wrap gap-1">{(chips === "up" ? UP_REASONS : DOWN_REASONS).map((r) => <button key={r} className={`min-h-9 rounded-full border px-2 text-[11px] ${i.quality_reasons.includes(r) ? "border-slate-200" : "border-white/15"}`} onClick={() => toggleReason(r)}>{r}</button>)}</div>}
      <div className="mt-2 flex flex-wrap gap-1 text-xs">
        {["nova", "aprovada", "em_producao", "em_teste", "escalando"].includes(i.status) && <button disabled={mb.isPending} className="min-h-11 rounded-lg bg-white px-2 font-semibold text-black" onClick={() => mb.mutate()}>{mb.isPending ? "Montando…" : "Montar oferta"}</button>}
        {i.status === "aprovada" && <button className="min-h-11 rounded-lg border border-white/10 px-2" onClick={() => apply({ status: "em_producao" }, null)}>→ Em produção</button>}
        {i.status === "em_producao" && <button className="min-h-11 rounded-lg border border-white/10 px-2" onClick={() => apply({ status: "em_teste" }, null)}>→ Em teste</button>}
        {i.status === "em_teste" && <button className="min-h-11 rounded-lg border border-white/10 px-2" onClick={() => apply({ status: "escalando" }, null)}>→ Escalando (MANUAL)</button>}
        {i.status === "descartada" || i.status === "arquivada" ? <button className="min-h-11 rounded-lg border border-white/10 px-2" onClick={() => apply({ status: "nova", discard_reason: null }, null)}><RotateCcw className="mr-1 inline h-3 w-3" />Restaurar</button>
          : <button className="min-h-11 rounded-lg border border-white/10 px-2 text-slate-400" onClick={() => apply({ status: "arquivada" }, null)}><Archive className="mr-1 inline h-3 w-3" />Arquivar</button>}
      </div></div>
  </article>;
}

function Taste({ profile, ts, pid, onChange }: { profile: ReturnType<typeof tasteProfile>; ts: { paused: boolean; reset_at: string | null; forgotten: string[] } | null | undefined; pid: string; onChange: () => void }) {
  const save = async (patch: Record<string, unknown>) => { const { error } = await supabase.from("taste_settings").upsert({ project_id: pid, workspace_id: "00000000-0000-0000-0000-000000000000", paused: ts?.paused ?? false, forgotten: ts?.forgotten ?? [], reset_at: ts?.reset_at ?? null, ...patch, updated_at: new Date().toISOString() }); if (error) toast.error("Não foi possível salvar."); else onChange(); };
  return <section className="mt-6 rounded-2xl border border-white/10 bg-white/[.02] p-4"><div className="flex flex-wrap items-center gap-2"><h2 className="mr-auto text-sm font-semibold text-white">O que a Ninja aprendeu sobre o seu gosto</h2>
    <button className="h-11 rounded-lg border border-white/10 px-3 text-sm" onClick={() => save({ paused: !ts?.paused })}>{ts?.paused ? "Retomar aprendizado" : "Pausar aprendizado"}</button><button className="h-11 rounded-lg border border-white/10 px-3 text-sm" onClick={() => { if (confirm("Zerar o perfil? As notas antigas deixam de contar.")) void save({ reset_at: new Date().toISOString(), forgotten: [] }); }}>Zerar perfil</button></div>
    <p className="mt-1 text-[11px] text-slate-500">O que é isso? Nenhum modelo de IA é treinado. A plataforma conta suas notas (OK/NÃO OK valem 2, 👍/👎 valem 1) e só usa uma etiqueta depois de 5 amostras. Pontos = (positivos+1) ÷ (total+2).</p>
    {ts?.paused && <p className="mt-2 text-xs text-amber-300">Aprendizado pausado.</p>}
    {!profile.length ? <p className="mt-3 text-sm text-slate-500">Ainda sem notas.</p> : <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{profile.slice(0, 18).map((p) => <li key={p.label} className="flex items-center gap-2 rounded-lg border border-white/10 p-2 text-xs"><span className="flex-1"><span className="text-white">{p.label.replace(":", ": ")}</span><br /><span className="text-slate-400">{p.positive} de {p.total} positivos · {(p.score * 100).toFixed(0)} pts {p.active ? "" : "· ainda não influencia"}</span></span><button className="min-h-11 rounded border border-white/10 px-2" onClick={() => save({ forgotten: [...(ts?.forgotten ?? []), p.label] })}>esquecer</button></li>)}</ul>}
  </section>;
}
