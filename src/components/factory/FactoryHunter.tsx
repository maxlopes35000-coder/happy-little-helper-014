import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Search, ShieldAlert, Plus, ExternalLink, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { huntProducts, importCandidates, type HuntResult, type CandidateInput } from "@/lib/product-factory.functions";
import { factoryKey, useResearchJobs } from "@/lib/product-factory-data";
import { PRODUCT_SOURCES, sourceForUrl } from "@/services/product-sources";
import { Field, KindTag, Panel, btn, btnPrimary, input } from "./factory-ui";
import { toCents } from "./factory-format";
import { supabase } from "@/integrations/supabase/client";
import { classifyPublicSignal } from "@/services/public-signal-classifier";
import { buildBaseOpportunityCatalog, type CatalogOpportunity } from "@/services/producer-catalog";

const FORMATS = ["ebook", "pdf", "curso", "minicurso", "aula", "template", "planilha", "checklist", "kit", "guia", "apostila", "fisico", "outro"] as const;

export function FactoryHunter({ projectId }: { projectId: string }) {
  const qc = useQueryClient();
  const hunt = useServerFn(huntProducts);
  const importFn = useServerFn(importCandidates);
  const jobs = useResearchJobs(projectId);
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("BR");
  const [useAds, setUseAds] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<HuntResult | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [modelLimit, setModelLimit] = useState(12);
  const recentSignals = useQuery({
    queryKey: ["factory-recent-public-signals", projectId, "BR"],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
      const { data, error } = await supabase.from("radar_signals")
        .select("term,country_code,signal_type,collected_at,methodology,source_url")
        .eq("country_code", "BR").eq("source_type", "observado")
        .in("signal_type", ["busca", "interesse"]).gte("collected_at", since)
        .order("collected_at", { ascending: false }).limit(1500);
      if (error) throw error;
      const groups = new Map<string, { term: string; category: string; count: number; latest: string; source: string; source_url: string | null }>();
      for (const row of data ?? []) {
        const term = String(row.term ?? "").trim();
        if (!term) continue;
        const category = classifyPublicSignal(term);
        if (!category) continue;
        const key = term.toLocaleLowerCase("pt-BR");
        const prev = groups.get(key);
        if (!prev) groups.set(key, { term, category, count: 1, latest: row.collected_at, source: row.methodology ?? "Fonte pública", source_url: row.source_url ?? null });
        else {
          prev.count += 1;
          if (Date.parse(row.collected_at) > Date.parse(prev.latest)) {
            prev.latest = row.collected_at;
            prev.source = row.methodology ?? prev.source;
            prev.source_url = row.source_url ?? prev.source_url;
          }
        }
      }
      return [...groups.values()].sort((a, b) => b.count - a.count || b.latest.localeCompare(a.latest)).slice(0, 12);
    },
  });


  const baseModels = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("pt-BR");
    const candidates = buildBaseOpportunityCatalog().filter((item) => {
      if (!needle) return true;
      return `${item.title} ${item.audience} ${item.pain} ${item.desire} ${item.promiseDraft} ${item.category}`.toLocaleLowerCase("pt-BR").includes(needle);
    });
    const seen = new Set<string>();
    return candidates.filter((item) => {
      if (seen.has(item.category)) return false;
      seen.add(item.category);
      return true;
    });
  }, [query]);

  async function saveBaseModel(item: CatalogOpportunity) {
    setBusy(true);
    try {
      const format = FORMATS.find((candidate) => item.format.toLocaleLowerCase("pt-BR").includes(candidate)) ?? (item.productKind === "fisico_afiliado" ? "fisico" : "outro");
      const description = [
        "HIPÓTESE DE CRIAÇÃO — modelo original sugerido pelo catálogo criativo NINJA PROMAX.",
        `Público sugerido: ${item.audience}.`,
        `Dor a investigar: ${item.pain}.`,
        `Desejo: ${item.desire}.`,
        `Promessa preliminar: ${item.promiseDraft}.`,
        "Não há comprovação de vendas, procura paga, preço de mercado ou direito de revenda. Validar no Radar e revisar antes de produzir.",
      ].join("\n");
      const saved = await importFn({ data: { projectId, jobId: null, rows: [{
        title: item.title, category: item.category, niche: item.audience.slice(0, 120), audience: item.audience,
        description, country: item.country, language: item.language,
        product_kind: item.productKind === "fisico_afiliado" ? "fisico" : "digital",
        format: format as CandidateInput["format"], source_id: "ia_hipotese",
        notes: "Sugestão de criação, não produto observado. Direitos desconhecidos até verificação.",
      }] } });
      if (saved.status !== "ok") { toast.error(saved.message); return; }
      toast.success(saved.imported ? "Hipótese adicionada à Fábrica. Direitos permanecem desconhecidos." : "Esse modelo já estava cadastrado.");
      qc.invalidateQueries({ queryKey: factoryKey(projectId) });
    } catch { toast.error("Não foi possível salvar o modelo."); } finally { setBusy(false); }
  }

  async function run(searchTerm = query) {
    setBusy(true);
    try {
      const r = await hunt({ data: { projectId, query: searchTerm, country: country.trim() ? country.trim().toUpperCase() : null, useGoogleAds: useAds } });
      if (r.status !== "ok") { toast.error(r.message); return; }
      setResult(r);
      setPicked(new Set(r.proposals.filter((p) => !p.duplicate).map((p) => p.key)));
      qc.invalidateQueries({ queryKey: factoryKey(projectId) });
    } catch { toast.error("A busca falhou. Tente de novo."); } finally { setBusy(false); }
  }

  async function importPicked() {
    if (!result) return;
    const rows: CandidateInput[] = result.proposals.filter((p) => picked.has(p.key)).map((p) => ({ title: p.title.slice(0, 200), category: p.category?.slice(0, 80) ?? null, niche: result.query.slice(0, 120), description: p.detail.slice(0, 4000), country: p.country, product_kind: "digital", format: p.format as CandidateInput["format"], source_id: p.source_id, source_url: p.source_url, collected_at: p.collected_at, radar_offer_id: p.radar_offer_id }));
    if (!rows.length) return;
    setBusy(true);
    try {
      const r = await importFn({ data: { projectId, jobId: result.jobId, rows } });
      if (r.status !== "ok") { toast.error(r.message); return; }
      toast.success(`${r.imported} importado(s), ${r.duplicates} duplicado(s) ignorado(s). Todos começam com direitos desconhecidos.`);
      setResult(null);
      qc.invalidateQueries({ queryKey: factoryKey(projectId) });
    } catch { toast.error("Não foi possível importar."); } finally { setBusy(false); }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-4">
        <Panel title="Sinais reais recentes do Radar — Brasil">
          <p className="mb-3 text-xs text-slate-400">Termos coletados de fontes públicas nos últimos 30 dias. São sinais de interesse para investigar — não são produtos, vendas ou faturamento comprovados.</p>
          {recentSignals.isLoading ? <p className="text-sm text-slate-500">Lendo sinais públicos…</p>
            : recentSignals.isError ? <p className="text-sm text-orange-300">Não foi possível ler os sinais do Radar. Verifique a conexão e as permissões da fonte.</p>
              : !recentSignals.data?.length ? <p className="text-sm text-slate-500">Nenhum sinal público recente disponível nesta consulta.</p>
                : <div className="grid gap-2 sm:grid-cols-2">
                  {recentSignals.data.map((item) => (
                    <div key={item.term} className="rounded-lg border border-white/10 p-3">
                      <div className="flex items-start gap-2">
                        <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                        <div className="min-w-0 flex-1">
                          <p className="break-words text-sm font-medium text-white">{item.term}</p>
                          <p className="mt-1 text-[11px] text-emerald-200">{item.category}</p>
                          <p className="mt-1 text-[11px] text-slate-400">{item.count} registro(s) · {item.source} · {new Date(item.latest).toLocaleDateString("pt-BR")}</p>
                          {item.source_url ? <a href={item.source_url} target="_blank" rel="noopener noreferrer nofollow" className="mt-1 inline-block text-[11px] text-sky-300 underline">Abrir origem</a> : null}
                        </div>
                      </div>
                      <button className={`${btn} mt-2 w-full justify-center`} disabled={busy} onClick={() => { setQuery(item.term); void run(item.term); }}>Investigar este sinal</button>
                    </div>
                  ))}
                </div>}
        </Panel>

        <Panel title={`Modelos de produto para começar — ${buildBaseOpportunityCatalog().length} modelos criativos`}>
          <p className="mb-3 text-xs text-slate-400">Sugestões originais para desenvolver. São HIPÓTESES de produto, não ofertas à venda nem produtos com vendas comprovadas. Use o campo Tema, nicho ou problema logo abaixo para filtrar por nicho, dor ou público.</p>
          {!baseModels.length ? <p className="text-sm text-slate-500">Nenhum modelo combina com esse termo. Apague a busca para ver todas as categorias.</p> : (
            <div className="grid gap-2 sm:grid-cols-2">
              {baseModels.slice(0, modelLimit).map((item) => (
                <article key={item.id} className="rounded-lg border border-amber-400/20 bg-amber-400/5 p-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="rounded border border-amber-400/30 px-2 py-0.5 text-[10px] text-amber-200">HIPÓTESE</span>
                    <span className="text-[10px] text-slate-500">{item.country} · {item.category}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                  <p className="mt-1 text-xs text-slate-400">{item.audience}</p>
                  <p className="mt-2 text-xs text-slate-300">{item.promiseDraft}</p>
                  <p className="mt-2 text-[11px] text-slate-500">Dor: {item.pain} · Formato: {item.format}</p>
                  <button className={`${btn} mt-3 w-full justify-center`} disabled={busy} onClick={() => void saveBaseModel(item)}><Plus className="h-3.5 w-3.5" /> Adicionar hipótese à Fábrica</button>
                </article>
              ))}
            </div>
          )}
          {baseModels.length > modelLimit ? <button className={`${btn} mt-3 w-full justify-center`} onClick={() => setModelLimit((n) => n + 12)}>Mostrar mais modelos ({baseModels.length - modelLimit} restantes nesta busca)</button> : null}
        </Panel>
        <Panel title="Buscar oportunidades">
          <div className="grid gap-3 sm:grid-cols-[1fr_90px]">
            <Field label="Tema, nicho ou problema"><input className={input} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ex.: planilha de orçamento familiar" maxLength={120} /></Field>
            <Field label="País"><input className={input} value={country} onChange={(e) => setCountry(e.target.value.slice(0, 2))} placeholder="BR" /></Field>
          </div>
          <label className="mt-3 flex items-center gap-2 text-sm text-slate-300"><input type="checkbox" checked={useAds} onChange={(e) => setUseAds(e.target.checked)} /> Consultar também o Planejador do Google Ads (só leitura, sem gasto)</label>
          <button className={`${btnPrimary} mt-3`} disabled={busy || query.trim().length < 2} onClick={() => void run()}><Search className="h-4 w-4" /> {busy ? "Buscando…" : "Buscar"}</button>
          <p className="mt-2 text-xs text-slate-500">A busca lê só o que já existe no app (ofertas do Radar, oportunidades e sinais oficiais) e, se marcado, o Google Ads. Nada é baixado de sites de terceiros.</p>
        </Panel>

        {result ? (
          <Panel title={`Resultado — ${result.proposals.length} encontrado(s)`} right={<button className={btnPrimary} disabled={busy || !picked.size} onClick={importPicked}>Importar {picked.size} selecionado(s)</button>}>
            <p className="mb-3 text-xs text-slate-500">{result.method}</p>
            {result.errors.length ? <ul className="mb-3 space-y-1 text-xs text-orange-300">{result.errors.map((e) => <li key={e}>• {e}</li>)}</ul> : null}
            <div className="mb-4 grid gap-2 sm:grid-cols-2">
              <div className="rounded-lg border border-white/10 p-3 text-sm">
                <div className="flex items-center gap-2 text-slate-300"><KindTag kind={result.demand.radarSignals ? "observado" : "indisponivel"} /> Sinais do Radar (30 dias)</div>
                <p className="mt-1 text-slate-400">{result.demand.radarSignals} sinal(is) · países: {result.demand.countries.join(", ") || "—"}</p>
              </div>
              <div className="rounded-lg border border-white/10 p-3 text-sm">
                <div className="flex items-center gap-2 text-slate-300"><KindTag kind={result.demand.google.status === "ok" ? "observado" : "indisponivel"} /> Google Ads</div>
                {result.demand.google.status === "ok" ? result.demand.google.rows?.map((r) => (
                  <p key={r.term} className="mt-1 text-slate-400">“{r.term}”: {r.avgMonthlySearches ?? "—"} buscas/mês · tendência {r.trend ?? "—"} · concorrência {r.competition ?? "—"}{r.lowBid != null ? ` · lance estimado ${result.demand.google.currency} ${r.lowBid.toFixed(2)}–${r.highBid?.toFixed(2)}` : ""}</p>
                )) : <p className="mt-1 text-slate-500">{result.demand.google.message ?? "Não consultado."}</p>}
              </div>
            </div>
            {result.proposals.length === 0 ? <p className="text-sm text-slate-500">Nenhuma oferta ou oportunidade sua tem esse termo. Você pode cadastrar manualmente ao lado ou criar um produto original na aba Criar.</p> : (
              <ul className="divide-y divide-white/5">
                {result.proposals.map((p) => (
                  <li key={p.key} className="flex items-start gap-3 py-2">
                    <input type="checkbox" className="mt-1" disabled={p.duplicate} checked={picked.has(p.key)} onChange={(e) => { const n = new Set(picked); if (e.target.checked) n.add(p.key); else n.delete(p.key); setPicked(n); }} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-white">{p.title}</p>
                      <p className="text-xs text-slate-500">{p.detail}{p.country ? ` · ${p.country}` : ""}{p.duplicate ? " · já está nos candidatos" : ""}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        ) : null}

        <ManualAdd projectId={projectId} />
      </div>

      <div className="space-y-4">
        <Panel title="Fontes e o que cada uma prova">
          <ul className="space-y-3">
            {PRODUCT_SOURCES.map((s) => (
              <li key={s.id} className="text-sm">
                <div className="flex items-center gap-2"><span className="text-white">{s.name}</span><span className={`rounded px-1.5 py-0.5 text-[10px] uppercase tracking-wider ${s.mode === "bloqueada" ? "bg-orange-500/15 text-orange-300" : s.mode === "automatica" ? "bg-emerald-500/10 text-emerald-300" : "bg-white/5 text-slate-400"}`}>{s.mode === "bloqueada" ? "coleta bloqueada" : s.mode}</span></div>
                <p className="text-xs text-slate-400">Prova: {s.proves} · Não prova: {s.limits}</p>
                {s.baseUrl ? (
                  <div className="mt-2 space-y-1">
                    <Button asChild variant="outline" size="sm">
                      <a href={s.baseUrl} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${s.name} em nova aba`}>
                        <ExternalLink aria-hidden="true" /> Abrir {s.name}
                      </a>
                    </Button>
                    <p className="break-all text-xs text-muted-foreground">MANUAL · Fonte: {s.baseUrl}</p>
                    <p className="text-xs text-muted-foreground">Site externo · direitos de uso e revenda não verificados.</p>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Histórico de buscas">
          {jobs.isLoading ? <p className="text-sm text-slate-500">Carregando…</p> : jobs.isError ? <p className="text-sm text-orange-300">Não foi possível ler o histórico (não verificado).</p> : !jobs.data?.length ? <p className="text-sm text-slate-500">Nenhuma busca ainda.</p> : (
            <ul className="space-y-2 text-xs">
              {jobs.data.map((j) => (
                <li key={j.id} className="rounded-lg border border-white/5 p-2">
                  <p className="text-sm text-white">“{j.query}” {j.country ? `· ${j.country}` : ""}</p>
                  <p className="text-slate-500">{new Date(j.created_at).toLocaleString("pt-BR")} · fontes: {j.sources.join(", ")}</p>
                  <p className="text-slate-400">{j.found} encontrado(s) · {j.imported} importado(s) · {j.duplicates} duplicado(s) · {j.blocked_rights} bloqueado(s) por direitos{j.errors.length ? ` · ${j.errors.length} erro(s)` : ""}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

function ManualAdd({ projectId }: { projectId: string }) {
  const qc = useQueryClient();
  const importFn = useServerFn(importCandidates);
  const [f, setF] = useState({ title: "", url: "", niche: "", audience: "", description: "", format: "ebook" as (typeof FORMATS)[number], kind: "digital" as "digital" | "fisico", price: "", currency: "BRL", model: "", country: "", language: "pt-BR" });
  const [busy, setBusy] = useState(false);
  const src = f.url.trim() ? sourceForUrl(f.url.trim()) : "manual";
  async function save() {
    if (f.url.trim() && !/^https?:\/\//i.test(f.url.trim())) { toast.error("O endereço precisa começar com http:// ou https://"); return; }
    setBusy(true);
    try {
      const r = await importFn({ data: { projectId, jobId: null, rows: [{ title: f.title.trim(), source_id: f.url.trim() ? "url_manual" : "manual", source_url: f.url.trim() || null, niche: f.niche || null, audience: f.audience || null, description: f.description || null, format: f.format, product_kind: f.kind, observed_price_cents: toCents(f.price), currency: f.price.trim() ? f.currency.toUpperCase() : null, distribution_model: f.model || null, country: f.country.trim() ? f.country.toUpperCase() : null, language: f.language || null }] } });
      if (r.status !== "ok") { toast.error(r.message); return; }
      toast.success(r.imported ? "Candidato salvo com direitos desconhecidos." : "Esse candidato já existe.");
      setF({ ...f, title: "", url: "", description: "", price: "" });
      qc.invalidateQueries({ queryKey: factoryKey(projectId) });
    } catch { toast.error("Não foi possível salvar."); } finally { setBusy(false); }
  }
  return (
    <Panel title="Cadastrar manualmente (endereço que você viu)">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Título"><input className={input} value={f.title} maxLength={200} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Endereço da página (opcional)" hint={src === "drive_de_pobre" ? "Fonte com coleta bloqueada: fica só como referência, direitos desconhecidos." : undefined}><input className={input} value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} placeholder="https://" /></Field>
        <Field label="Nicho"><input className={input} value={f.niche} maxLength={120} onChange={(e) => setF({ ...f, niche: e.target.value })} /></Field>
        <Field label="Público"><input className={input} value={f.audience} maxLength={500} onChange={(e) => setF({ ...f, audience: e.target.value })} /></Field>
        <Field label="Formato"><select className={input} value={f.format} onChange={(e) => setF({ ...f, format: e.target.value as (typeof FORMATS)[number] })}>{FORMATS.map((x) => <option key={x} value={x}>{x}</option>)}</select></Field>
        <Field label="Tipo"><select className={input} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as "digital" | "fisico" })}><option value="digital">Digital</option><option value="fisico">Físico</option></select></Field>
        <Field label="Preço que você viu (opcional)"><input className={input} value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} placeholder="47,00" /></Field>
        <Field label="Moeda"><input className={input} value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value.toUpperCase().slice(0, 3) })} /></Field>
        <Field label="Modelo de distribuição"><input className={input} value={f.model} maxLength={120} onChange={(e) => setF({ ...f, model: e.target.value })} placeholder="ex.: venda única, afiliação" /></Field>
        <Field label="País / idioma"><div className="flex gap-2"><input className={input} value={f.country} placeholder="BR" onChange={(e) => setF({ ...f, country: e.target.value.slice(0, 2) })} /><input className={input} value={f.language} onChange={(e) => setF({ ...f, language: e.target.value })} /></div></Field>
      </div>
      <Field label="Descrição (o que você viu)"><textarea className={`${input} min-h-20`} value={f.description} maxLength={4000} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
      <button className={`${btn} mt-3`} disabled={busy || f.title.trim().length < 2} onClick={save}><Plus className="h-4 w-4" /> Salvar candidato</button>
    </Panel>
  );
}
