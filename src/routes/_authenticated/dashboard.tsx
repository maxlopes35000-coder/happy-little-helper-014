import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Activity, AlertTriangle, ArrowRight, BrainCircuit, CheckCircle2, Database, Funnel, Play, Radar, RefreshCw, ShieldCheck, Target, TrendingUp, Zap } from "lucide-react";
import { AppShell } from "../../components/layout/AppShell";
import { CommandPalette } from "../../components/ui/CommandPalette";
import { PageHeader } from "../../components/ui/PageHeader";
import { PlatformExpansion } from "../../components/modules/PlatformExpansion";
import { commandCenterService } from "../../services/command-center-service";
import { formatMoney, useCurrentProject, useLiveMetrics } from "../../lib/ninja-data";
import bannerAsset from "@/assets/ninja-center.jpg.asset.json";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [
    { title: "Central de Comando — NINJA PROMAX" },
    { name: "description", content: "Receita, investimento, lucro e saúde do rastreamento da sua operação." },
    { property: "og:title", content: "Central de Comando — NINJA PROMAX" },
    { property: "og:description", content: "Receita, investimento, lucro e saúde do rastreamento da sua operação." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ]}),
  component: Index,
});

const modules = [
  ["NINJA TRACK", "Captura e valida o fluxo de eventos do negócio.", "track", Activity],
  ["NINJA DATA", "Ingestão, normalização e qualidade dos dados.", "data", Database],
  ["NINJA ATTRIBUTION", "Jornada e modelos de atribuição de conversões.", "attribution", Target],
  ["NINJA INTELLIGENCE", "Diagnósticos, oportunidades e recomendações.", "intelligence", BrainCircuit],
  ["NINJA MARKET RADAR", "Sinais de mercado e pesquisa de oportunidades.", "radar", Radar],
] as const;

const demoFunnel: [string, string, string][] = [["Impressions", "1.240.000", "100%"], ["Clicks", "42.800", "3,45%"], ["Landing", "31.450", "73,5%"], ["Leads", "4.250", "13,5%"], ["Checkout", "1.120", "26,3%"], ["Purchase", "387", "34,6%"]];

function AnimatedMetric({ value }: { value: string }) {
  const [display, setDisplay] = useState(value);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setDisplay(value); return; }
    const target = Number(value.replace(/[^0-9,.-]/g, "").replace(",", "."));
    if (!Number.isFinite(target)) { setDisplay(value); return; }
    const prefix = value.match(/^[^0-9-]*/)?.[0] ?? "";
    const suffix = value.match(/[^0-9,.]+$/)?.[0] ?? "";
    const start = performance.now(); const duration = 450;
    let frame = 0;
    const tick = (now: number) => { const p = Math.min(1, (now - start) / duration); const eased = 1 - Math.pow(1 - p, 3); const current = target * eased; setDisplay(prefix + current.toLocaleString("pt-BR", { maximumFractionDigits: value.includes(",") || value.includes(".") ? 2 : 0 }) + suffix); if (p < 1) frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{display}</>;
}

