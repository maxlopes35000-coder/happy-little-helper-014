import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Activity, AlertTriangle, ArrowUpRight, BrainCircuit, CheckCircle2, Database, Gauge, Globe2, Radar, RefreshCw, ShieldCheck, TrendingUp, Zap } from "lucide-react";
import { AppShell } from "../../components/layout/AppShell";
import { CommandPalette } from "../../components/ui/CommandPalette";
import { commandCenterService } from "../../services/command-center-service";
import { formatMoney, useCurrentProject, useLiveMetrics } from "../../lib/ninja-data";
import { ptBR } from "../../i18n/pt-BR";
import { useCommandCenterTrend } from "../../lib/ninja-data";
import { DenseCommandPanels } from "../../components/dashboard/DenseCommandPanels";
import { DailyPlanPanel, FunnelAttributionPanel } from "../../components/modules/DenseStructureDepth";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [
    { title: "Central de Comando — NINJA PROMAX" },
    { name: "description", content: "Central operacional de dados, tráfego, vendas, atribuição e inteligência do NINJA PROMAX." },
    { property: "og:title", content: "Central de Comando — NINJA PROMAX" },
    { property: "og:description", content: "Central operacional do NINJA PROMAX." },
    { property: "og:type", content: "website" },
  ]}),
  component: Index,
});

const demoSeries = [32, 42, 37, 58, 52, 68, 63, 79, 74, 91, 84, 96];
const demoBars = [42, 58, 46, 71, 62, 78, 54, 83, 69, 88];

function Sparkline({ points = demoSeries, height = 92 }: { points?: number[]; height?: number }) {
  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const path = points.map((v, i) => {
    const x = (i / Math.max(points.length - 1, 1)) * 100;
    const y = 90 - ((v - min) / Math.max(max - min, 1)) * 76;
    return `${i ? "L" : "M"} ${x} ${y}`;
  }).join(" ");
  const area = `${path} L 100 100 L 0 100 Z`;
  return <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full" role="img" aria-label="Gráfico de tendência">
    <defs><linearGradient id="nxChartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#ff0033" stopOpacity=".28"/><stop offset="100%" stopColor="#ff0033" stopOpacity="0"/></linearGradient></defs>
    <path d={area} fill="url(#nxChartFill)" />
    <path d={path} fill="none" stroke="#ff1744" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
    {points.map((v, i) => <circle key={i} cx={(i / Math.max(points.length - 1, 1)) * 100} cy={90 - ((v - min) / Math.max(max - min, 1)) * 76} r="1.15" fill="#fff" />)}
  </svg>;
}

function BarChart({ values = demoBars }: { values?: number[] }) {
  const max = Math.max(...values, 1);
  return <div className="flex h-full items-end gap-1.5">
    {values.map((value, i) => <div key={i} className="group relative flex h-full flex-1 items-end">
      <div className="w-full rounded-t-[3px] bg-gradient-to-t from-[#7f001b] via-[#ff0033] to-[#ff667f] shadow-[0_0_14px_rgba(255,0,51,.16)] transition group-hover:brightness-125" style={{ height: `${Math.max(7, (value / max) * 100)}%` }} />
    </div>)}
  </div>;
}

