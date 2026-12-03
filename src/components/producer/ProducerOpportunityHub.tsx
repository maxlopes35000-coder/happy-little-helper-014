import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BookmarkPlus, ChevronDown, Filter, Lightbulb, Loader2, Package, Plus, RotateCcw, Search, Sparkles, Trophy, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  CATALOG_CATEGORIES, DESIRE_OPTIONS, EMPTY_CATALOG_FILTERS, PAIN_OPTIONS, QUICK_FILTERS, STRATEGY_OPTIONS, TOP5_HEADING,
  computeTop5Opportunities, filterOpportunities, mergeHybridCatalog,
  type CatalogFilters, type CatalogOpportunity, type ObservedRadarOfferRow, type SavedIdeaRow,
} from "@/services/producer-catalog";
import { SALES_HOOKS, generateHookCombination, type CombinationInput } from "@/services/producer-hooks";
import { opportunityFreshness, refreshSummary, takeVisible, type FreshnessState, type SourceReading } from "@/services/opportunity-freshness";

type HubTab = "ideias" | "catalogo" | "top5" | "ganchos";
type Preset = { name: string; filters: CatalogFilters };

interface Props {
  projectId: string;
  ideas: SavedIdeaRow[];
  observedOffers: ObservedRadarOfferRow[];
  generatingIdeaId: string | null;
  savingOpportunityId: string | null;
  onGenerateOffer: (ideaId: string) => void;
  onSaveOpportunityAsIdea: (item: CatalogOpportunity) => void;
  refresh: {
    sources: SourceReading[];
    /** When the sources were last read (ms); also the reference time for freshness. */
    updatedAt: number;
    refreshing: boolean;
    onRefresh: () => void;
    autoMinutes: number;
    autoOptions: number[];
    onAutoChange: (minutes: number) => void;
  };
}

const PAGE_STEP = 24;

const FRESH_CLASS: Record<FreshnessState, string> = {
  ATUALIZADO: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  PARCIAL: "border-amber-500/40 bg-amber-500/10 text-amber-200",
  DESATUALIZADO: "border-orange-500/40 bg-orange-500/10 text-orange-300",
  FALHA: "border-destructive/50 bg-destructive/10 text-destructive",
  AGUARDANDO_FONTE: "border-border bg-muted/40 text-muted-foreground",
};
const FRESH_DOT: Record<FreshnessState, string> = {
  ATUALIZADO: "bg-emerald-400", PARCIAL: "bg-amber-300", DESATUALIZADO: "bg-orange-400", FALHA: "bg-destructive", AGUARDANDO_FONTE: "bg-muted-foreground",
};
const fmtDateTime = (iso: string | number) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

const PRESET_KEY = (pid: string) => `ninja_producer_filter_presets_${pid}`;

function originBadgeClass(origin: CatalogOpportunity["origin"]) {
  if (origin === "OBSERVADO") return "border-emerald-500/40 bg-emerald-500/10 text-emerald-300";
  if (origin === "HIPÓTESE") return "border-amber-500/40 bg-amber-500/10 text-amber-200";
  return "border-border bg-muted/40 text-muted-foreground";
}

