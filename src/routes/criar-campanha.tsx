import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, ChevronLeft, ChevronRight, Copy, ExternalLink, Gauge, Lock, Plus, Share2, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { formatDateTimeLocalized } from "@/i18n/runtime";
import { friendlyDbError, useDeleteDraft, useDrafts, useSaveDraft, useWizardRefs, type DraftRow } from "../lib/sites-campaigns-data";
import { useInsertPosts, type PostWrite } from "../lib/distribution-data";
import { forecastCampaignDraft } from "../lib/sites-campaigns.functions";
import { forecastDraftWithGoogle } from "../lib/google-ads.functions";
import type { GoogleForecast } from "../services/keyword-research";
import { CHANNEL_LABEL, OBJECTIVE_LABEL, STEPS, dailyCap, parseMoneyToCents, readiness, splitCountries, splitLines, validateStep, type DraftForm, type Objective, type StepId, type WizardChannel } from "../services/campaign-wizard";
import { ORGANIC_CHOICES, ORGANIC_DEFAULT, buildOrganicPosts, campaignUtmName } from "../services/campaign-organic";
import type { Channel } from "../services/distribution-queue";
import type { PrequalResult } from "../services/campaign-prequalification";

const TITLE = "Criar campanha — NINJA PROMAX";
const DESCRIPTION = "Monte a campanha passo a passo, respeitando seu teto de gasto, e veja a previsão interna de qualidade antes de enviar.";

export const Route = createFileRoute("/criar-campanha")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WizardPage,
});

const input = "mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-red-400/50";
const EMPTY: DraftForm = { name: "", channel: "meta", objective: "sales", product_id: null, landing_url: "", countries: "", daily_budget: "", currency: "BRL", audience_note: "", keywords: "", headlines: "", descriptions: "" };

function toForm(d: DraftRow): DraftForm {
  return {
    name: d.name, channel: d.channel as WizardChannel, objective: d.objective as Objective, product_id: d.product_id, landing_url: d.landing_url ?? "",
    countries: (d.countries ?? []).join(", "), daily_budget: d.daily_budget_cents ? (d.daily_budget_cents / 100).toFixed(2).replace(".", ",") : "",
    currency: d.currency ?? "BRL", audience_note: d.audience_note ?? "", keywords: (d.keywords ?? []).join("\n"), headlines: (d.headlines ?? []).join("\n"), descriptions: (d.descriptions ?? []).join("\n"),
  };
}

function toRow(f: DraftForm) {
  const cents = parseMoneyToCents(f.daily_budget);
  return {
    name: f.name.trim().slice(0, 120) || "Campanha sem nome", channel: f.channel, objective: f.objective, product_id: f.product_id || null,
    landing_url: f.landing_url.trim().startsWith("https://") ? f.landing_url.trim() : null, countries: splitCountries(f.countries),
    daily_budget_cents: cents !== null && cents >= 100 ? cents : null, currency: cents !== null && cents >= 100 ? f.currency.trim().toUpperCase() : null,
    audience_note: f.audience_note.slice(0, 500), keywords: splitLines(f.keywords, 200, 200), headlines: splitLines(f.headlines, 15, 200), descriptions: splitLines(f.descriptions, 5, 300),
  };
}