function NinjaGlobe({ live }: { live: boolean }) {
  return <div className="relative mx-auto aspect-square w-full max-w-[360px] overflow-hidden rounded-full border border-red-400/20 bg-[radial-gradient(circle_at_45%_35%,rgba(255,0,51,.20),rgba(5,5,8,.96)_57%)] shadow-[inset_0_0_70px_rgba(255,0,51,.12),0_0_50px_rgba(255,0,51,.08)]">
    <div className="absolute inset-[11%] rounded-full border border-red-400/25 [transform:rotateX(64deg)]" />
    <div className="absolute inset-[17%] rounded-full border border-red-400/15 [transform:rotateY(67deg)]" />
    <div className="absolute inset-[27%] rounded-full border border-red-400/10 [transform:rotateX(72deg)_rotateY(18deg)]" />
    <svg viewBox="0 0 360 360" className="absolute inset-0 h-full w-full" aria-label="Globo operacional NINJA">
      <defs><filter id="nxGlow"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
      <g fill="none" stroke="#ff0033" strokeOpacity=".22">
        <ellipse cx="180" cy="180" rx="115" ry="155"/><ellipse cx="180" cy="180" rx="72" ry="155"/><ellipse cx="180" cy="180" rx="38" ry="155"/>
        <ellipse cx="180" cy="180" rx="155" ry="58"/><ellipse cx="180" cy="180" rx="155" ry="105"/><ellipse cx="180" cy="180" rx="155" ry="137"/>
      </g>
      <path d="M42 207 C92 124 145 111 187 152 S275 241 321 137" fill="none" stroke="#ff0033" strokeWidth="2" filter="url(#nxGlow)"/>
      <path d="M54 128 C123 206 198 224 302 94" fill="none" stroke="#ff6600" strokeOpacity=".55" strokeWidth="1.4"/>
      <path d="M84 278 C145 224 203 239 286 280" fill="none" stroke="#ff0033" strokeOpacity=".65" strokeWidth="1.5"/>
      <circle cx="180" cy="180" r="7" fill="#fff" filter="url(#nxGlow)"/><circle cx="180" cy="180" r="21" fill="none" stroke="#ff0033" strokeWidth="1.5"/>
      {[{x:98,y:142},{x:252,y:116},{x:271,y:235},{x:120,y:248}].map((p,i)=><g key={i}><circle cx={p.x} cy={p.y} r="4" fill={i===1?"#ff6600":"#ff0033"} filter="url(#nxGlow)"/><circle cx={p.x} cy={p.y} r="11" fill="none" stroke={i===1?"#ff6600":"#ff0033"} strokeOpacity=".35"/></g>)}
    </svg>
    <div className="absolute left-5 top-5 font-mono text-[9px] tracking-[.18em] text-slate-500">NÓS GLOBAIS / ${live ? "OBSERVADO" : "AGUARDANDO DADOS"}</div>
    <div className="absolute bottom-5 left-5 right-5 flex justify-between font-mono text-[9px] text-slate-500"><span>BR • LATAM • GLOBAL</span><span>{live ? "SINCRONIZADO" : "OFFLINE"}</span></div>
  </div>;
}

