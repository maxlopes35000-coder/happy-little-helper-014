import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BookmarkPlus, FileUp, FlaskConical, Minus, Plus, TrendingDown, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { importRadarOffers } from "@/lib/radar-offers.functions";
import { radarKeys, useRadarCountries, useRadarOffers, useRiskCeiling, useTestPlans } from "@/lib/radar-data";
import { offerKind, type RadarOffer, type Trend } from "@/services/radar/globe-points";
import { IMPORT_TEMPLATE_CSV, parseOfferImport, type ImportError } from "@/services/radar/offer-import";
import { checkTestPlan, parseMoneyToCents } from "@/services/radar/test-plan";
import { checkAgainstCaps, labDbError, needsEscalationJustification } from "@/services/test-lab";
import { EvidenceBadge } from "./EvidenceBadge";
import { RadarRiskCeiling } from "./RadarRiskCeiling";
import { CURRENCIES, EmptyState, FILLED_BY_DATABASE, FieldLabel, Panel, agoLabel, btnCls, formatMoney, ghostBtnCls, inputCls } from "./radar-ui";

export type OfferPreset = "todas" | "infoproduto" | "fisico";

const TREND_VIEW: Record<Trend, { label: string; Icon: typeof TrendingUp; cls: string }> = {
  alta: { label: "Em alta", Icon: TrendingUp, cls: "text-radar-positive" },
  estavel: { label: "Estável", Icon: Minus, cls: "text-radar-silver" },
  baixa: { label: "Em baixa", Icon: TrendingDown, cls: "text-radar-info" },
};

