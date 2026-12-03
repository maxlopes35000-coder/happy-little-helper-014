import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Clapperboard, FileText, Lightbulb, Loader2, Package, Layers } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { ProducerOpportunityHub } from "@/components/producer/ProducerOpportunityHub";
import { ExaResearchPanel } from "@/components/intelligence/ExaResearchPanel";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentProject } from "@/lib/ninja-data";
import { buildOfferPlan } from "@/lib/offer-plans.functions";
import type { CatalogOpportunity, ObservedRadarOfferRow } from "@/services/producer-catalog";
import { refreshSummary, type SourceReading } from "@/services/opportunity-freshness";
import { OfferEditor } from "./oferta.$id";
import { DeliverableEditor } from "./entregavel.$id";
import { CreativesEditor } from "./criativos-teste.$id";

const TITLE = "Ninja Produtora — NINJA PROMAX";
const DESCRIPTION = "Escolha uma ideia e monte sua oferta, entregável, criativos e página de vendas na mesma sessão.";
export const Route = createFileRoute("/ninja-produtora")({
  head: () => ({ meta: [{ title: TITLE }, { name: "description", content: DESCRIPTION }, { property: "og:title", content: TITLE }, { property: "og:description", content: DESCRIPTION }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

const AUTO_KEY = "ninja_producer_auto_refresh_min";
const AUTO_OPTIONS = [0, 15, 60];

const stages = [
  { title: "Achar oferta", icon: Lightbulb, color: "text-producer-idea", active: "border-producer-idea bg-producer-idea/10", action: "bg-producer-idea text-background hover:bg-producer-idea/90" },
  { title: "Montar oferta", icon: Layers, color: "text-producer-offer", active: "border-producer-offer bg-producer-offer/10", action: "bg-producer-offer text-background hover:bg-producer-offer/90" },
  { title: "Entregável", icon: Package, color: "text-producer-kit", active: "border-producer-kit bg-producer-kit/10", action: "bg-producer-kit text-background hover:bg-producer-kit/90" },
  { title: "Criativos", icon: Clapperboard, color: "text-producer-creative", active: "border-producer-creative bg-producer-creative/10", action: "bg-producer-creative text-background hover:bg-producer-creative/90" },
  { title: "Página de vendas", icon: FileText, color: "text-producer-page", active: "border-producer-page bg-producer-page/10", action: "bg-producer-page text-background hover:bg-producer-page/90" },
];

function Page() {
  const project = useCurrentProject(); const pid = project.data?.projectId;
  const qc = useQueryClient(); const build = useServerFn(buildOfferPlan);
  const [selected, setSelected] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [savingOppId, setSavingOppId] = useState<string | null>(null);
  const [autoMinutes, setAutoMinutes] = useState(0);
  useEffect(() => {
    try { const v = Number(localStorage.getItem(AUTO_KEY)); if (AUTO_OPTIONS.includes(v)) setAutoMinutes(v); } catch { /* ignore */ }
  }, []);
  useEffect(() => { setSelected(null); setStep(0); }, [pid]);
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [step]);
  const q = useQuery({ queryKey: ["producer", pid], enabled: Boolean(pid), queryFn: async () => {
    if (!pid) throw new Error("Escolha um projeto.");
    const [plans, ideas, radar] = await Promise.all([
      supabase.from("offer_plans").select("id, name, version, idea_id").eq("project_id", pid).order("updated_at", { ascending: false }).limit(200),
      supabase.from("offer_ideas").select("id, title, audience, promise, delivery_format, seal, status").eq("project_id", pid).in("status", ["nova", "aprovada", "oferta", "produzindo", "pronta"]).order("created_at", { ascending: false }).limit(200),
      supabase.from("market_radar_offers").select("id, offer_name, category, country_code, source, source_url, last_seen_at, saturation_label, active_distinct_ads, offer_type, analysis_summary").eq("project_id", pid).order("last_seen_at", { ascending: false }).limit(100),
    ]);
    if (plans.error || ideas.error) throw plans.error || ideas.error;
    // A failed Radar read is reported as a failed source, never as "no opportunities".
    const sources: SourceReading[] = [
      { id: "ideas", label: "Ideias salvas", ok: true, rows: ideas.data?.length ?? 0 },
      { id: "radar", label: "Radar de Mercado", ok: !radar.error, rows: radar.data?.length ?? 0 },
    ];
    return { plans: plans.data ?? [], ideas: ideas.data ?? [], observedOffers: (radar.data ?? []) as ObservedRadarOfferRow[], sources };
  }, refetchInterval: autoMinutes ? autoMinutes * 60_000 : false });
  const refreshOpportunities = async () => {
    const r = await q.refetch();
    if (r.error || !r.data) { toast.error("Falha na consulta: não foi possível reler as oportunidades."); return; }
    const sum = refreshSummary(r.data.sources);
    if (sum.state === "ATUALIZADO") toast.success(`Oportunidades atualizadas. Fontes que responderam: ${sum.responded.join(", ")}.`);
    else toast.warning(`${sum.label}: ${sum.failed.join(", ")} não respondeu. Resultados já obtidos foram mantidos.`);
  };
  const changeAuto = (minutes: number) => {
    setAutoMinutes(minutes);
    try { localStorage.setItem(AUTO_KEY, String(minutes)); } catch { /* ignore */ }
  };
  const offer = q.data?.plans.find(p => p.id === selected);
  const generate = useMutation({ mutationFn: async (ideaId: string) => {
    if (!pid) throw new Error("Escolha um projeto.");
    return build({ data: { projectId: pid, ideaId } });
  }, onSuccess: async r => {
    if (r.status !== "ok") { toast.error(r.message); return; }
    await qc.invalidateQueries({ queryKey: ["producer", pid] });
    setSelected(r.planId); setStep(1);
    toast(r.mode === "molde" ? "Oferta em molde: preencha os campos vazios." : "Oferta carregada. Revise as hipóteses antes de avançar.");
  }, onError: () => toast.error("Não foi possível gerar a oferta. Tente novamente.") });
  const saveOpportunityAsIdea = async (item: CatalogOpportunity) => {
    if (!pid) { toast.error("Escolha um projeto."); return; }
    setSavingOppId(item.id);
    try {
      const priceMin = item.priceBand === "ate_47" ? 1900 : item.priceBand === "48_97" ? 4900 : item.priceBand === "98_197" ? 9900 : 19700;
      const priceMax = item.priceBand === "ate_47" ? 4700 : item.priceBand === "48_97" ? 9700 : item.priceBand === "98_197" ? 19700 : 49700;
      const { data, error } = await supabase.from("offer_ideas").insert({
        project_id: pid,
        workspace_id: "00000000-0000-0000-0000-000000000000",
        date_key: item.isSeasonal ? "sazonal" : "evergreen",
        date_label: item.isSeasonal ? "Sazonal" : "Evergreen",
        title: item.title.slice(0, 120),
        audience: `${item.audience} (${item.ageRange})`.slice(0, 160),
        audience_type: "misto",
        promise: item.promiseDraft.slice(0, 300),
        delivery_format: item.format.slice(0, 120),
        price_min_cents: priceMin,
        price_max_cents: priceMax,
        why_now: `${item.origin} · ${item.sourceLabel}`.slice(0, 240),
        saturation: item.competition === "baixa" || item.competition === "alta" ? item.competition : "media",
        tags: [item.category, item.strategy, item.country].slice(0, 5),
        seal: "MOLDE",
        status: "nova",
      }).select("id").single();
      if (error || !data) { toast.error("Não foi possível salvar a ideia (confira sua permissão)."); return; }
      await qc.invalidateQueries({ queryKey: ["producer", pid] });
      toast.success("Oportunidade salva como ideia. Montando rascunho da oferta…");
      generate.mutate(data.id);
    } finally { setSavingOppId(null); }
  };
  const current = stages[step] ?? stages[0]; const Icon = current?.icon ?? Lightbulb;

  return <AppShell><div className="mx-auto max-w-7xl space-y-7 pb-10">
    <header className="flex flex-wrap items-start justify-between gap-5 border-b border-border pb-6">
      <div><div className="mb-3 flex items-center gap-2 text-xs font-medium text-muted-foreground"><Clapperboard className="size-4 text-producer-idea" />ESTÚDIO DE PRODUÇÃO</div>
        <h1 className="text-3xl font-semibold text-foreground sm:text-4xl">Ninja Produtora</h1>
        <p className="mt-2 text-sm text-muted-foreground">Uma oferta. Cinco etapas. Sua produção.</p></div>
      <div className="min-w-0 max-w-full border-l-2 border-producer-offer pl-4"><p className="text-xs text-muted-foreground">OFERTA EM PRODUÇÃO</p><p className="mt-1 max-w-md break-words text-sm font-semibold text-foreground">{offer?.name ?? "Nenhuma selecionada"}</p>{offer && <p className="mt-1 text-xs text-muted-foreground">v{offer.version} · rascunho privado</p>}</div>
    </header>
    <nav aria-label="Etapas da produção" className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      {stages.map((s, i) => <Button key={s.title} variant="outline" disabled={i > 0 && (!offer || generate.isPending)} aria-current={step === i ? "step" : undefined} onClick={() => setStep(i)} className={`h-auto min-h-20 justify-start gap-3 whitespace-normal p-3 text-left ${step === i ? s.active : "border-border bg-card"}`}><s.icon className={`shrink-0 ${s.color}`} /><span><span className="block text-xs text-muted-foreground">ETAPA 0{i + 1}</span><span className="mt-1 block text-sm">{s.title}</span></span></Button>)}
    </nav>
    {project.isLoading || q.isLoading ? <p role="status" className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" />Carregando produção…</p> : !pid ? <p className="text-muted-foreground">Escolha um projeto para começar.</p> : q.error ? <div role="alert"><p className="text-destructive">Não foi possível ler suas ideias e ofertas.</p><Button variant="outline" onClick={() => q.refetch()}>Tentar novamente</Button></div> : <>
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="flex items-center gap-3 text-xl font-semibold"><Icon className={`size-5 ${current?.color}`} />{current?.title}</h2>
        {step === 0 && Boolean(q.data?.plans.length) && <select aria-label="Retomar oferta" value={selected ?? ""} onChange={e => { setSelected(e.target.value || null); if (e.target.value) setStep(1); }} className="h-11 w-full max-w-sm rounded-md border border-border bg-background px-3 text-sm"><option value="">Retomar uma oferta existente</option>{q.data?.plans.map(p => <option key={p.id} value={p.id}>{p.name} · v{p.version}</option>)}</select>}
      </div>
      {step === 0 && (
        <div className="space-y-6">
          <ProducerOpportunityHub
            projectId={pid}
            ideas={q.data?.ideas ?? []}
            observedOffers={q.data?.observedOffers ?? []}
            generatingIdeaId={generate.isPending ? (generate.variables ?? null) : null}
            savingOpportunityId={savingOppId}
            onGenerateOffer={(ideaId) => generate.mutate(ideaId)}
            onSaveOpportunityAsIdea={(item) => void saveOpportunityAsIdea(item)}
            refresh={{
              sources: q.data?.sources ?? [],
              updatedAt: q.dataUpdatedAt,
              refreshing: q.isFetching,
              onRefresh: () => void refreshOpportunities(),
              autoMinutes,
              autoOptions: AUTO_OPTIONS,
              onAutoChange: changeAuto,
            }}
          />
          <ExaResearchPanel mode="produtora" />
        </div>
      )}
      {offer && <div hidden={step !== 1}><OfferEditor key={offer.id} id={offer.id} embedded /></div>}
      {offer && <div hidden={step !== 2}><p className="mb-4 border-l-2 border-producer-kit pl-3 text-sm text-muted-foreground">Rascunho baseado na oferta. Revise e complete o conteúdo; ele não comprova um produto pronto.</p><DeliverableEditor key={offer.id} id={offer.id} embedded /></div>}
      {offer && <div hidden={step !== 3}><CreativesEditor key={offer.id} id={offer.id} embedded /></div>}
      {offer && <div hidden={step !== 4}><OfferEditor key={offer.id} id={offer.id} embedded pageOnly /></div>}
      {offer && step > 0 && <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5"><Button variant="outline" onClick={() => setStep(step - 1)}><ArrowLeft />Voltar</Button>{step < 4 && <Button onClick={() => setStep(step + 1)} className={`min-h-11 ${stages[step + 1]?.action}`}>Avançar: {stages[step + 1]?.title}<ArrowRight /></Button>}</footer>}
    </>}
  </div></AppShell>;
}