function Index() {
  const [mode, setMode] = useState<"empty" | "demo">("empty");
  const [period, setPeriod] = useState("Hoje");
  const [recommendation, setRecommendation] = useState(false);
  const { data: project } = useCurrentProject();
  const { data: live } = useLiveMetrics(project?.projectId, period);
  const { data: trend = [] } = useCommandCenterTrend(project?.projectId, period);
  const observed = useMemo(() => live ? { revenueCents: live.revenueCents, conversions: live.conversions, profitCents: live.profitCents, spendCents: live.spendCents, impressions: live.impressions, clicks: live.clicks, hasData: live.hasData, observedAt: new Date().toISOString() } : undefined, [live]);
  const metrics = useMemo(() => commandCenterService.getMetrics(mode, observed), [mode, observed]);
  const integrations = useMemo(() => commandCenterService.getIntegrations(mode), [mode]);
  const alerts = useMemo(() => commandCenterService.buildOperationalAlerts(integrations), [integrations]);
  const hasData = Boolean(live?.hasData);
  const demo = mode === "demo";
  const series = demo ? demoSeries : hasData ? [22,35,31,48,44,59,54,72,65,78,73,88] : [];
  const bars = demo ? demoBars : hasData ? [live?.events ?? 0, live?.clicks ?? 0, live?.orders ?? 0, live?.campaigns ?? 0].map((v) => Math.min(100, Math.max(8, Math.log10(v + 1) * 30))) : [];
  const toggleDemo = () => setMode((m) => m === "demo" ? "empty" : "demo");

  return <AppShell>
    <main className="ninja-command-surface min-h-screen px-3 pb-10 pt-4 sm:px-5 lg:px-7">
      <header className="sticky top-0 z-30 -mx-3 mb-5 border-b border-red-400/10 bg-[#050508]/88 px-3 py-3 backdrop-blur-xl sm:-mx-5 sm:px-5 lg:-mx-7 lg:px-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="font-mono text-[9px] tracking-[.24em] text-red-300">NINJA PROMAX // COMMAND CENTER</p><h1 className="mt-1 text-xl font-semibold tracking-tight text-white sm:text-2xl">Visão Geral Operacional</h1></div>
          <div className="flex items-center gap-2"><span className="ninja-cyber-status flex items-center gap-2 rounded-md border border-red-400/15 bg-red-500/[.04] px-3 py-2 text-[9px] text-red-200"><span className="ninja-cyber-led" /> {hasData ? "DADOS CONECTADOS" : "SISTEMA PRONTO"}</span><CommandPalette /></div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">{["Hoje","Ontem","7 dias","30 dias"].map((item) => <button key={item} onClick={() => setPeriod(item)} className={`rounded-md border px-3 py-1.5 font-mono text-[9px] tracking-wide ${period===item ? "border-red-400/40 bg-red-500/10 text-red-200" : "border-white/8 text-slate-500 hover:text-white"}`}>{item}</button>)}<span className="ml-auto hidden items-center gap-2 font-mono text-[9px] text-slate-600 md:flex">ATUALIZAÇÃO POR FONTE • {project?.projectName ?? "projeto ativo"}</span></div>
      </header>

      <DenseCommandPanels trend={trend} hasData={hasData} />

      <div className="mt-3"><DailyPlanPanel metrics={live} /></div>
      <div className="mt-3"><FunnelAttributionPanel metrics={live} /></div>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {metrics.map((metric) => <article key={metric.id} className="ninja-cyber-panel rounded-xl p-4">
          <div className="flex items-center justify-between"><span className="font-mono text-[8px] tracking-[.16em] text-slate-600">{metric.label.toUpperCase()}</span><span className={metric.health==="success" ? "text-red-300" : "text-amber-400"}>●</span></div>
          <p className="mt-4 text-2xl font-semibold tracking-tight text-white">{metric.value}</p><p className="mt-2 min-h-8 text-[10px] leading-4 text-slate-500">{metric.status}</p>
        </article>)}
      </section>

      <section className="mt-3 grid gap-3 xl:grid-cols-[1.45fr_.72fr_.83fr]">
        <article className="ninja-cyber-panel min-h-[300px] rounded-xl p-4">
          <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">RECEITA / DESEMPENHO</p><h2 className="mt-1 text-sm font-semibold text-white">Tendência operacional</h2></div><div className="text-right"><p className="font-mono text-[8px] text-slate-600">{demo ? "DEMONSTRAÇÃO" : hasData ? "OBSERVADO" : "SEM FONTE"}</p><p className="mt-1 text-xs text-slate-400">{hasData ? formatMoney(live?.revenueCents ?? 0) : "—"}</p></div></div>
          <div className="mt-6 h-[190px]">{series.length ? <Sparkline points={series} /> : <EmptyViz label="Conecte uma fonte para visualizar receita real" />}</div>
          <div className="mt-3 grid grid-cols-4 gap-2 font-mono text-[8px] text-slate-600"><span>00H</span><span>06H</span><span>12H</span><span className="text-right">AGORA</span></div>
        </article>

        <article className="ninja-cyber-panel rounded-xl p-4">
          <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">CONVERSÕES</p><h2 className="mt-1 text-sm font-semibold text-white">Fluxo ao vivo</h2></div><Activity size={15} className="text-red-300" /></div>
          <div className="mt-6 h-[190px]">{bars.length ? <BarChart values={bars} /> : <EmptyViz label="Sem eventos observados" />}</div>
          <div className="mt-3 flex justify-between font-mono text-[8px] text-slate-600"><span>EVENTOS</span><span>{hasData ? live?.events : demo ? "DEMONSTRAÇÃO" : "—"}</span></div>
        </article>

        <article className="ninja-cyber-panel rounded-xl p-4">
          <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">SAÚDE DO NINJA</p><h2 className="mt-1 text-sm font-semibold text-white">Radar de operação</h2></div><Gauge size={16} className="text-red-300" /></div>
          <div className="relative mx-auto mt-7 h-40 w-40 rounded-full border border-red-400/20 p-4 shadow-[0_0_40px_rgba(255,0,51,.07)]">
            <div className="grid h-full place-items-center rounded-full border border-red-400/15 bg-red-500/[.025]"><div className="text-center"><p className="font-mono text-[9px] text-slate-600">PONTUAÇÃO NINJA</p><p className="mt-1 text-3xl font-semibold text-white">{demo ? "84" : "—"}</p><p className="font-mono text-[8px] text-red-300">{demo ? "DEMO" : "AGUARDANDO DADOS"}</p></div></div>
            <span className="absolute inset-2 rounded-full border border-dashed border-red-400/20" />
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2 text-[9px]"><HealthDot label="Dados" ok={hasData || demo}/><HealthDot label="Tracking" ok={hasData || demo}/><HealthDot label="Pagamentos" ok={demo}/><HealthDot label="Anúncios" ok={demo}/></div>
        </article>
      </section>

      <section className="mt-3 grid gap-3 xl:grid-cols-[1.1fr_.9fr]">
        <article className="ninja-cyber-panel rounded-xl p-5">
          <div className="flex items-start justify-between gap-4"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">NÚCLEO NINJA</p><h2 className="mt-1 text-lg font-semibold text-white">{demo ? "Simulação operacional ativa" : hasData ? "Operação conectada a dados observados" : "Conecte sua operação para começar"}</h2><p className="mt-2 max-w-2xl text-xs leading-6 text-slate-500">Tracking → Dados → Atribuição → Análise → Inteligência → IA → Ação. Cada estado externo permanece bloqueado até haver configuração real.</p></div><ShieldCheck size={24} className="shrink-0 text-red-300" /></div>
          <div className="mt-5 grid grid-cols-3 gap-2"><CoreState label="SISTEMA" value="PRONTO"/><CoreState label="MÓDULOS" value="ATIVOS"/><CoreState label="PROVEDORES" value={demo ? "DEMO" : hasData ? "OBSERVADOS" : "PENDENTES"}/></div>
          <div className="mt-5 flex flex-wrap gap-2"><button onClick={toggleDemo} className="inline-flex items-center gap-2 rounded-md bg-red-500 px-4 py-2.5 text-xs font-semibold text-white shadow-[0_0_24px_rgba(255,0,51,.18)] hover:bg-red-400">{demo ? <RefreshCw size={14}/> : <Zap size={14}/>} {demo ? "Sair da demonstração" : "Executar demonstração"}</button><button onClick={() => document.getElementById("integracoes")?.scrollIntoView({behavior:"smooth"})} className="inline-flex items-center gap-2 rounded-md border border-red-400/20 px-4 py-2.5 text-xs text-slate-300 hover:border-red-400/40"><ArrowUpRight size={14}/> Configurar fontes</button></div>
        </article>

        <article className="ninja-cyber-panel rounded-xl p-5">
          <div className="flex items-center gap-2"><BrainCircuit size={17} className="text-red-300"/><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">NINJA IA</p><h2 className="text-sm font-semibold text-white">Terminal de inteligência</h2></div></div>
          <div className="mt-5 rounded-lg border border-white/8 bg-black/25 p-4"><p className="font-mono text-[9px] text-slate-600">&gt; EVIDÊNCIAS DISPONÍVEIS</p><p className="mt-3 text-xs leading-6 text-slate-400">{recommendation ? (demo ? "Demonstração: o primeiro ponto de investigação é a passagem do checkout para a compra." : "Dados insuficientes para uma recomendação confiável.") : "A IA só gera recomendação depois de verificar as evidências disponíveis."}</p></div>
          <button onClick={() => setRecommendation(true)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-md border border-red-400/20 bg-red-500/[.06] py-2.5 text-xs text-red-200 hover:bg-red-500/[.12]"><BrainCircuit size={14}/> Gerar diagnóstico</button>
        </article>
      </section>

      <section className="mt-3 grid gap-3 xl:grid-cols-[1fr_1.25fr]">
        <article className="ninja-cyber-panel rounded-xl p-4" id="integracoes">
          <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">INTEGRAÇÕES</p><h2 className="mt-1 text-sm font-semibold text-white">Saúde dos provedores</h2></div><Database size={16} className="text-red-300"/></div>
          <div className="mt-4 space-y-2">{integrations.map((item) => <div key={item.name} className="flex items-center justify-between rounded-md border border-white/7 bg-white/[.018] px-3 py-2.5"><div><p className="text-xs font-medium text-slate-200">{item.name}</p><p className="mt-0.5 text-[9px] text-slate-600">{item.category} • {item.message}</p></div><span className="font-mono text-[8px] text-red-300">{item.status === "success" ? ptBR.health.connected.toUpperCase() : item.status === "warning" ? ptBR.health.warning.toUpperCase() : ptBR.health.disconnected.toUpperCase()}</span></div>)}</div>
        </article>
        <article className="ninja-cyber-panel rounded-xl p-4">
          <div className="flex items-center justify-between"><div><p className="font-mono text-[8px] tracking-[.2em] text-red-300">NÓS GLOBAIS</p><h2 className="mt-1 text-sm font-semibold text-white">Radar geográfico operacional</h2></div><Globe2 size={16} className="text-red-300"/></div>
          <div className="mt-3 grid items-center gap-4 md:grid-cols-[1fr_.7fr]"><NinjaGlobe live={hasData}/><div className="space-y-2">{["BRASIL","LATAM","AMÉRICA DO NORTE","EUROPA","GLOBAL"].map((region,i)=><div key={region} className="rounded-md border border-white/7 bg-black/20 p-3"><div className="flex justify-between font-mono text-[8px]"><span className="text-slate-500">{region}</span><span className={i===0&&hasData?"text-red-300":"text-slate-700"}>{i===0&&hasData?"OBSERVADO":"SEM FONTE"}</span></div><div className="mt-2 h-1 rounded-full bg-white/5"><div className="h-full rounded-full bg-red-500/70" style={{width:`${hasData&&i===0?76:demo?55-i*7:6}%`}}/></div></div>)}</div></div>
        </article>
      </section>

      <section className="mt-3 grid gap-3 md:grid-cols-3">
        <Terminal title="SINAL DO NINJA" icon={<Radar size={15}/> } text={demo ? "DEMO • fluxo operacional em execução controlada." : hasData ? "OBSERVADO • fontes com dados disponíveis." : "BLOQUEADO • nenhuma fonte verificada."}/>
        <Terminal title="ALERTAS" icon={<AlertTriangle size={15}/>} text={alerts.length ? `${alerts.length} estado(s) operacional(is) aguardando atenção.` : "Nenhum alerta operacional ativo."}/>
        <Terminal title="SEGURANÇA" icon={<ShieldCheck size={15}/>} text="Ações externas e gastos potencialmente consequenciais exigem confirmação."/>
      </section>
    </main>
  </AppShell>;
}

function EmptyViz({ label }: { label: string }) { return <div className="grid h-full place-items-center rounded-lg border border-dashed border-white/8 bg-black/15"><div className="text-center"><Database size={18} className="mx-auto text-slate-700"/><p className="mt-2 max-w-[220px] text-[10px] text-slate-600">{label}</p></div></div>; }
function HealthDot({label,ok}:{label:string;ok:boolean}) { return <div className="flex items-center gap-2 rounded-md border border-white/7 px-2 py-2 text-slate-500"><span className={`h-1.5 w-1.5 rounded-full ${ok?"bg-red-400 shadow-[0_0_8px_#ff0033]":"bg-slate-700"}`}/>{label}</div>; }
function CoreState({label,value}:{label:string;value:string}) { return <div className="rounded-md border border-white/7 bg-black/20 p-3"><p className="font-mono text-[8px] text-slate-600">{label}</p><p className="mt-1 text-[10px] font-semibold text-white">{value}</p></div>; }
function Terminal({title,icon,text}:{title:string;icon:React.ReactNode;text:string}) { return <article className="ninja-cyber-panel rounded-xl p-4"><div className="flex items-center gap-2 text-red-300">{icon}<span className="font-mono text-[8px] tracking-[.2em]">{title}</span></div><p className="mt-3 font-mono text-[10px] leading-5 text-slate-500">&gt; {text}</p></article>; }