function WizardPage() {
  const { data: project, isLoading } = useCurrentProject();
  const projectId = project?.projectId;
  const drafts = useDrafts(projectId);
  const [editing, setEditing] = useState<DraftRow | "new" | null>(null);
  const del = useDeleteDraft(projectId);

  return (
    <AppShell>
      <main className="mx-auto max-w-[1100px] p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="CAMPANHAS // CRIAR" title="Criar campanha" description="Monte a campanha em 4 passos e salve como rascunho. O orçamento não passa do seu teto de gasto diário. A previsão de qualidade é interna do NINJA PROMAX — não é a nota do Google, Meta ou TikTok. Nada é enviado nem gasto daqui." />
        {isLoading ? <p className="text-sm text-slate-500">Carregando…</p> : !projectId ? (
          <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Entre na sua conta e selecione um projeto. <Link to="/auth" className="text-red-300 underline">Entrar</Link></p>
        ) : editing ? (
          <Wizard projectId={projectId} draft={editing === "new" ? null : editing} onClose={() => setEditing(null)} />
        ) : (
          <div className="space-y-4">
            <div className="flex justify-end"><button type="button" onClick={() => setEditing("new")} className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-500"><Plus size={14} />Nova campanha</button></div>
            {drafts.isError ? <p role="alert" className="rounded-lg border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-200">Não foi possível carregar os rascunhos.</p> : null}
            {!drafts.isLoading && !drafts.data?.length && !drafts.isError ? <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Nenhum rascunho ainda. Comece uma nova campanha.</p> : null}
            <ul className="space-y-2">
              {(drafts.data ?? []).map((d) => {
                const pq = d.prequal as PrequalResult | null;
                return (
                  <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
                    <div>
                      <p className="font-semibold text-white">{d.name}</p>
                      <p className="text-xs text-slate-400">{CHANNEL_LABEL[d.channel as WizardChannel]} · {OBJECTIVE_LABEL[d.objective as Objective]} · {d.daily_budget_cents ? `${(d.daily_budget_cents / 100).toFixed(2).replace(".", ",")} ${d.currency}/dia` : "sem orçamento"} · editado {formatDateTimeLocalized(d.updated_at)}</p>
                      <p className="mt-1 text-xs text-slate-500">{pq ? `Previsão interna: ${pq.score ?? "sem nota"}${pq.estimated ? " (estimada)" : ""} · confiança ${pq.confidence}` : "Sem previsão para o conteúdo atual"}</p>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setEditing(d)} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white hover:border-red-400/50">Abrir</button>
                      <button type="button" aria-label={`Excluir ${d.name}`} onClick={() => { if (confirm("Excluir este rascunho?")) del.mutate(d.id, { onError: (e) => toast.error(friendlyDbError(e)) }); }} className="rounded-lg border border-white/10 p-1.5 text-slate-400 hover:text-red-300"><Trash2 size={14} /></button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </main>
    </AppShell>
  );
}

function Wizard({ projectId, draft, onClose }: { projectId: string; draft: DraftRow | null; onClose: () => void }) {
  const qc = useQueryClient();
  const refs = useWizardRefs(projectId);
  const save = useSaveDraft(projectId);
  const [current, setCurrent] = useState<DraftRow | null>(draft);
  const [form, setForm] = useState<DraftForm>(draft ? toForm(draft) : EMPTY);
  const [step, setStep] = useState<StepId | "revisao">("canal");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [forecasting, setForecasting] = useState(false);
  const [gForecast, setGForecast] = useState<{ forecast: GoogleForecast; skipped: string[]; keywords: number; at: string } | null>(null);
  const [gLoading, setGLoading] = useState(false);
  const cap = dailyCap(refs.data?.guardrails ?? []);
  const set = <K extends keyof DraftForm>(k: K, v: DraftForm[K]) => setForm((f) => ({ ...f, [k]: v }));
  const dirty = !current || JSON.stringify(toForm(current)) !== JSON.stringify(form);
  const prequal = !dirty ? (current?.prequal as PrequalResult | null) : null;
  const ready = readiness(form, cap, Boolean(prequal));
  const stepIdx = step === "revisao" ? STEPS.length : STEPS.findIndex((s) => s.id === step);
  const connected = (refs.data?.connectedProviders ?? []).some((p) => p.includes(form.channel === "meta" ? "meta" : form.channel));

  useEffect(() => { setErrors({}); }, [step]);

  const persist = async () => {
    try { const saved = await save.mutateAsync({ id: current?.id, row: toRow(form) }); setCurrent(saved); setForm(toForm(saved)); return saved; }
    catch (e) { toast.error(friendlyDbError(e)); return null; }
  };

  const next = async () => {
    if (step === "revisao") return;
    const e = validateStep(step, form, cap);
    setErrors(e);
    if (Object.keys(e).length) return;
    if (!(await persist())) return;
    setStep(STEPS[stepIdx + 1]?.id ?? "revisao");
  };

  const forecast = async () => {
    const saved = dirty ? await persist() : current;
    if (!saved) return;
    setForecasting(true);
    try {
      const r = await forecastCampaignDraft({ data: { draftId: saved.id } });
      if (r.status !== "ok") { toast.error(r.message); return; }
      await qc.invalidateQueries({ queryKey: ["campaign-drafts", projectId] });
      const list = qc.getQueryData<DraftRow[]>(["campaign-drafts", projectId]);
      const fresh = list?.find((d) => d.id === saved.id);
      if (fresh) { setCurrent(fresh); setForm(toForm(fresh)); }
      toast.success("Previsão calculada.");
    } catch { toast.error("Não foi possível calcular agora."); }
    finally { setForecasting(false); }
  };

  const googleForecast = async () => {
    const saved = dirty ? await persist() : current;
    if (!saved) return;
    setGLoading(true);
    try {
      const r = await forecastDraftWithGoogle({ data: { draftId: saved.id } });
      if (r.status !== "ok") { setGForecast(null); toast.error(r.message); return; }
      setGForecast({ forecast: r.forecast, skipped: r.skippedCountries, keywords: r.keywords, at: new Date().toISOString() });
    } catch { toast.error("Não foi possível falar com o Google agora."); }
    finally { setGLoading(false); }
  };
  useEffect(() => { if (dirty) setGForecast(null); }, [dirty]);
  const money = (v: number | null, c: string) => v == null ? "—" : v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " " + c;

  const err = (k: string) => errors[k] ? <span role="alert" className="mt-1 block text-xs text-red-300">{errors[k]}</span> : null;

  return (
    <section className="rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:p-6">
      <ol className="mb-5 flex flex-wrap gap-2 text-xs" aria-label="Passos">
        {[...STEPS, { id: "revisao" as const, label: "Revisão e previsão" }].map((s, i) => (
          <li key={s.id}><button type="button" onClick={() => i <= stepIdx && setStep(s.id)} aria-current={s.id === step ? "step" : undefined} className={`rounded-full border px-3 py-1 ${s.id === step ? "border-red-400/60 bg-red-500/10 text-white" : i < stepIdx ? "border-white/15 text-slate-300" : "border-white/5 text-slate-500"}`}>{i + 1}. {s.label}</button></li>
        ))}
      </ol>

      {step === "canal" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-xs text-slate-400 sm:col-span-2">Nome da campanha<input className={input} value={form.name} onChange={(e) => set("name", e.target.value)} maxLength={120} />{err("name")}</label>
          <fieldset className="text-xs text-slate-400"><legend>Objetivo</legend>
            {(Object.keys(OBJECTIVE_LABEL) as Objective[]).map((o) => <label key={o} className="mt-2 flex items-center gap-2 text-sm text-slate-200"><input type="radio" name="obj" checked={form.objective === o} onChange={() => set("objective", o)} />{OBJECTIVE_LABEL[o]}</label>)}
          </fieldset>
          <fieldset className="text-xs text-slate-400"><legend>Canal</legend>
            {(Object.keys(CHANNEL_LABEL) as WizardChannel[]).map((c) => <label key={c} className="mt-2 flex items-center gap-2 text-sm text-slate-200"><input type="radio" name="ch" checked={form.channel === c} onChange={() => set("channel", c)} />{CHANNEL_LABEL[c]}</label>)}
          </fieldset>
        </div>
      ) : step === "pagina" ? (
        <div className="grid gap-4">
          <label className="text-xs text-slate-400">Produto (opcional)
            <select className={input} value={form.product_id ?? ""} onChange={(e) => set("product_id", e.target.value || null)}>
              <option value="">Sem produto vinculado</option>
              {(refs.data?.products ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label className="text-xs text-slate-400">Página de destino<input className={input} value={form.landing_url} onChange={(e) => set("landing_url", e.target.value)} placeholder="https://seusite.com/oferta" inputMode="url" />{err("landing_url")}</label>
        </div>
      ) : step === "orcamento" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-xs text-slate-400 sm:col-span-2">Países (siglas separadas por vírgula)<input className={input} value={form.countries} onChange={(e) => set("countries", e.target.value)} placeholder="BR, PT" />{err("countries")}</label>
          <label className="text-xs text-slate-400">Orçamento por dia<input className={input} value={form.daily_budget} onChange={(e) => set("daily_budget", e.target.value)} inputMode="decimal" placeholder="50,00" />{err("daily_budget")}</label>
          <label className="text-xs text-slate-400">Moeda<input className={input} value={form.currency} onChange={(e) => set("currency", e.target.value.toUpperCase())} maxLength={3} />{err("currency")}</label>
          <p className="text-xs text-slate-500 sm:col-span-2">{cap !== null ? `Seu teto de gasto diário: ${(cap / 100).toFixed(2).replace(".", ",")} (mesma moeda das campanhas).` : <>Nenhum teto de gasto configurado. <Link to="/media-amplifier" className="text-red-300 underline">Definir teto</Link></>}</p>
          <label className="text-xs text-slate-400 sm:col-span-2">Quem você quer alcançar (opcional)<textarea className={input} rows={2} value={form.audience_note} onChange={(e) => set("audience_note", e.target.value)} maxLength={500} /></label>
        </div>
      ) : step === "anuncio" ? (
        <div className="grid gap-4">
          <label className="text-xs text-slate-400">Títulos (um por linha{form.channel === "google" ? "; mínimo 3, até 30 caracteres" : ""})<textarea className={input} rows={4} value={form.headlines} onChange={(e) => set("headlines", e.target.value)} />{err("headlines")}</label>
          <label className="text-xs text-slate-400">Descrições (uma por linha{form.channel === "google" ? "; mínimo 2, até 90 caracteres" : ""})<textarea className={input} rows={3} value={form.descriptions} onChange={(e) => set("descriptions", e.target.value)} />{err("descriptions")}</label>
          <label className="text-xs text-slate-400">Palavras-chave (uma por linha{form.channel === "google" ? "; obrigatório no Google" : "; opcional, ajudam na previsão"})<textarea className={input} rows={3} value={form.keywords} onChange={(e) => set("keywords", e.target.value)} />{err("keywords")}</label>
        </div>
      ) : (
        <div className="space-y-4">
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div><dt className="text-xs text-slate-500">Campanha</dt><dd className="text-white">{form.name}</dd></div>
            <div><dt className="text-xs text-slate-500">Canal e objetivo</dt><dd className="text-white">{CHANNEL_LABEL[form.channel]} · {OBJECTIVE_LABEL[form.objective]}</dd></div>
            <div><dt className="text-xs text-slate-500">Página</dt><dd className="break-all text-white">{form.landing_url}</dd></div>
            <div><dt className="text-xs text-slate-500">Orçamento</dt><dd className="text-white">{form.daily_budget} {form.currency}/dia · {splitCountries(form.countries).join(", ")}</dd></div>
          </dl>

          <div className="rounded-lg border border-white/10 bg-black/30 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-white"><Gauge size={15} />Previsão interna de qualidade</h3>
              <button type="button" onClick={forecast} disabled={forecasting} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white hover:border-red-400/50 disabled:opacity-50">{forecasting ? "Calculando…" : prequal ? "Recalcular" : "Calcular previsão"}</button>
            </div>
            {prequal ? (
              <div className="mt-3 space-y-2 text-sm">
                <p className="text-white"><span className="text-3xl font-bold">{prequal.score ?? "—"}</span><span className="text-slate-400">/100 · confiança {prequal.confidence}{prequal.estimated ? " · ESTIMADO (sem histórico suficiente)" : ""}</span></p>
                <ul className="grid gap-1 text-xs text-slate-300 sm:grid-cols-3">
                  <li>Cliques ({prequal.ctr.origin}): {prequal.ctr.detail}</li>
                  <li>Relevância ({prequal.relevance.origin}): {prequal.relevance.detail}</li>
                  <li>Página ({prequal.landing.origin}): {prequal.landing.detail}</li>
                </ul>
                {prequal.suggestions.length ? <ul className="list-disc pl-5 text-xs text-slate-400">{prequal.suggestions.map((s) => <li key={s}>{s}</li>)}</ul> : null}
                <p className="text-[11px] text-slate-500">{prequal.disclaimer}</p>
              </div>
            ) : <p className="mt-2 text-xs text-slate-500">{current?.prequal && dirty ? "Você alterou a campanha; a previsão anterior não vale mais." : "Ainda sem previsão para este conteúdo."}</p>}
          </div>

          {form.channel === "google" ? (
            <div className="rounded-lg border border-white/10 bg-black/30 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-white"><Gauge size={15} />Previsão do Google (próximos 30 dias)</h3>
                <button type="button" onClick={googleForecast} disabled={gLoading} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white hover:border-red-400/50 disabled:opacity-50">{gLoading ? "Consultando o Google…" : gForecast ? "Consultar de novo" : "Ver previsão do Google"}</button>
              </div>
              {gForecast ? (
                <div className="mt-3 space-y-2">
                  <dl className="grid gap-3 sm:grid-cols-3">
                    <div><dt className="text-xs text-slate-500">Cliques previstos</dt><dd className="text-2xl font-bold text-white">{gForecast.forecast.clicks?.toLocaleString("pt-BR") ?? "—"}</dd></div>
                    <div><dt className="text-xs text-slate-500">Gasto previsto</dt><dd className="text-2xl font-bold text-white">{money(gForecast.forecast.cost, gForecast.forecast.currency)}</dd></div>
                    <div><dt className="text-xs text-slate-500">Custo médio por clique</dt><dd className="text-2xl font-bold text-white">{money(gForecast.forecast.averageCpc, gForecast.forecast.currency)}</dd></div>
                  </dl>
                  <p className="text-[11px] text-slate-500">PREVISÃO DO GOOGLE · Planejador do Google Ads, {gForecast.keywords} palavra(s) em correspondência ampla, lance automático para máximo de cliques dentro do orçamento diário. É estimativa do Google, não resultado; nenhuma campanha foi criada e nada foi gasto.{gForecast.skipped.length ? ` Países ignorados (sigla desconhecida): ${gForecast.skipped.join(", ")}.` : ""}</p>
                </div>
              ) : <p className="mt-2 text-xs text-slate-500">Mostra quantos cliques e quanto gasto o Google prevê para estas palavras, países e orçamento.</p>}
            </div>
          ) : null}

          <div className="rounded-lg border border-white/10 p-4 text-sm">
            {ready.ready ? <p className="inline-flex items-center gap-2 text-emerald-300"><CheckCircle2 size={15} />Rascunho completo.</p> : <p className="text-orange-300">Falta: {ready.missing.join(", ")}.</p>}
            <button type="button" disabled className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-500"><Lock size={13} />Enviar para {CHANNEL_LABEL[form.channel]}</button>
            <p className="mt-2 text-xs text-slate-500">{connected ? "Conta conectada, mas o envio por aqui ainda não está liberado." : "Envio bloqueado: nenhuma conta de anúncios conectada."} A conexão das contas de anúncio fica para a etapa final. Até lá, use o rascunho para montar a campanha no gerenciador oficial.</p>
          </div>

          <OrganicPublisher projectId={projectId} form={form} />
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-4">
        <button type="button" onClick={onClose} className="text-xs text-slate-400 hover:text-white">Fechar</button>
        <div className="flex gap-2">
          {stepIdx > 0 ? <button type="button" onClick={() => setStep(STEPS[stepIdx - 1]?.id ?? "canal")} className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-2 text-sm text-white"><ChevronLeft size={14} />Voltar</button> : null}
          {step !== "revisao" ? <button type="button" onClick={next} disabled={save.isPending} className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50">Salvar e continuar<ChevronRight size={14} /></button>
            : <button type="button" onClick={() => void persist().then((s) => s && toast.success("Rascunho salvo."))} disabled={save.isPending || !dirty} className="rounded-lg border border-white/15 px-3 py-2 text-sm text-white disabled:opacity-40">Salvar rascunho</button>}
        </div>
      </div>
    </section>
  );
}

/**
 * Free (organic) publishing: builds queue-ready posts from the campaign's own words and saves them as
 * drafts. The person publishes each one through the official share link (or by pasting) and marks it in
 * the queue. Nothing is sent automatically and nothing is spent.
 */
function OrganicPublisher({ projectId, form }: { projectId: string; form: DraftForm }) {
  const insertMany = useInsertPosts(projectId);
  const [selected, setSelected] = useState<Channel[]>(ORGANIC_DEFAULT);
  const [savedCount, setSavedCount] = useState<number | null>(null);
  const posts = useMemo(() => buildOrganicPosts(form, selected), [form, selected]);
  const utm = campaignUtmName(form);
  const hasLink = /^https:\/\//i.test(form.landing_url.trim());

  const toggle = (c: Channel) => {
    setSavedCount(null);
    setSelected((s) => (s.includes(c) ? s.filter((x) => x !== c) : [...s, c]));
  };

  const save = () => {
    const rows: PostWrite[] = posts.map((p) => ({
      channel: p.channel,
      body: p.body,
      link_url: form.landing_url.trim() || null,
      final_url: p.finalUrl,
      utm_campaign: utm,
      creator_asset_id: null,
      scheduled_for: null,
      status: "draft" as const,
    }));
    if (!rows.length) { toast.error("Escolha pelo menos um canal."); return; }
    insertMany.mutate(rows, {
      onSuccess: () => { setSavedCount(rows.length); toast.success(`${rows.length} post(s) salvos na fila de publicação.`); },
      onError: () => toast.error("Não foi possível salvar na fila agora."),
    });
  };

  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); toast.success("Texto copiado."); }
    catch { toast.error("Não foi possível copiar. Selecione o texto manualmente."); }
  };

  return (
    <div className="rounded-lg border border-emerald-400/20 bg-emerald-500/[0.04] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-white"><Share2 size={15} />Publicar de graça (orgânico)</h3>
        <span className="rounded-full border border-emerald-400/30 px-2 py-0.5 text-[11px] text-emerald-300">sem custo · sem conta de anúncio</span>
      </div>
      <p className="mt-1 text-xs text-slate-400">A plataforma monta o post com as palavras da sua campanha e o link rastreado de cada canal. Você publica pelo link oficial e marca na fila; nada é postado sozinho e nada é gasto.</p>

      <fieldset className="mt-3">
        <legend className="mb-1.5 text-xs text-slate-400">Canais</legend>
        <div className="flex flex-wrap gap-1.5">
          {ORGANIC_CHOICES.map((c) => (
            <button key={c.channel} type="button" aria-pressed={selected.includes(c.channel)} onClick={() => toggle(c.channel)} className={`rounded-full border px-2.5 py-1 text-[11px] ${selected.includes(c.channel) ? "border-emerald-400/50 bg-emerald-500/10 text-white" : "border-white/10 text-slate-400 hover:border-white/25"}`}>{c.label}</button>
          ))}
        </div>
      </fieldset>

      {!hasLink ? <p className="mt-3 rounded-lg border border-orange-400/20 bg-orange-500/10 p-2 text-xs text-orange-200">Adicione uma página https na etapa “Produto e página” para gerar os links rastreados.</p> : null}

      <ul className="mt-3 space-y-2">
        {posts.map((p) => {
          const label = ORGANIC_CHOICES.find((c) => c.channel === p.channel)?.label ?? p.channel;
          return (
            <li key={p.channel} className="rounded-lg border border-white/10 bg-black/20 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-white">{label}</p>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => void copy(p.fullText)} className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2 py-1 text-[11px] text-slate-200 hover:border-white/30"><Copy size={11} />Copiar</button>
                  {p.shareUrl ? (
                    <a href={p.shareUrl} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 rounded-md border border-emerald-400/30 px-2 py-1 text-[11px] text-emerald-200 hover:border-emerald-400/60"><ExternalLink size={11} />Abrir</a>
                  ) : (
                    <span className="text-[11px] text-slate-500">{p.blocked ?? "Publicação manual"}</span>
                  )}
                </div>
              </div>
              <p className="mt-1.5 whitespace-pre-line break-words text-xs text-slate-300">{p.fullText}</p>
              {p.over ? <p className="mt-1 text-[11px] text-orange-300">Passa do limite do canal ({p.used}/{p.limit}); o texto não é cortado.</p> : null}
            </li>
          );
        })}
      </ul>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={save} disabled={insertMany.isPending || !posts.length} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50">{insertMany.isPending ? "Salvando…" : "Salvar na fila de publicação"}</button>
        <Link to="/fila-publicacao" className="text-xs text-emerald-300 underline">Abrir a fila</Link>
        {savedCount != null ? <span className="text-[11px] text-emerald-300">{savedCount} post(s) na fila, com link rastreado por canal.</span> : null}
      </div>
    </div>
  );
}