export function ProducerOpportunityHub({
  projectId, ideas, observedOffers, generatingIdeaId, savingOpportunityId,
  onGenerateOffer, onSaveOpportunityAsIdea, refresh,
}: Props) {
  const [tab, setTab] = useState<HubTab>("catalogo");
  const [ideaSearch, setIdeaSearch] = useState("");
  const [filters, setFilters] = useState<CatalogFilters>(EMPTY_CATALOG_FILTERS);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [visible, setVisible] = useState(PAGE_STEP);
  const [presets, setPresets] = useState<Preset[]>([]);
  const [presetName, setPresetName] = useState("");
  const [selectedHookId, setSelectedHookId] = useState<string>(SALES_HOOKS[0]?.id ?? "dor-imediata");
  const [combo, setCombo] = useState<CombinationInput>({ audience: "", pain: "", desire: "", solution: "", format: "Guia prático em PDF", differential: "" });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PRESET_KEY(projectId));
      setPresets(raw ? (JSON.parse(raw) as Preset[]) : []);
    } catch { setPresets([]); }
  }, [projectId]);

  const hybridCatalog = useMemo(() => mergeHybridCatalog(observedOffers, ideas), [observedOffers, ideas]);
  const filteredCatalog = useMemo(() => filterOpportunities(hybridCatalog, filters), [hybridCatalog, filters]);
  const shown = useMemo(() => takeVisible(filteredCatalog, visible, PAGE_STEP), [filteredCatalog, visible]);
  const summary = useMemo(() => refreshSummary(refresh.sources), [refresh.sources]);
  const top5 = useMemo(() => computeTop5Opportunities(hybridCatalog), [hybridCatalog]);
  const filteredIdeas = useMemo(
    () => ideas.filter((i) => `${i.title} ${i.audience}`.toLocaleLowerCase("pt-BR").includes(ideaSearch.toLocaleLowerCase("pt-BR"))),
    [ideas, ideaSearch],
  );
  const activeHook = useMemo(() => SALES_HOOKS.find((h) => h.id === selectedHookId) ?? SALES_HOOKS[0], [selectedHookId]);
  const comboResult = useMemo(() => generateHookCombination(combo), [combo]);

  const updateFilter = <K extends keyof CatalogFilters>(key: K, value: CatalogFilters[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setVisible(PAGE_STEP);
  };

  const savePreset = () => {
    const clean = presetName.trim();
    if (!clean) { toast.error("Dê um nome para salvar o filtro."); return; }
    const next = [...presets.filter((p) => p.name !== clean), { name: clean, filters }].slice(0, 8);
    setPresets(next);
    setPresetName("");
    try { localStorage.setItem(PRESET_KEY(projectId), JSON.stringify(next)); } catch { /* ignore */ }
    toast.success(`Filtro "${clean}" salvo neste navegador.`);
  };

  const sel = "h-10 w-full rounded-md border border-border bg-background px-2.5 text-sm text-foreground";

  return (
    <div className="space-y-5">
      <section aria-label="Atualização das oportunidades" className="grid gap-3 rounded-lg border border-border bg-card p-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
        <div className="min-w-0 space-y-1">
          <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
            <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${FRESH_DOT[summary.state]}`} />
            <span>{summary.label}</span>
            {refresh.updatedAt > 0 && <span className="text-xs font-normal text-muted-foreground">· última leitura {fmtDateTime(refresh.updatedAt)}</span>}
          </p>
          <p className="text-xs text-muted-foreground">
            {summary.responded.length ? `Responderam: ${summary.responded.join(", ")}.` : "Nenhuma fonte respondeu ainda."}
            {summary.failed.length ? ` Sem resposta: ${summary.failed.join(", ")} (resultados já obtidos foram mantidos).` : ""}
            {" "}Relê as fontes já coletadas; a coleta do Radar roda pelo agendamento dele. Ideias salvas nunca são apagadas.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            Automático
            <select aria-label="Atualização automática" value={refresh.autoMinutes} onChange={(e) => refresh.onAutoChange(Number(e.target.value))} className="h-10 rounded-md border border-border bg-background px-2 text-sm text-foreground">
              {refresh.autoOptions.map((m) => <option key={m} value={m}>{m ? `a cada ${m} min` : "desligado"}</option>)}
            </select>
          </label>
          <Button onClick={refresh.onRefresh} disabled={refresh.refreshing} className="min-h-10 gap-2 font-semibold">
            {refresh.refreshing ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}
            {refresh.refreshing ? "ATUALIZANDO…" : "ATUALIZAR OPORTUNIDADES"}
          </Button>
        </div>
      </section>
      <div role="tablist" aria-label="Exploração de oportunidades" className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
        {([
          ["catalogo", `Catálogo (${hybridCatalog.length})`, Sparkles],
          ["top5", "TOP 5 Prioritárias", Trophy],
          ["ganchos", `Ganchos (${SALES_HOOKS.length}) & Gerador`, Wand2],
          ["ideias", `Suas ideias (${ideas.length})`, Lightbulb],
        ] as const).map(([id, label, TabIcon]) => (
          <Button key={id} role="tab" aria-selected={tab === id} variant={tab === id ? "default" : "outline"} size="sm" onClick={() => setTab(id)} className="min-h-10 gap-2">
            <TabIcon className="size-4" />{label}
          </Button>
        ))}
        <div className="ml-auto flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild><Link to="/sazonalidade"><Lightbulb className="size-4" />Ideias sazonais</Link></Button>
          <Button variant="outline" size="sm" asChild><Link to="/fabrica"><Package className="size-4" />Fábrica</Link></Button>
        </div>
      </div>

      {tab === "catalogo" && (
        <div className="space-y-4">
          <p className="text-xs text-muted-foreground">
            Catálogo híbrido: combina registros <strong>OBSERVADO</strong> do Radar ({observedOffers.length}), ideias salvas ({ideas.length}) e modelos criativos do NINJA PROMAX. Sugestões de criação não comprovam vendas reais.
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex min-h-10 flex-1 items-center gap-2 rounded-md border border-border bg-card px-3 min-w-[220px]">
              <Search className="size-4 text-muted-foreground" />
              <input aria-label="Buscar no catálogo de oportunidades" placeholder="Buscar nicho, dor, desejo, formato ou público..." value={filters.query} onChange={(e) => updateFilter("query", e.target.value)} className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
            </label>
            <Button variant="outline" size="sm" onClick={() => setShowAdvanced((v) => !v)} className="min-h-10 gap-2">
              <Filter className="size-4" />{showAdvanced ? "Ocultar filtros" : "Filtros avançados"}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => { setFilters(EMPTY_CATALOG_FILTERS); setVisible(PAGE_STEP); }} className="min-h-10 gap-1.5">
              <RotateCcw className="size-4" />Limpar
            </Button>
          </div>

          <div className="flex flex-wrap gap-1.5" aria-label="Filtros rápidos">
            {QUICK_FILTERS.map((qf) => (
              <button key={qf.id} type="button" onClick={() => updateFilter("quick", filters.quick === qf.id ? "" : qf.id)} className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${filters.quick === qf.id ? "border-producer-idea bg-producer-idea/15 text-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground"}`}>
                {qf.label}
              </button>
            ))}
          </div>

          {showAdvanced && (
            <section aria-label="Central de filtros avançados" className="space-y-3 rounded-lg border border-border bg-card p-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <select aria-label="Filtrar por origem" className={sel} value={filters.origin} onChange={(e) => updateFilter("origin", e.target.value as CatalogFilters["origin"])}>
                  <option value="">Origem: todas</option>
                  <option value="OBSERVADO">OBSERVADO (fontes reais)</option>
                  <option value="HIPÓTESE">HIPÓTESE (inteligência / ideias)</option>
                  <option value="SUGESTÃO DE CRIAÇÃO">SUGESTÃO DE CRIAÇÃO (modelos)</option>
                </select>
                <select aria-label="Filtrar por categoria" className={sel} value={filters.category} onChange={(e) => updateFilter("category", e.target.value)}>
                  <option value="">Categoria: todas (20)</option>
                  {CATALOG_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <select aria-label="Filtrar por dor" className={sel} value={filters.pain} onChange={(e) => updateFilter("pain", e.target.value)}>
                  <option value="">Dor / problema: todos</option>
                  {PAIN_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
                <select aria-label="Filtrar por desejo" className={sel} value={filters.desire} onChange={(e) => updateFilter("desire", e.target.value)}>
                  <option value="">Desejo: todos</option>
                  {DESIRE_OPTIONS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                <select aria-label="Filtrar por estratégia comercial" className={sel} value={filters.strategy} onChange={(e) => updateFilter("strategy", e.target.value)}>
                  <option value="">Estratégia: todas</option>
                  {STRATEGY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <select aria-label="Filtrar por complexidade" className={sel} value={filters.complexity} onChange={(e) => updateFilter("complexity", e.target.value as CatalogFilters["complexity"])}>
                  <option value="">Complexidade: todas</option>
                  <option value="baixa">Baixa</option>
                  <option value="media">Média</option>
                  <option value="alta">Alta</option>
                </select>
                <select aria-label="Filtrar por país" className={sel} value={filters.country} onChange={(e) => updateFilter("country", e.target.value)}>
                  <option value="">País: todos</option>
                  <option value="BR">Brasil (BR)</option>
                  <option value="US">Estados Unidos (US)</option>
                  <option value="ES">Espanha / LATAM (ES)</option>
                </select>
                <select aria-label="Filtrar por faixa de preço" className={sel} value={filters.priceBand} onChange={(e) => updateFilter("priceBand", e.target.value as CatalogFilters["priceBand"])}>
                  <option value="">Faixa de preço: todas</option>
                  <option value="ate_47">Até R$ 47 (Low ticket)</option>
                  <option value="48_97">R$ 48 a R$ 97</option>
                  <option value="98_197">R$ 98 a R$ 197</option>
                  <option value="acima_197">Acima de R$ 197</option>
                  <option value="nao_observado">Preço não observado</option>
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                <input aria-label="Nome do filtro salvo" placeholder="Nome para salvar esta combinação..." value={presetName} onChange={(e) => setPresetName(e.target.value)} className="h-9 flex-1 min-w-[200px] rounded-md border border-border bg-background px-2.5 text-xs" />
                <Button size="sm" variant="outline" onClick={savePreset}><BookmarkPlus className="size-3.5" />Salvar filtro</Button>
                {presets.map((p) => (
                  <Button key={p.name} size="sm" variant="secondary" onClick={() => { setFilters(p.filters); setVisible(PAGE_STEP); }}>{p.name}</Button>
                ))}
              </div>
            </section>
          )}

          <p className="text-xs text-muted-foreground">Exibindo {shown.items.length} de {filteredCatalog.length} oportunidades.</p>

          {!shown.items.length ? (
            <div className="rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
              Nenhuma oportunidade corresponde a esta combinação de filtros. Se usou “Baixa concorrência observada”, o filtro exige evidência real de saturação no Radar.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {shown.items.map((item) => {
                const fresh = opportunityFreshness(item, refresh.updatedAt);
                return (
                <article key={item.id} className="flex min-w-0 flex-col rounded-lg border border-border bg-card p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className={`rounded border px-2 py-0.5 text-[10px] font-medium ${originBadgeClass(item.origin)}`}>{item.origin}</span>
                    <span className="text-[11px] text-muted-foreground">{item.country} · {item.strategy}</span>
                  </div>
                  <h3 className="break-words text-base font-semibold text-foreground">{item.title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{item.audience} ({item.ageRange}) · {item.format}</p>
                  <p className="mt-2 break-words text-sm text-foreground">{item.promiseDraft}</p>
                  <p className="mt-2 text-xs text-muted-foreground">Dor: {item.pain} · Desejo: {item.desire}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">Fonte: {item.sourceLabel}{item.alsoSeenIn?.length ? ` · também vista em ${item.alsoSeenIn.join(", ")}` : ""} · Complexidade: {item.complexity} ({item.creationTime})</p>
                  <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${FRESH_CLASS[fresh.state]}`}>{fresh.label}</span>
                    {item.observedAt ? <span>Última observação: {fmtDateTime(item.observedAt)}</span> : <span>Sem observação de fonte (modelo ou ideia)</span>}
                  </p>
                  <Button size="sm" variant="outline" disabled={savingOpportunityId === item.id} onClick={() => onSaveOpportunityAsIdea(item)} className="mt-4 min-h-10 w-full gap-1.5">
                    {savingOpportunityId === item.id ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                    {savingOpportunityId === item.id ? "Salvando ideia…" : "Salvar como ideia e produzir"}
                  </Button>
                </article>
                );
              })}
            </div>
          )}
          {shown.remaining > 0 && (
            <div className="flex justify-center">
              <Button variant="outline" onClick={() => setVisible(shown.nextVisible)} className="min-h-11 gap-2 font-semibold">
                <ChevronDown className="size-4" />VER OUTRAS OPORTUNIDADES ({shown.remaining} restantes)
              </Button>
            </div>
          )}
        </div>
      )}

      {tab === "top5" && (
        <section aria-label={TOP5_HEADING} className="space-y-4">
          <div className="rounded-lg border border-producer-idea/40 bg-producer-idea/5 p-4">
            <h3 className="text-base font-semibold text-foreground">{TOP5_HEADING}</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Ranking explicável calculado pelo motor do NINJA PROMAX. Não afirma que são as ofertas mais vendidas do mercado sem dados externos de vendas verificáveis.
            </p>
          </div>
          <div className="space-y-3">
            {top5.map((entry) => (
              <article key={entry.opportunity.id} className="rounded-lg border border-border bg-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-producer-idea/20 px-2 py-0.5 text-xs font-semibold text-producer-idea">#{entry.rank} LUGAR</span>
                      <span className={`rounded border px-2 py-0.5 text-[10px] font-medium ${originBadgeClass(entry.opportunity.origin)}`}>{entry.opportunity.origin}</span>
                      <span className="text-xs text-muted-foreground">Confiança: {entry.confidenceLabel}</span>
                    </div>
                    <h4 className="mt-2 text-lg font-semibold text-foreground">{entry.opportunity.title}</h4>
                  </div>
                  <div className="text-right">
                    <span className="block text-2xl font-bold text-foreground">{entry.score}<span className="text-xs font-normal text-muted-foreground">/100</span></span>
                    <span className="text-[11px] text-muted-foreground">Nota explicável</span>
                  </div>
                </div>
                <p className="mt-3 text-sm text-foreground">{entry.reason}</p>
                <div className="mt-3 grid gap-3 text-xs text-muted-foreground sm:grid-cols-2 lg:grid-cols-3">
                  <div><strong className="text-foreground">Fontes:</strong> {entry.sourcesUsed.join(", ")}</div>
                  <div><strong className="text-foreground">Concorrência:</strong> {entry.competitionLabel}</div>
                  <div><strong className="text-foreground">Produção:</strong> {entry.productionDifficulty}</div>
                  <div><strong className="text-foreground">Evidência observada:</strong> {entry.observedEvidence}</div>
                  <div><strong className="text-foreground">Estimativas:</strong> {entry.estimates}</div>
                  <div><strong className="text-foreground">Próxima ação:</strong> {entry.nextAction}</div>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
                  <span className="text-muted-foreground">Riscos: {entry.risks.join(" ")}</span>
                  <Button size="sm" variant="outline" disabled={savingOpportunityId === entry.opportunity.id} onClick={() => onSaveOpportunityAsIdea(entry.opportunity)}>
                    <Plus className="size-4" />Levar para Etapa 02
                  </Button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {tab === "ganchos" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="space-y-3 rounded-lg border border-border bg-card p-4">
            <h3 className="text-base font-semibold text-foreground">Biblioteca de ganchos comerciais ({SALES_HOOKS.length} categorias)</h3>
            <div className="flex flex-wrap gap-1.5">
              {SALES_HOOKS.map((h) => (
                <button key={h.id} type="button" onClick={() => setSelectedHookId(h.id)} className={`rounded-md border px-2.5 py-1 text-xs ${selectedHookId === h.id ? "border-producer-idea bg-producer-idea/15 text-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}>
                  {h.category}
                </button>
              ))}
            </div>
            {activeHook && (
              <div className="space-y-2 border-t border-border pt-3 text-xs">
                <p className="text-sm font-semibold text-foreground">{activeHook.name} <span className="font-normal text-muted-foreground">· {activeHook.category}</span></p>
                <p><strong className="text-foreground">Objetivo:</strong> {activeHook.goal}</p>
                <p><strong className="text-foreground">Público:</strong> {activeHook.audience} · <strong className="text-foreground">Problema:</strong> {activeHook.problem}</p>
                <p><strong className="text-foreground">Desejo:</strong> {activeHook.desire}</p>
                <p><strong className="text-foreground">Título:</strong> “{activeHook.titleExample}”</p>
                <p><strong className="text-foreground">Abertura de vídeo:</strong> “{activeHook.videoOpening}”</p>
                <p><strong className="text-foreground">Exemplo de anúncio:</strong> “{activeHook.adExample}”</p>
                <p><strong className="text-foreground">Promessa segura:</strong> {activeHook.safePromise}</p>
                <p><strong className="text-foreground">Objeções:</strong> {activeHook.objections.join("; ")}</p>
                <p className="text-amber-300"><strong>Riscos de comunicação enganosa:</strong> {activeHook.misleadingRisks.join("; ")}</p>
              </div>
            )}
          </section>

          <section className="space-y-3 rounded-lg border border-border bg-card p-4">
            <h3 className="text-base font-semibold text-foreground">Gerador de combinações originais</h3>
            <p className="text-xs text-muted-foreground">Combine PÚBLICO + DOR + DESEJO + SOLUÇÃO + FORMATO + DIFERENCIAL sem copiar anúncios de terceiros.</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <input aria-label="Público" placeholder="Público (ex.: autônomos)" value={combo.audience} onChange={(e) => setCombo({ ...combo, audience: e.target.value })} className={sel} />
              <input aria-label="Dor" placeholder="Dor (ex.: falta de organização)" value={combo.pain} onChange={(e) => setCombo({ ...combo, pain: e.target.value })} className={sel} />
              <input aria-label="Desejo" placeholder="Desejo (ex.: controlar a semana)" value={combo.desire} onChange={(e) => setCombo({ ...combo, desire: e.target.value })} className={sel} />
              <input aria-label="Solução" placeholder="Solução (ex.: roteiro de 15 min)" value={combo.solution} onChange={(e) => setCombo({ ...combo, solution: e.target.value })} className={sel} />
              <input aria-label="Formato" placeholder="Formato (ex.: Checklist + guia)" value={combo.format} onChange={(e) => setCombo({ ...combo, format: e.target.value })} className={sel} />
              <input aria-label="Diferencial" placeholder="Diferencial (opcional)" value={combo.differential} onChange={(e) => setCombo({ ...combo, differential: e.target.value })} className={sel} />
            </div>
            {comboResult.ok ? (
              <div className="space-y-1.5 rounded-md border border-border bg-background p-3 text-xs">
                <p><strong className="text-foreground">Título original:</strong> {comboResult.headline}</p>
                <p><strong className="text-foreground">Abertura de vídeo:</strong> {comboResult.videoHook}</p>
                <p><strong className="text-foreground">Promessa segura:</strong> {comboResult.safePromise}</p>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">{comboResult.blockedReason}</p>
            )}
          </section>
        </div>
      )}

      {tab === "ideias" && (
        <div className="space-y-4">
          <label className="flex min-h-11 w-full items-center gap-2 rounded-md border border-border bg-card px-3 sm:max-w-md">
            <Search className="size-4 text-muted-foreground" />
            <input aria-label="Buscar ideia salva" placeholder="Buscar ideia ou público" value={ideaSearch} onChange={(e) => setIdeaSearch(e.target.value)} className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
          </label>
          {!filteredIdeas.length ? (
            <div className="border-y border-dashed border-border py-12 text-center">
              <Lightbulb className="mx-auto mb-3 size-8 text-producer-idea" />
              <p className="text-muted-foreground">{ideaSearch ? "Nenhuma ideia encontrada." : "Nenhuma ideia salva ainda — escolha uma oportunidade no Catálogo 500+ ou no TOP 5."}</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredIdeas.map((idea) => (
                <article key={idea.id} className="flex min-w-0 flex-col rounded-lg border border-border bg-card p-5 transition-colors hover:border-producer-idea/50">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <Lightbulb className="size-5 text-producer-idea" />
                    <span className="text-xs text-muted-foreground">{idea.seal === "HIPOTESE_IA" ? "HIPÓTESE DA IA" : idea.seal} · fonte: ideia salva</span>
                  </div>
                  <h3 className="break-words text-lg font-semibold">{idea.title}</h3>
                  <p className="mt-3 text-sm text-muted-foreground">{idea.audience}</p>
                  <p className="mt-2 break-words text-sm text-foreground">{idea.promise}</p>
                  <p className="mt-4 text-xs text-muted-foreground">{idea.delivery_format}</p>
                  <Button disabled={Boolean(generatingIdeaId)} onClick={() => onGenerateOffer(idea.id)} className="mt-6 min-h-11 w-full bg-producer-idea text-background hover:bg-producer-idea/90">
                    {generatingIdeaId === idea.id ? <Loader2 className="animate-spin" /> : <Sparkles />}
                    {generatingIdeaId === idea.id ? "Montando oferta…" : "Gerar oferta"}
                    <ArrowRight />
                  </Button>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}