export function RadarOffersTab({ projectId, preset }: { projectId?: string; preset: OfferPreset }) {
  const offers = useRadarOffers(projectId);
  const countries = useRadarCountries();
  const [trend, setTrend] = useState<Trend | "todas" | "sem">("todas");
  const [category, setCategory] = useState("todas");
  const [showAdd, setShowAdd] = useState(false);
  const nameOf = useMemo(() => new Map((countries.data ?? []).map((c) => [c.iso2, c.name_pt])), [countries.data]);

  const base = useMemo(() => (offers.data ?? []).filter((o) => preset === "todas" || offerKind(o.offerType) === preset), [offers.data, preset]);
  const categories = useMemo(() => [...new Set(base.map((o) => o.category).filter((c): c is string => Boolean(c)))].sort(), [base]);
  const list = base.filter((o) => (trend === "todas" || (trend === "sem" ? o.trend == null : o.trend === trend)) && (category === "todas" || o.category === category));
  const count = (t: Trend) => base.filter((o) => o.trend === t).length;
  const title = preset === "infoproduto" ? "Infoprodutos no radar" : preset === "fisico" ? "Produtos físicos no radar (vitrine de afiliado)" : "Ofertas em alta, estáveis e em baixa";

  if (!projectId) return <EmptyState title="Entre na sua conta e escolha um projeto para ver as ofertas." />;

  return (
    <div className="space-y-4">
      <RadarRiskCeiling projectId={projectId} />
      <Panel kicker="OFERTAS" title={title} actions={<button type="button" onClick={() => setShowAdd((v) => !v)} aria-expanded={showAdd} className={btnCls}><Plus size={12} />Adicionar ou importar</button>}>
        {showAdd ? <AddOffers projectId={projectId} onDone={() => setShowAdd(false)} /> : null}
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por tendência">
          {([["todas", `Todas (${base.length})`], ["alta", `Em alta (${count("alta")})`], ["estavel", `Estáveis (${count("estavel")})`], ["baixa", `Em baixa (${count("baixa")})`], ["sem", "Sem base de tendência"]] as const).map(([id, label]) => (
            <button key={id} type="button" aria-pressed={trend === id} onClick={() => setTrend(id)} className={`radar-cut-sm border px-2.5 py-1 text-[11px] ${trend === id ? "border-radar-silver/50 bg-radar-silver/10 text-radar-silver-bright" : "border-radar-line text-radar-muted"}`}>{label}</button>
          ))}
          <select aria-label="Categoria" value={category} onChange={(e) => setCategory(e.target.value)} className={`${inputCls} ml-auto w-44`} disabled={!categories.length}>
            <option value="todas">{categories.length ? "Todas as categorias" : "Sem categorias ainda"}</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="mt-4">
          {offers.isLoading ? <p className="text-xs text-radar-muted">Carregando ofertas…</p> : offers.error ? (
            <p role="alert" className="text-xs text-radar-danger">Não foi possível ler as ofertas agora. Nenhum número foi estimado.</p>
          ) : !base.length ? (
            <EmptyState title="Nenhuma oferta neste projeto ainda.">
              Importe um arquivo CSV/JSON ou cadastre à mão em "Adicionar ou importar". Cada oferta entra com o selo MANUAL e aparece no globo no país informado.
            </EmptyState>
          ) : !list.length ? <EmptyState title="Nenhuma oferta com esses filtros." /> : (
            <div className="grid gap-3 lg:grid-cols-2">
              {list.map((o) => <OfferCard key={o.id} offer={o} projectId={projectId} countryName={o.countryCode ? nameOf.get(o.countryCode) ?? o.countryCode : "Sem país"} />)}
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}

function OfferCard({ offer, projectId, countryName }: { offer: RadarOffer; projectId: string; countryName: string }) {
  const [open, setOpen] = useState<null | "catalogo" | "plano">(null);
  const t = offer.trend ? TREND_VIEW[offer.trend] : null;
  const manual = (offer.entryMode ?? "coletado") !== "coletado";
  const plans = useTestPlans(projectId);
  const myPlans = (plans.data ?? []).filter((p) => p.offer_id === offer.id);

  return (
    <article className="radar-cut border border-radar-line bg-radar-bg p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[10px] tracking-[.14em] text-radar-muted">{countryName.toUpperCase()} · {offerKind(offer.offerType) === "infoproduto" ? "INFOPRODUTO" : "FÍSICO"}{offer.category ? ` · ${offer.category.toUpperCase()}` : ""}</p>
          <h4 className="mt-1 truncate text-sm font-medium text-radar-silver-bright">{offer.name}</h4>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-mono text-xl text-radar-silver-bright">{offer.score != null ? Math.round(offer.score) : "—"}</p>
          <p className="text-[10px] text-radar-muted">nota</p>
        </div>
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
        <dt className="text-radar-muted">Tendência</dt><dd>{t ? <span className={`inline-flex items-center gap-1 ${t.cls}`}><t.Icon size={12} />{t.label}</span> : <span className="text-radar-muted">sem base ainda</span>}</dd>
        <dt className="text-radar-muted">Entrou no radar em</dt><dd className="text-radar-silver">{offer.firstSeenAt ? new Date(offer.firstSeenAt).toLocaleDateString("pt-BR") : "—"}</dd>
        <dt className="text-radar-muted">Frescor</dt><dd className="text-radar-silver">visto {agoLabel(offer.lastSeenAt)}</dd>
        <dt className="text-radar-muted">Fonte</dt>
        <dd><EvidenceBadge badge={manual ? "MANUAL" : "OBSERVADO"} provenance={{ source: manual ? (offer.entryMode === "importado" ? "Importado por você (arquivo)" : "Cadastrado por você") : offer.source ?? "Mineração de ofertas", collectedAt: offer.lastSeenAt, method: manual ? "Informado pelo usuário; não verificado por fonte oficial." : "Coleta do radar de ofertas.", url: offer.sourceUrl ?? null }} /></dd>
      </dl>
      <p className="mt-2 text-[11px] text-radar-muted">
        {offer.score == null ? "Sem nota ainda: a nota sai na próxima rodada automática, só com critérios que tenham dado real." : offer.missingCriteria.length ? `Critérios que faltam (fora da conta, pesos redistribuídos): ${offer.missingCriteria.join(", ")}.` : "Todos os critérios com dado real."}
      </p>
      {myPlans.length ? <p className="mt-1 text-[11px] text-radar-silver">{myPlans.length} plano(s) de teste em rascunho · último com máximo de {formatMoney(myPlans[0]!.max_cost_cents, myPlans[0]!.currency)}</p> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        {offer.savedProductId ? <span className="inline-flex items-center gap-1 text-[11px] text-radar-positive"><BookmarkPlus size={12} />No catálogo</span> : (
          <button type="button" onClick={() => setOpen(open === "catalogo" ? null : "catalogo")} aria-expanded={open === "catalogo"} className={ghostBtnCls}><BookmarkPlus size={12} />Salvar no catálogo</button>
        )}
        <button type="button" onClick={() => setOpen(open === "plano" ? null : "plano")} aria-expanded={open === "plano"} className={ghostBtnCls}><FlaskConical size={12} />Plano de teste</button>
      </div>
      {open === "catalogo" ? <SaveToCatalog offer={offer} projectId={projectId} onDone={() => setOpen(null)} /> : null}
      {open === "plano" ? <TestPlanForm offer={offer} projectId={projectId} onDone={() => setOpen(null)} /> : null}
    </article>
  );
}

function SaveToCatalog({ offer, projectId, onDone }: { offer: RadarOffer; projectId: string; onDone: () => void }) {
  const qc = useQueryClient();
  const [price, setPrice] = useState("");
  const [cost, setCost] = useState("");
  const [currency, setCurrency] = useState("BRL");
  const [busy, setBusy] = useState(false);
  const kind = offerKind(offer.offerType);

  const save = async () => {
    const priceCents = parseMoneyToCents(price);
    if (priceCents == null) { toast.error("Informe o preço de venda."); return; }
    const costCents = cost.trim() ? parseMoneyToCents(cost) : null;
    if (cost.trim() && costCents == null) { toast.error("Custo inválido."); return; }
    setBusy(true);
    const { data: product, error } = await supabase.from("products").insert({
      project_id: projectId, name: offer.name, type: kind, status: "draft", price_cents: priceCents, cost_cents: costCents ?? 0, currency,
      description: `Vindo do Radar de Mercado (${offer.countryCode ?? "sem país"}).${costCents == null ? " Custo ainda não informado." : ""}${kind === "fisico" ? " Vitrine de afiliado: comissão de outra plataforma, sem estoque próprio." : ""}`,
    }).select("id").single();
    if (error || !product) { setBusy(false); toast.error("Não foi possível salvar no catálogo agora."); return; }
    const link = await supabase.from("market_radar_offers").update({ saved_product_id: product.id }).eq("id", offer.id);
    setBusy(false);
    if (link.error) toast.warning("Produto criado, mas a ligação com a oferta falhou. Ele já aparece no catálogo.");
    else toast.success("Salvo no catálogo como rascunho.");
    for (const key of [radarKeys.offers(projectId), ["products", projectId]]) void qc.invalidateQueries({ queryKey: key });
    onDone();
  };

  return (
    <div className="mt-3 grid gap-2 border-t border-radar-line pt-3 sm:grid-cols-4">
      <FieldLabel label="Preço de venda"><input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="Ex.: 47,00" className={inputCls} /></FieldLabel>
      <FieldLabel label="Custo (opcional)" hint={kind === "fisico" ? "Afiliado: deixe vazio se não houver custo seu." : undefined}><input value={cost} onChange={(e) => setCost(e.target.value)} inputMode="decimal" placeholder="Ex.: 12,00" className={inputCls} /></FieldLabel>
      <FieldLabel label="Moeda"><select value={currency} onChange={(e) => setCurrency(e.target.value)} className={inputCls}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></FieldLabel>
      <div className="flex items-end"><button type="button" onClick={save} disabled={busy} className={`${btnCls} w-full`}>{busy ? "Salvando…" : "Criar rascunho"}</button></div>
      <p className="text-[10px] text-radar-muted sm:col-span-4">Entra como rascunho no catálogo. Nada é publicado nem vendido.</p>
    </div>
  );
}

function TestPlanForm({ offer, projectId, onDone }: { offer: RadarOffer; projectId: string; onDone: () => void }) {
  const qc = useQueryClient();
  const ceiling = useRiskCeiling(projectId);
  const [maxCost, setMaxCost] = useState("");
  const [days, setDays] = useState("7");
  const [hypothesis, setHypothesis] = useState(`Pessoas em ${offer.countryCode ?? "este país"} compram "${offer.name}" com um anúncio simples.`);
  const [stopRule, setStopRule] = useState("Parar se gastar o máximo sem nenhuma venda.");
  const [busy, setBusy] = useState(false);
  const [metric, setMetric] = useState("Pelo menos 1 venda");
  const [evidence, setEvidence] = useState("");
  const [why, setWhy] = useState("");
  const plans = useTestPlans(projectId);
  const c = ceiling.data ?? null;
  const cents = parseMoneyToCents(maxCost);
  const baseCheck = checkTestPlan({ maxCostCents: cents, currency: c?.currency ?? "", ceiling: c, hypothesis, stopRule, durationDays: Number(days) });
  const capCheck = c && cents != null && baseCheck.ok ? checkAgainstCaps({ maxCostCents: cents, durationDays: Number(days), caps: c, plans: plans.data ?? [] }) : { ok: true as const };
  const needWhy = cents != null && needsEscalationJustification(plans.data ?? [], cents);
  const check = !baseCheck.ok ? baseCheck : !capCheck.ok ? capCheck : needWhy && why.trim().length < 20 ? { ok: false as const, reason: "Você teve perda nos últimos 30 dias e este plano é maior que o anterior. Escreva por quê (pelo menos 20 letras)." } : baseCheck;

  const save = async () => {
    if (!check.ok || cents == null || !c) { toast.error(check.ok ? "Revise os campos." : check.reason); return; }
    setBusy(true);
    const { error } = await supabase.from("radar_test_plans").insert({
      offer_id: offer.id, project_id: projectId, workspace_id: FILLED_BY_DATABASE, max_cost_cents: cents, currency: c.currency,
      risk_ceiling_cents: c.maxTestCostCents, duration_days: Number(days), hypothesis, stop_rule: stopRule,
      target_metric: metric.trim() || null, evidence_level: evidence ? Number(evidence) : null, escalation_justification: why.trim() || null,
    });
    setBusy(false);
    if (error) { toast.error(labDbError(error.message)); return; }
    toast.success("Plano de teste salvo como rascunho. Nenhum gasto foi feito.");
    void qc.invalidateQueries({ queryKey: radarKeys.plans(projectId) });
    onDone();
  };

  return (
    <div className="mt-3 space-y-2 border-t border-radar-line pt-3">
      {!c ? <p className="text-[11px] text-radar-attention">Defina o Teto de Risco no topo desta aba antes de criar o plano.</p> : (
        <p className="text-[11px] text-radar-muted">Teto de Risco: <b className="text-radar-silver-bright">{formatMoney(c.maxTestCostCents, c.currency)}</b>. O custo máximo do teste não pode passar disso.</p>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        <FieldLabel label={`Custo máximo do teste (${c?.currency ?? "moeda do teto"})`}><input value={maxCost} onChange={(e) => setMaxCost(e.target.value)} inputMode="decimal" placeholder="Ex.: 100,00" className={inputCls} disabled={!c} /></FieldLabel>
        <FieldLabel label="Duração (dias)"><input type="number" min={1} max={30} value={days} onChange={(e) => setDays(e.target.value)} className={inputCls} disabled={!c} /></FieldLabel>
      </div>
      <FieldLabel label="Hipótese (o que você quer descobrir)"><textarea value={hypothesis} onChange={(e) => setHypothesis(e.target.value)} rows={2} maxLength={500} className={inputCls} disabled={!c} /></FieldLabel>
      <FieldLabel label="Quando parar"><input value={stopRule} onChange={(e) => setStopRule(e.target.value)} maxLength={300} className={inputCls} disabled={!c} /></FieldLabel>
      <div className="grid gap-2 sm:grid-cols-2">
        <FieldLabel label="Métrica-alvo"><input value={metric} onChange={(e) => setMetric(e.target.value)} maxLength={200} className={inputCls} disabled={!c} /></FieldLabel>
        <FieldLabel label="Evidência usada (régua 1 a 5)"><select value={evidence} onChange={(e) => setEvidence(e.target.value)} className={inputCls} disabled={!c}><option value="">Não sei</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} de 5</option>)}</select></FieldLabel>
      </div>
      {needWhy ? <FieldLabel label="Por que um plano maior depois de uma perda? (obrigatório)"><textarea value={why} onChange={(e) => setWhy(e.target.value)} rows={2} maxLength={1000} className={inputCls} /></FieldLabel> : null}
      {!check.ok && c && maxCost ? <p className="text-[11px] text-radar-attention" role="status">{check.reason}</p> : null}
      <div className="flex items-center gap-2">
        <button type="button" onClick={save} disabled={busy || !check.ok} className={btnCls}>{busy ? "Salvando…" : "Salvar plano (rascunho)"}</button>
        <span className="text-[10px] text-radar-muted">Só um plano. Nenhuma campanha é criada e nenhum dinheiro é gasto.</span>
      </div>
    </div>
  );
}

function AddOffers({ projectId, onDone }: { projectId: string; onDone: () => void }) {
  const qc = useQueryClient();
  const importFn = useServerFn(importRadarOffers);
  const [mode, setMode] = useState<"manual" | "arquivo">("manual");
  const [form, setForm] = useState({ nome: "", pais: "BR", tipo: "infoproduto", categoria: "", tendencia: "", link: "" });
  const [text, setText] = useState("");
  const [errors, setErrors] = useState<ImportError[]>([]);
  const [busy, setBusy] = useState(false);
  const preview = useMemo(() => (mode === "arquivo" && text.trim() ? parseOfferImport(text) : null), [mode, text]);

  const send = async (rows: Record<string, unknown>[], kind: "manual" | "importado") => {
    setBusy(true);
    try {
      const r = await importFn({ data: { projectId, mode: kind, rows } });
      if (r.status !== "ok") { toast.error(r.message); return; }
      setErrors(r.refused);
      if (r.saved) toast.success(`${r.saved} oferta(s) salvas com o selo MANUAL.`);
      if (r.refused.length) toast.warning(`${r.refused.length} linha(s) recusadas — veja o motivo abaixo.`);
      void qc.invalidateQueries({ queryKey: radarKeys.offers(projectId) });
      void qc.invalidateQueries({ queryKey: ["opportunity-scores", projectId] });
      if (r.saved && !r.refused.length) onDone();
    } catch {
      toast.error("Não foi possível salvar agora.");
    } finally { setBusy(false); }
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 1_000_000) { toast.error("Arquivo grande demais (até 1 MB)."); return; }
    setText(await file.text());
  };

  return (
    <div className="mb-4 border border-radar-line bg-radar-bg p-3">
      <div className="mb-3 flex gap-1.5" role="tablist" aria-label="Como adicionar">
        {([["manual", "Cadastro manual"], ["arquivo", "Importar CSV ou JSON"]] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={mode === id} onClick={() => { setMode(id); setErrors([]); }} className={`radar-cut-sm border px-2.5 py-1 text-[11px] ${mode === id ? "border-radar-silver/50 bg-radar-silver/10 text-radar-silver-bright" : "border-radar-line text-radar-muted"}`}>{label}</button>
        ))}
      </div>
      {mode === "manual" ? (
        <form className="grid gap-2 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); void send([form], "manual"); }}>
          <FieldLabel label="Nome da oferta"><input required value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} maxLength={160} className={inputCls} /></FieldLabel>
          <FieldLabel label="País (código de 2 letras)"><input required value={form.pais} onChange={(e) => setForm({ ...form, pais: e.target.value.toUpperCase().slice(0, 2) })} className={inputCls} /></FieldLabel>
          <FieldLabel label="Tipo"><select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })} className={inputCls}><option value="infoproduto">Infoproduto</option><option value="fisico">Produto físico (afiliado)</option></select></FieldLabel>
          <FieldLabel label="Categoria / nicho (opcional)"><input value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })} maxLength={60} className={inputCls} /></FieldLabel>
          <FieldLabel label="Tendência que você observou (opcional)"><select value={form.tendencia} onChange={(e) => setForm({ ...form, tendencia: e.target.value })} className={inputCls}><option value="">Não sei</option><option value="alta">Em alta</option><option value="estavel">Estável</option><option value="baixa">Em baixa</option></select></FieldLabel>
          <FieldLabel label="Link público (opcional)"><input value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} placeholder="https://" className={inputCls} /></FieldLabel>
          <div className="sm:col-span-3"><button type="submit" disabled={busy} className={btnCls}>{busy ? "Salvando…" : "Salvar oferta"}</button></div>
        </form>
      ) : (
        <div className="space-y-2">
          <p className="text-[11px] text-radar-muted">Colunas: <code>nome; pais; tipo; categoria; tendencia; link</code>. Até 500 linhas. <button type="button" className="underline" onClick={() => setText(IMPORT_TEMPLATE_CSV)}>Usar modelo de exemplo</button></p>
          <label className={`${ghostBtnCls} cursor-pointer`}><FileUp size={12} />Escolher arquivo<input type="file" accept=".csv,.json,text/csv,application/json" className="sr-only" onChange={(e) => void onFile(e.target.files?.[0])} /></label>
          <textarea aria-label="Conteúdo CSV ou JSON" value={text} onChange={(e) => setText(e.target.value)} rows={6} className={`${inputCls} font-mono`} placeholder="Cole aqui o CSV ou JSON" />
          {preview ? <p className="text-[11px] text-radar-silver">{preview.rows.length} linha(s) válidas · {preview.errors.length} com problema</p> : null}
          {preview?.errors.length ? <ul className="max-h-32 overflow-y-auto text-[11px] text-radar-attention">{preview.errors.slice(0, 50).map((e) => <li key={`${e.line}-${e.message}`}>Linha {e.line}: {e.message}</li>)}</ul> : null}
          <button type="button" disabled={busy || !preview?.rows.length} onClick={() => preview && void send(preview.rows.map((r) => ({ nome: r.name, pais: r.countryCode, tipo: r.offerType, categoria: r.category ?? "", tendencia: r.trend ?? "", link: r.sourceUrl ?? "" })), "importado")} className={btnCls}>{busy ? "Importando…" : `Importar ${preview?.rows.length ?? 0} oferta(s)`}</button>
        </div>
      )}
      {errors.length ? <ul className="mt-2 text-[11px] text-radar-attention" role="status">{errors.map((e) => <li key={`${e.line}-${e.message}`}>{e.message}</li>)}</ul> : null}
    </div>
  );
}