function Index() {
  const [mode, setMode] = useState<"empty" | "demo">("empty");
  const [period, setPeriod] = useState("Hoje");
  const [recommendation, setRecommendation] = useState(false);
  const { data: project } = useCurrentProject();
  const { data: live } = useLiveMetrics(project?.projectId);

  const observedCommandInput = live ? {
    revenueCents: live.revenueCents,
    conversions: live.conversions,
    profitCents: live.profitCents,
    spendCents: live.spendCents,
    impressions: live.impressions,
    clicks: live.clicks,
    hasData: live.hasData,
    observedAt: new Date().toISOString(),
  } : undefined;
  const metrics = useMemo(() => commandCenterService.getMetrics(mode, observedCommandInput), [mode, live]);
  const integrations = useMemo(() => commandCenterService.getIntegrations(mode), [mode]);
  const operationalAlerts = useMemo(() => commandCenterService.buildOperationalAlerts(integrations), [integrations]);

  const liveCards: [string, string, string][] | null = live ? [
    ["Receita", formatMoney(live.revenueCents), `${live.orders} pedidos registrados`],
    ["Investimento em mídia", formatMoney(live.spendCents), `${live.campaigns} campanhas`],
    ["Lucro", formatMoney(live.profitCents), "Receita menos taxas e mídia"],
    ["ROAS", live.roas ? live.roas.toFixed(2) : "—", `${live.events} eventos rastreados`],
    ["Margem", `${(live.margin * 100).toFixed(1)}%`, `${(live.refundRate * 100).toFixed(1)}% em reembolsos`],
    ["Custo / conversão", formatMoney(live.costPerConversionCents), "Baseado nas campanhas observadas"],
  ] : null;

  const activateDemo = () => setMode((current) => current === "demo" ? "empty" : "demo");
  const funnelData: [string, string, string][] = mode === "demo" ? demoFunnel : live ? [["Eventos", String(live.events), "Dados observados"], ["Pedidos", String(live.orders), "Dados observados"], ["Campanhas", String(live.campaigns), "Dados observados"]] : [];

  return (
    <AppShell>
      <main className="ninja-system-init ninja-scan ninja-command-surface mx-auto max-w-[1700px] p-4 sm:p-6 lg:p-8">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="order-2 sm:order-1"><div className="flex flex-wrap gap-2">{["Hoje", "Ontem", "7 dias", "30 dias"].map((item) => <button key={item} onClick={() => setPeriod(item)} className={`rounded-lg border px-3 py-2 text-xs transition ${period === item ? "border-red-400/40 bg-red-500/10 text-red-200" : "border-white/10 bg-black/20 text-slate-400 hover:text-white"}`}>{item}</button>)}</div></div>
          <div className="order-1 flex items-center justify-between gap-3 sm:order-2"><span className="ninja-live"><span className="ninja-status-lamp" />AO VIVO</span><span className={mode === "demo" ? "text-xs text-amber-300" : "text-xs text-slate-500"}>{mode === "demo" ? "DADOS DEMO — claramente identificados" : "DADOS OBSERVADOS — não conectado"}</span><CommandPalette /></div>
        </div>
        <PageHeader eyebrow={project ? `${project.organizationName} • ${project.workspaceName} • ${project.projectName}` : "NINJA PROMAX — EXECUTIVE INTELLIGENCE"} title="Central de Comando" description="A camada operacional que conecta tracking, dados, atribuição, inteligência e ação." />
        <div className="relative mt-6 overflow-hidden rounded-2xl border border-red-400/20"><img src={bannerAsset.url} alt="NINJA Center monitorando alertas, saúde das integrações e desempenho da operação" className="h-40 w-full object-cover opacity-60 sm:h-56" /><div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/50 to-transparent" /><div className="absolute inset-0 flex flex-col justify-center p-6"><p className="text-[10px] tracking-[.24em] text-red-300">NINJA CENTER</p><p className="mt-2 max-w-md text-sm leading-6 text-slate-200">Monitoramento da operação em um só lugar: números reais, alertas rastreáveis e ação com confirmação.</p></div></div>
        {mode !== "demo" && liveCards && <section className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-6">{liveCards.map(([label, value, detail]) => <article key={label} className={`ninja-metric-panel ninja-action rounded-2xl p-5 backdrop-blur ${label === "Receita" ? "ninja-primary-metric" : ""}`}><p className="text-xs uppercase tracking-[.16em] text-slate-500">{label}</p><p className="ninja-metric-value mt-5 text-2xl font-semibold text-white"><AnimatedMetric value={value} /></p><p className="mt-3 text-xs leading-5 text-slate-400">{detail}</p></article>)}</section>}
        <section className="mt-6 grid gap-4 xl:grid-cols-12">
          <article className="xl:col-span-5 rounded-2xl border border-cyan-300/15 bg-black/25 p-6">
            <div className="flex items-center justify-between"><div><p className="text-[10px] tracking-[.2em] text-cyan-300">COCKPIT TELEMETRY</p><h2 className="mt-1 text-lg font-semibold text-white">Fluxo financeiro observado</h2></div><Activity size={18} className="text-cyan-300"/></div>
            <div className="mt-6 space-y-5">
              {[["Receita",live?.revenueCents ?? 0,"cyan"],["Mídia",live?.spendCents ?? 0,"red"],["Lucro",live?.profitCents ?? 0,"green"]].map(([label,value,tone]) => {
                const numeric = Number(value);
                const base = live?.hasData ? Math.max(1, Math.max(live.revenueCents, live.spendCents, Math.abs(live.profitCents))) : 1;
                const width = live?.hasData ? Math.min(100, Math.round((Math.abs(numeric) / base) * 100)) : 0;
                const track = tone === "red" ? "bg-[#FF0055]" : tone === "green" ? "bg-[#39FF14]" : "bg-[#00F0FF]";
                return <div key={label}><div className="mb-2 flex items-center justify-between text-xs"><span className="text-slate-400">{label}</span><span className="font-mono text-slate-300">{live?.hasData ? formatMoney(numeric) : "Dados insuficientes"}</span></div><div className="h-2 overflow-hidden rounded-full bg-white/[.05]"><div className={`h-full rounded-full ${track} shadow-[0_0_12px_currentColor]`} style={{ width: `${width}%` }} /></div></div>;
              })}
            </div>
          </article>
          <article className="xl:col-span-4 rounded-2xl border border-white/10 bg-black/25 p-6">
            <div className="flex items-center justify-between"><div><p className="text-[10px] tracking-[.2em] text-[#39FF14]">LIVE OPERATIONS</p><h2 className="mt-1 text-lg font-semibold text-white">Pulse matrix</h2></div><span className="h-2 w-2 animate-pulse rounded-full bg-[#39FF14] shadow-[0_0_10px_#39FF14]"/></div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {[["EVENTOS",live?.events],["PEDIDOS",live?.orders],["CLIQUES",live?.clicks],["IMPRESSÕES",live?.impressions],["CONVERSÕES",live?.conversions],["CAMPANHAS",live?.campaigns]].map(([label,value])=><div key={label} className="rounded-xl border border-white/8 bg-white/[.02] p-3"><p className="text-[9px] tracking-[.16em] text-slate-600">{label}</p><p className="mt-2 font-mono text-lg text-white">{live?.hasData ? Number(value).toLocaleString("pt-BR") : "—"}</p></div>)}
            </div>
          </article>
          <article className="xl:col-span-3 rounded-2xl border border-white/10 bg-black/25 p-6">
            <p className="text-[10px] tracking-[.2em] text-red-300">COMMAND HEALTH</p>
            <div className={`mx-auto mt-6 grid h-36 w-36 place-items-center rounded-full ${live?.hasData ? "bg-[conic-gradient(#39FF14_0deg,#00F0FF_210deg,#FF0055_300deg,#39FF14_360deg)]" : "border border-dashed border-white/15"} p-2`}>
              <div className="grid h-full w-full place-items-center rounded-full bg-[#07090D] text-center"><span><span className="block font-mono text-2xl font-semibold text-white">{live?.hasData ? "LIVE" : "WAIT"}</span><span className="mt-1 block text-[9px] tracking-[.16em] text-slate-500">{live?.hasData ? "OBSERVED" : "NO DATA"}</span></span></div>
            </div>
            <p className="mt-5 text-center text-xs leading-5 text-slate-500">{live?.hasData ? "Telemetria do projeto autenticado em atualização automática." : "Conecte fontes reais para ativar a telemetria."}</p>
          </article>
        </section>
        <section id="overview" className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">{metrics.map((metric) => <article key={metric.id} className="ninja-metric-panel ninja-data-stream rounded-2xl p-5 backdrop-blur transition hover:border-cyan-300/30"><div className="flex items-center justify-between"><p className="text-xs uppercase tracking-[.16em] text-slate-500">{metric.label}</p><span className={metric.health === "success" ? "text-emerald-300" : "text-red-300"}>●</span></div><p className="mt-5 text-2xl font-semibold text-white">{metric.value}</p><p className="mt-3 text-xs leading-5 text-slate-400">{metric.status}</p></article>)}</section>
        <section className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_.6fr]">
          <article className="rounded-2xl border border-red-400/20 bg-gradient-to-br from-red-500/[.10] via-black/40 to-black/30 p-6"><div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between"><div><p className="text-xs tracking-[.22em] text-red-300">NINJA CORE SIGNAL</p><h2 className="mt-3 text-2xl font-semibold text-white">{mode === "demo" ? "Simulação operacional ativa" : live?.hasData ? "Operação conectada a dados observados" : "Conecte sua operação para começar"}</h2><p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400">Rastreamento → Dados → Atribuição → Análise → Inteligência → IA → Ação → Resultado. Nenhum provedor externo aparece como conectado sem ter sido realmente configurado.</p></div><ShieldCheck className="shrink-0 text-red-300" size={30} /></div><div className="mt-7 grid gap-3 sm:grid-cols-3">{[["BASE DO SISTEMA", "PRONTA"], ["ARQUITETURA DE MÓDULOS", "ATIVA"], [mode === "demo" ? "FLUXO DEMONSTRAÇÃO" : "PROVEDORES REAIS", mode === "demo" ? "EM EXECUÇÃO" : live?.hasData ? "DADOS OBSERVADOS" : "AGUARDANDO CONFIGURAÇÃO"]].map(([label, value]) => <div key={label} className="rounded-xl border border-white/8 bg-black/20 p-4"><p className="text-[10px] tracking-[.14em] text-slate-500">{label}</p><p className="mt-2 text-sm font-medium text-white">{value}</p></div>)}</div><div className="mt-6 flex flex-wrap gap-3"><button onClick={activateDemo} className="inline-flex items-center gap-2 rounded-lg bg-red-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-400">{mode === "demo" ? <RefreshCw size={16} /> : <Play size={16} />}{mode === "demo" ? "Sair do modo demonstração" : "Executar demonstração da plataforma"}</button><button onClick={() => document.getElementById("integrations")?.scrollIntoView({ behavior: "smooth" })} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2.5 text-sm text-slate-200 transition hover:border-red-400/30 hover:bg-white/[.03]"><Zap size={16} className="text-red-300" />Configurar integrações</button></div></article>
          <article id="ai" className="rounded-2xl border border-white/10 bg-black/30 p-6"><div className="flex items-center gap-3"><BrainCircuit className="text-red-300" /><div><h3 className="font-semibold">NINJA AI</h3><p className="text-xs text-slate-500">Diagnóstico exige dados confiáveis</p></div></div><div className="mt-6 rounded-xl border border-white/8 bg-white/[.02] p-4">{recommendation ? <div><p className="text-xs uppercase tracking-[.14em] text-red-300">Recomendação</p><p className="mt-3 text-sm leading-6 text-slate-300">{mode === "demo" ? "Diagnóstico de demonstração: a passagem do checkout para a compra é o primeiro gargalo a investigar." : "Dados insuficientes para uma recomendação confiável."}</p><p className="mt-3 text-xs text-slate-500">{mode === "demo" ? "DADOS DEMO • confiança simulada" : "Conecte o rastreamento e dados observados primeiro."}</p></div> : <p className="text-sm leading-6 text-slate-400">A recomendação só é gerada depois de checar as evidências disponíveis.</p>}</div><button onClick={() => setRecommendation(true)} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-red-400/30 bg-red-500/[.08] px-4 py-3 text-sm text-red-100 transition hover:bg-red-500/[.14]"><BrainCircuit size={16} />Gerar recomendação</button></article>
        </section>
        <section id="funnel" className="mt-6 rounded-2xl border border-white/10 bg-black/25 p-6"><div className="flex items-center gap-3"><Funnel className="text-red-300" /><div><p className="text-xs tracking-[.18em] text-slate-500">NINJA FUNNEL</p><h2 className="mt-1 text-xl font-semibold">Fluxo de conversão</h2></div></div>{funnelData.length > 0 ? <div className="mt-6 grid gap-3 md:grid-cols-3 xl:grid-cols-6">{funnelData.map(([label, value, rate], index) => <div key={label} className="relative rounded-xl border border-white/10 bg-white/[.025] p-4"><span className="text-xs text-slate-500">0{index + 1}</span><p className="mt-4 text-xs uppercase tracking-[.12em] text-slate-500">{label}</p><p className="mt-2 text-xl font-semibold text-white">{value}</p><p className="mt-2 text-xs text-red-200">{rate}</p></div>)}</div> : <div className="mt-6 rounded-xl border border-dashed border-white/15 p-8 text-center"><p className="text-sm text-slate-400">O tracking ainda não está conectado. O funil será preenchido por eventos observados.</p></div>}</section>
        <section id="integrations" className="mt-6 grid gap-6 xl:grid-cols-[1.1fr_.9fr]"><article className="ninja-data-stream rounded-2xl border border-cyan-300/15 bg-black/25 p-6"><div className="flex items-center gap-3"><Database className="text-red-300" /><div><p className="text-xs tracking-[.18em] text-slate-500">INTEGRATION LAYER</p><h2 className="mt-1 text-xl font-semibold">Status dos provedores</h2></div></div><div className="mt-6 space-y-3">{integrations.map((integration) => <div key={integration.name} className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[.02] p-4"><div><p className="font-medium text-slate-200">{integration.name}</p><p className="mt-1 text-xs text-slate-500">{integration.category} • {integration.message}</p></div><span className={integration.status === "success" ? "text-xs text-emerald-300" : integration.status === "warning" ? "text-xs text-amber-300" : "text-xs text-red-300"}>{integration.status.toUpperCase()}</span></div>)}</div></article><article id="alerts" className="rounded-2xl border border-white/10 bg-black/25 p-6"><div className="flex items-center gap-3"><AlertTriangle className="text-red-300" /><div><p className="text-xs tracking-[.18em] text-slate-500">NINJA ALERT CENTER</p><h2 className="mt-1 text-xl font-semibold">Saúde operacional</h2></div></div><div className="mt-6 space-y-4">{operationalAlerts.length > 0 ? operationalAlerts.map((alert) => <AlertRow key={`${alert.source}-${alert.message}`} title={alert.source} detail={alert.message} tone={alert.severity === "critical" ? "warning" : alert.severity === "warning" ? "warning" : "neutral"} />) : <AlertRow title="Operação saudável" detail="Nenhuma integração reportou problema no estado atual." tone="success" />}<AlertRow title="Ações externas protegidas" detail="Ações destrutivas ou externas exigem confirmação." tone="neutral" /></div></article></section>
        <section id="modules" className="mt-6"><div className="mb-4 flex items-center justify-between"><div><p className="ninja-section-label">MÓDULOS DA PLATAFORMA</p><h2 className="mt-1 text-xl font-semibold">Camadas operacionais NINJA</h2></div><span className="text-xs text-slate-500">Visão: {period}</span></div><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">{modules.map(([name, description, target, Icon]) => { const sectionId = target === "track" ? "overview" : target === "data" ? "integrations" : target === "intelligence" ? "ai" : target === "radar" ? "alerts" : "funnel"; return <button key={name} onClick={() => document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" })} className="group rounded-2xl border border-white/10 bg-black/25 p-5 text-left transition hover:border-red-400/35 hover:bg-red-500/[.04]"><Icon className="text-red-300" size={20} /><h3 className="mt-4 font-semibold text-white">{name}</h3><p className="mt-2 text-sm leading-6 text-slate-400">{description}</p><span className="mt-5 flex items-center gap-2 text-xs text-red-300">Abrir camada <ArrowRight size={14} /></span></button>; })}</div></section>
        <PlatformExpansion />
        <section className="mt-6 grid gap-4 md:grid-cols-3"><StatusCard icon={<CheckCircle2 size={18} />} title="Integridade dos dados" value="Classificação garantida" detail="Dado observado, estimativa e demonstração seguem separados." /><StatusCard icon={<TrendingUp size={18} />} title="Modelo de lucro" value="Fórmula pronta" detail="Receita menos os custos configuráveis do negócio." /><StatusCard icon={<ShieldCheck size={18} />} title="Segurança" value="Papéis e permissões ativos" detail="Ações críticas podem exigir papel e permissão." /></section>
      </main>
    </AppShell>
  );
}

function AlertRow({ title, detail, tone }: { title: string; detail: string; tone: "success" | "warning" | "neutral" }) { const toneClass = tone === "success" ? "border-emerald-400/20 text-emerald-300" : tone === "warning" ? "border-amber-400/20 text-amber-300" : "border-white/10 text-slate-300"; return <div className={`rounded-xl border bg-white/[.02] p-4 ${toneClass}`}><p className="text-sm font-medium">{title}</p><p className="mt-2 text-xs leading-5 text-slate-500">{detail}</p></div>; }
function StatusCard({ icon, title, value, detail }: { icon: React.ReactNode; title: string; value: string; detail: string }) { return <article className="rounded-2xl border border-white/10 bg-black/25 p-5"><div className="text-red-300">{icon}</div><p className="mt-4 text-xs tracking-[.16em] text-slate-500">{title}</p><p className="mt-2 font-semibold text-white">{value}</p><p className="mt-2 text-xs leading-5 text-slate-500">{detail}</p></article>; }
