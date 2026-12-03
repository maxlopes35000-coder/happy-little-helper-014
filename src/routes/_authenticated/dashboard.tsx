import { createFileRoute, Link } from "@tanstack/react-router";
import { Led } from "../../components/ninja-ui/Led";
import { EmAltaAgora, LinhaDoTempo, BibliotecaResumo, OportunidadesResumo } from "../../components/dashboard/VisaoGeralVivo";
import { useEffect, useMemo, useState } from "react";
import { Activity, AlertTriangle, ArrowUpRight, BrainCircuit, CheckCircle2, Database, Gauge, Globe2, Radar, ShieldCheck, TrendingUp, Eye, EyeOff, GripVertical, RotateCcw } from "lucide-react";
import { AppShell } from "../../components/layout/AppShell";
import { CommandPalette } from "../../components/ui/CommandPalette";
import { commandCenterService } from "../../services/command-center-service";
import { formatMoney, useCurrentProject, useLiveMetrics } from "../../lib/ninja-data";
import { ptBR } from "../../i18n/pt-BR";
import { useCommandCenterTrend } from "../../lib/ninja-data";
import { ExecutiveOverview } from "../../components/dashboard/ExecutiveOverview";
import { DailyPlanPanel, FunnelAttributionPanel } from "../../components/modules/DenseStructureDepth";
import { CommandCenterC7Modules } from "../../components/dashboard/CommandCenterC7Modules";
import { useDashboardLayout, usePersistedFilter } from "../../lib/ninja-ux";
import { Metrica } from "../../components/comando/PainelComando";
import { isFeatureEnabled } from "../../lib/ninja-feature-flags";
import { HistoriaNucleo, AlternarModo } from "../../components/dashboard/HistoriaNucleo";
import { useModoVisaoGeral } from "../../components/dashboard/use-modo-visao-geral";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [
    { title: "Central de Comando — NINJA PROMAX" },
    { name: "description", content: "Central operacional de dados, tráfego, vendas, atribuição e inteligência do NINJA PROMAX." },
    { property: "og:title", content: "Central de Comando — NINJA PROMAX" },
    { property: "og:description", content: "Central operacional do NINJA PROMAX." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ]}),
  component: Index,
});

function Sparkline({ points, height = 92 }: { points: number[]; height?: number }) {
  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const path = points.map((v, i) => {
    const x = (i / Math.max(points.length - 1, 1)) * 100;
    const y = 90 - ((v - min) / Math.max(max - min, 1)) * 76;
    return `${i ? "L" : "M"} ${x} ${y}`;
  }).join(" ");
  const area = `${path} L 100 100 L 0 100 Z`;
  return <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full" role="img" aria-label="Gráfico de tendência">
    <defs><linearGradient id="nxChartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="var(--radar-danger)" stopOpacity=".28"/><stop offset="100%" stopColor="var(--radar-danger)" stopOpacity="0"/></linearGradient></defs>
    <path d={area} fill="url(#nxChartFill)" />
    <path d={path} fill="none" stroke="var(--radar-danger)" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
    {points.map((v, i) => <circle key={i} cx={(i / Math.max(points.length - 1, 1)) * 100} cy={90 - ((v - min) / Math.max(max - min, 1)) * 76} r="1.15" fill="#fff" />)}
  </svg>;
}

function BarChart({ values }: { values: number[] }) {
  const max = Math.max(...values, 1);
  return <div className="flex h-full items-end gap-1.5">
    {values.map((value, i) => <div key={i} className="group relative flex h-full flex-1 items-end">
      <div className="w-full rounded-t-[3px] bg-gradient-to-t from-[#7f001b] via-[var(--radar-danger)] to-[#ff667f] shadow-[0_0_14px_rgba(255,77,77,.16)] transition group-hover:brightness-125" style={{ height: `${Math.max(7, (value / max) * 100)}%` }} />
    </div>)}
  </div>;
}

function NinjaGlobe({ live }: { live: boolean }) {
  return <div className="relative mx-auto aspect-square w-full max-w-[360px] overflow-hidden rounded-full border border-red-400/20 bg-[radial-gradient(circle_at_45%_35%,rgba(255,77,77,.20),rgba(5,5,8,.96)_57%)] shadow-[inset_0_0_70px_rgba(255,77,77,.12),0_0_50px_rgba(255,77,77,.08)]">
    <div className="absolute inset-[11%] rounded-full border border-red-400/25 [transform:rotateX(64deg)]" />
    <div className="absolute inset-[17%] rounded-full border border-red-400/15 [transform:rotateY(67deg)]" />
    <div className="absolute inset-[27%] rounded-full border border-red-400/10 [transform:rotateX(72deg)_rotateY(18deg)]" />
    <svg viewBox="0 0 360 360" className="absolute inset-0 h-full w-full" aria-label="Globo operacional NINJA">
      <defs><filter id="nxGlow"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
      <g fill="none" stroke="var(--radar-danger)" strokeOpacity=".22">
        <ellipse cx="180" cy="180" rx="115" ry="155"/><ellipse cx="180" cy="180" rx="72" ry="155"/><ellipse cx="180" cy="180" rx="38" ry="155"/>
        <ellipse cx="180" cy="180" rx="155" ry="58"/><ellipse cx="180" cy="180" rx="155" ry="105"/><ellipse cx="180" cy="180" rx="155" ry="137"/>
      </g>
      <path d="M42 207 C92 124 145 111 187 152 S275 241 321 137" fill="none" stroke="var(--radar-danger)" strokeWidth="2" filter="url(#nxGlow)"/>
      <path d="M54 128 C123 206 198 224 302 94" fill="none" stroke="#ff6600" strokeOpacity=".55" strokeWidth="1.4"/>
      <path d="M84 278 C145 224 203 239 286 280" fill="none" stroke="var(--radar-danger)" strokeOpacity=".65" strokeWidth="1.5"/>
      <circle cx="180" cy="180" r="7" fill="#fff" filter="url(#nxGlow)"/><circle cx="180" cy="180" r="21" fill="none" stroke="var(--radar-danger)" strokeWidth="1.5"/>
      {[{x:98,y:142},{x:252,y:116},{x:271,y:235},{x:120,y:248}].map((p,i)=><g key={i}><circle cx={p.x} cy={p.y} r="4" fill={i===1?"#ff6600":"var(--radar-danger)"} filter="url(#nxGlow)"/><circle cx={p.x} cy={p.y} r="11" fill="none" stroke={i===1?"#ff6600":"var(--radar-danger)"} strokeOpacity=".35"/></g>)}
    </svg>
    <div className="absolute left-5 top-5 font-mono text-[10.5px] tracking-[.18em] text-slate-500">NÓS GLOBAIS / {live ? "OBSERVADO" : "AGUARDANDO DADOS"}</div>
    <div className="absolute bottom-5 left-5 right-5 flex justify-between font-mono text-[10.5px] text-slate-500"><span>BR • LATAM • GLOBAL</span><span>{live ? "SINCRONIZADO" : "OFFLINE"}</span></div>
  </div>;
}

function Index() {
  const [period, setPeriod] = usePersistedFilter("dashboard.period", "Hoje");
  const [recommendation, setRecommendation] = useState(false);
  const { data: project } = useCurrentProject();
  const [modo, setModo] = useModoVisaoGeral();
  const { data: live } = useLiveMetrics(project?.projectId, period);
  const { data: trend = [] } = useCommandCenterTrend(project?.projectId, period);
  const observed = useMemo(() => live ? { revenueCents: live.revenueCents, conversions: live.conversions, profitCents: live.profitCents, spendCents: live.spendCents, impressions: live.impressions, clicks: live.clicks, hasData: live.hasData, observedAt: new Date().toISOString() } : undefined, [live]);
  const metrics = useMemo(() => commandCenterService.getMetrics("empty", observed), [observed]);
  const integrations = useMemo(() => commandCenterService.getIntegrations("empty"), []);
  const alerts = useMemo(() => commandCenterService.buildOperationalAlerts(integrations), [integrations]);
  const hasData = Boolean(live?.hasData);
  const series = trend.map((point) => point.revenueCents);
  const bars = hasData ? [live?.events ?? 0, live?.clicks ?? 0, live?.orders ?? 0, live?.campaigns ?? 0] : [];
  const widgetIds = ["painel-principal","plano","metricas","desempenho","operacao","integracoes","telemetria"];
  const dashboardLayout = useDashboardLayout(widgetIds);
  const customizationEnabled = isFeatureEnabled("dashboard-customization", { ...(project?.projectId ? { userId: project.projectId } : {}), rolloutPercent: 100 });
  const widgetStyle = (id: string) => { const item = dashboardLayout.layout.find((entry) => entry.id === id); return { order: 10 + Math.max(0, dashboardLayout.layout.findIndex((entry) => entry.id === id)), display: item?.hidden ? "none" : undefined } as React.CSSProperties; };

  return <AppShell>
    <main className="ninja-command-surface flex min-h-screen flex-col px-3 pb-10 pt-4 sm:px-5 lg:px-7">
      <header className="sticky top-0 z-30 -mx-3 mb-5 border-b border-red-400/10 bg-[#050508]/88 px-3 py-3 backdrop-blur-xl sm:-mx-5 sm:px-5 lg:-mx-7 lg:px-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-xl border border-[var(--acc)]/50 bg-[var(--acc-suave)]"><Gauge className="size-6 text-[var(--acc)]" aria-hidden /></span><div><h1 className="text-xl font-semibold tracking-tight text-slate-50 sm:text-2xl">Visão Geral</h1><p className="text-xs text-slate-300">Seu negócio hoje, só com dados reais.</p><span aria-hidden className="mt-1 block h-0.5 w-16 rounded-full bg-[var(--acc)]" /></div></div>
          <div className="flex flex-wrap items-center gap-2"><Led id="visao-dados" estado={hasData ? "ok" : "espera"} rotulo={hasData ? "Dados conectados" : "Aguardando fontes"} detalhe={hasData ? undefined : "conecte vendas ou anúncios"} /><AlternarModo modo={modo} setModo={setModo} /><CommandPalette /></div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2"><div role="group" aria-label="Período" className="inline-flex rounded-xl border border-white/8 bg-white/[.02] p-1">{["Hoje","Ontem","7 dias","30 dias"].map((item) => <button key={item} type="button" aria-pressed={period===item} onClick={() => setPeriod(item)} className={`min-h-11 rounded-lg px-3 text-xs font-semibold transition ${period===item ? "bg-[var(--acc)] text-[#050508]" : "text-slate-200 hover:bg-[var(--acc-suave)]"}`}>{item}</button>)}</div><span className="ml-auto hidden text-xs text-slate-300 md:inline">{project?.projectName ?? "Projeto ativo"}</span></div>
      </header>

      {modo === "historia" && <HistoriaNucleo live={live ? { hasData: live.hasData, revenueCents: live.revenueCents, spendCents: live.spendCents } : undefined} aoPular={() => { setModo("denso"); window.scrollTo({ top: 0 }); }} />}

      <ExecutiveOverview {...(project?.projectId ? { projectId: project.projectId } : {})} period={period} {...(live ? { live } : {})} trend={trend} />
      <CommandCenterC7Modules />

      <section className="mt-3 grid gap-3 xl:grid-cols-2"><EmAltaAgora {...(project?.projectId ? { projectId: project.projectId } : {})} /><LinhaDoTempo {...(project?.projectId ? { projectId: project.projectId } : {})} /></section>
      <section className="mt-3 grid gap-3 xl:grid-cols-2"><OportunidadesResumo {...(project?.projectId ? { projectId: project.projectId } : {})} /><BibliotecaResumo {...(project?.projectId ? { projectId: project.projectId } : {})} /></section>
      <div className="mt-3"><DailyPlanPanel {...(live ? { metrics: live } : {})} /></div>
      <div className="mt-3"><FunnelAttributionPanel {...(live ? { metrics: live } : {})} /></div>

      <section className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => <Metrica key={metric.id} rotulo={metric.label} valor={metric.value} selo={hasData && metric.value !== "—" ? "OBSERVADO" : "AGUARDANDO CONEXÃO"} pontos={metric.id === "revenue" ? series : []} fonte={hasData ? `${metric.status} Calculado a partir dos pedidos e eventos observados do projeto no período "${period}".` : `${metric.status} Conecte uma fonte de vendas ou anúncios em Conexões para este número aparecer.`} />)}
      </section>

      <section data-ninja-widget="desempenho" style={widgetStyle("desempenho")} className="mt-3 grid gap-3 xl:grid-cols-[1.45fr_.72fr_.83fr]">
        <article className="ninja-cyber-panel min-h-[300px] rounded-xl p-4">
          <div className="flex items-center justify-between"><div><p className="font-mono text-[10px] tracking-[.2em] text-red-300">RECEITA / DESEMPENHO</p><h2 className="mt-1 text-sm font-semibold text-white">Tendência operacional</h2></div><div className="text-right"><p className="font-mono text-[10px] text-slate-400">{hasData ? "OBSERVADO" : "SEM FONTE"}</p><p className="mt-1 text-xs text-slate-400">{hasData ? formatMoney(live?.revenueCents ?? 0) : "—"}</p></div></div>
          <div className="mt-6 h-[190px]">{series.length ? <Sparkline points={series} /> : <EmptyViz label="Conecte uma fonte para visualizar receita real" />}</div>
          <div className="mt-3 grid grid-cols-4 gap-2 font-mono text-[10px] text-slate-400"><span>00H</span><span>06H</span><span>12H</span><span className="text-right">AGORA</span></div>
        </article>

        <article className="ninja-cyber-panel rounded-xl p-4">
          <div className="flex items-center justify-between"><div><p className="font-mono text-[10px] tracking-[.2em] text-red-300">CONVERSÕES</p><h2 className="mt-1 text-sm font-semibold text-white">Fluxo ao vivo</h2></div><Activity size={15} className="text-red-300" /></div>
          <div className="mt-6 h-[190px]">{bars.length ? <BarChart values={bars} /> : <EmptyViz label="Sem eventos observados" />}</div>
          <div className="mt-3 flex justify-between font-mono text-[10px] text-slate-400"><span>EVENTOS</span><span>{hasData ? live?.events : "—"}</span></div>
        </article>

        <article className="ninja-cyber-panel rounded-xl p-4">
          <div className="flex items-center justify-between"><div><p className="font-mono text-[10px] tracking-[.2em] text-red-300">SAÚDE DO NINJA</p><h2 className="mt-1 text-sm font-semibold text-white">Radar de operação</h2></div><Gauge size={16} className="text-red-300" /></div>
          <div className="relative mx-auto mt-7 h-40 w-40 rounded-full border border-red-400/20 p-4 shadow-[0_0_40px_rgba(255,77,77,.07)]">
            <div className="grid h-full place-items-center rounded-full border border-red-400/15 bg-red-500/[.025]"><div className="text-center"><p className="font-mono text-[10.5px] text-slate-400">PONTUAÇÃO NINJA</p><p className="mt-1 text-3xl font-semibold text-white">{"—"}</p><p className="font-mono text-[10px] text-red-300">{"AGUARDANDO DADOS"}</p></div></div>
            <span className="absolute inset-2 rounded-full border border-dashed border-red-400/20" />
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2 text-[10.5px]"><HealthDot label="Dados" ok={hasData}/><HealthDot label="Rastreamento" ok={hasData}/><HealthDot label="Pagamentos" ok={hasData}/><HealthDot label="Anúncios" ok={(live?.campaigns ?? 0) > 0}/></div>
        </article>
      </section>

      <section data-ninja-widget="operacao" style={widgetStyle("operacao")} className="mt-3 grid gap-3 xl:grid-cols-[1.1fr_.9fr]">
        <article className="ninja-cyber-panel rounded-xl p-5">
          <div className="flex items-start justify-between gap-4"><div><p className="font-mono text-[10px] tracking-[.2em] text-red-300">NÚCLEO NINJA</p><h2 className="mt-1 text-lg font-semibold text-white">{hasData ? "Operação conectada a dados observados" : "Conecte sua operação para começar"}</h2><p className="mt-2 max-w-2xl text-xs leading-6 text-slate-500">Tracking → Dados → Atribuição → Análise → Inteligência → IA → Ação. Cada estado externo permanece bloqueado até haver configuração real.</p></div><ShieldCheck size={24} className="shrink-0 text-red-300" /></div>
          <div className="mt-5 grid grid-cols-3 gap-2"><CoreState label="SISTEMA" value="PRONTO"/><CoreState label="MÓDULOS" value="ATIVOS"/><CoreState label="PROVEDORES" value={hasData ? "OBSERVADOS" : "PENDENTES"}/></div>
          <div className="mt-5 flex flex-wrap gap-2"><button onClick={() => document.getElementById("integracoes")?.scrollIntoView({behavior:"smooth"})} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-500/70 px-4 text-sm font-semibold text-slate-100 hover:border-[var(--acc)]"><ArrowUpRight size={14}/> Configurar fontes</button>{!hasData && <Link to="/integrations" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--acc)] px-4 text-sm font-semibold text-[#050508]">Conectar</Link>}</div>
        </article>

        <article className="ninja-cyber-panel rounded-xl p-5">
          <div className="flex items-center gap-2"><BrainCircuit size={17} className="text-red-300"/><div><p className="font-mono text-[10px] tracking-[.2em] text-red-300">NINJA IA</p><h2 className="text-sm font-semibold text-white">Terminal de inteligência</h2></div></div>
          <div className="mt-5 rounded-lg border border-white/8 bg-black/25 p-4"><p className="font-mono text-[10.5px] text-slate-400">&gt; EVIDÊNCIAS DISPONÍVEIS</p><p className="mt-3 text-xs leading-6 text-slate-400">{recommendation ? "Dados insuficientes para uma recomendação confiável." : "A IA só gera recomendação depois de verificar as evidências disponíveis."}</p></div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2"><Link to="/conversa-ia" className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[var(--acc)] text-sm font-semibold text-[#050508]">Conversar</Link><button onClick={() => setRecommendation(true)} className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-500/70 text-sm font-semibold text-slate-100 hover:border-[var(--acc)]"><BrainCircuit size={14}/> Gerar diagnóstico</button></div>
        </article>
      </section>

      <section data-ninja-widget="integracoes" style={widgetStyle("integracoes")} className="mt-3 grid gap-3 xl:grid-cols-[1fr_1.25fr]">
        <article className="ninja-cyber-panel rounded-xl p-4" id="integracoes">
          <div className="flex items-center justify-between"><div><p className="font-mono text-[10px] tracking-[.2em] text-red-300">INTEGRAÇÕES</p><h2 className="mt-1 text-sm font-semibold text-white">Saúde dos provedores</h2></div><Database size={16} className="text-red-300"/></div>
          <div className="mt-4 space-y-2">{integrations.map((item) => <div key={item.name} className="flex items-center justify-between rounded-md border border-white/7 bg-white/[.018] px-3 py-2.5"><div><p className="text-xs font-medium text-slate-200">{item.name}</p><p className="mt-0.5 text-[10.5px] text-slate-400">{item.category} • {item.message}</p></div><Led id={`integ-${item.name}`} estado={item.status === "success" ? "ok" : item.status === "warning" ? "aviso" : "desligado"} rotulo={item.status === "success" ? ptBR.health.connected : item.status === "warning" ? ptBR.health.warning : ptBR.health.disconnected} tecnico={item.message} /></div>)}</div>
        </article>
        <article className="ninja-cyber-panel rounded-xl p-4">
          <div className="flex items-center justify-between"><div><p className="font-mono text-[10px] tracking-[.2em] text-red-300">NÓS GLOBAIS</p><h2 className="mt-1 text-sm font-semibold text-white">Radar geográfico operacional</h2></div><Globe2 size={16} className="text-red-300"/></div>
          <div className="mt-3 grid items-center gap-4 md:grid-cols-[1fr_.7fr]"><NinjaGlobe live={hasData}/><div className="space-y-2">{["BRASIL","LATAM","AMÉRICA DO NORTE","EUROPA","GLOBAL"].map((region,i)=><div key={region} className="rounded-md border border-white/7 bg-black/20 p-3"><div className="flex justify-between font-mono text-[10px]"><span className="text-slate-500">{region}</span><span className={i===0&&hasData?"text-red-300":"text-slate-500"}>{i===0&&hasData?"OBSERVADO":"SEM FONTE"}</span></div><div className="mt-2 h-1 rounded-full bg-white/5"><div className="h-full rounded-full bg-red-500/70" style={{width:`${hasData&&i===0?100:0}%`}}/></div></div>)}</div></div>
        </article>
      </section>

      <section data-ninja-widget="telemetria" style={widgetStyle("telemetria")} className="mt-3 grid gap-3 md:grid-cols-3">
        <Terminal title="SINAL DO NINJA" icon={<Radar size={15}/> } text={hasData ? "OBSERVADO • fontes com dados disponíveis." : "BLOQUEADO • nenhuma fonte verificada."}/>
        <Terminal title="ALERTAS" icon={<AlertTriangle size={15}/>} text={alerts.length ? `${alerts.length} estado(s) operacional(is) aguardando atenção.` : "Nenhum alerta operacional ativo."}/>
        <Terminal title="SEGURANÇA" icon={<ShieldCheck size={15}/>} text="Ações externas e gastos potencialmente consequenciais exigem confirmação."/>
      </section>
    </main>
  </AppShell>;
}

function DashboardCustomizer({ layout, move, reorder, toggle, reset }: { layout: Array<{id:string;hidden:boolean}>; move:(id:string,direction:-1|1)=>void; reorder:(fromId:string,toId:string)=>void; toggle:(id:string)=>void; reset:()=>void }) {
  const labels: Record<string,string> = {
    "painel-principal": "Painéis centrais",
    "plano": "Plano e funil",
    "metricas": "Indicadores",
    "desempenho": "Desempenho",
    "operacao": "Operação e IA",
    "integracoes": "Integrações e radar",
    "telemetria": "Telemetria",
  };
  const [dragging, setDragging] = useState<string | null>(null);
  return <section className="order-1 mt-3 rounded-xl border border-white/8 bg-black/15 p-3" aria-label="Personalização da Visão Geral">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><p className="font-mono text-[10px] tracking-[.2em] text-red-300">PERSONALIZAÇÃO</p><p className="mt-1 text-xs text-slate-400">Arraste, oculte ou reordene os painéis da Visão Geral.</p></div>
      <button type="button" onClick={reset} className="inline-flex min-h-10 items-center gap-2 rounded-md border border-white/10 px-3 text-xs text-slate-400 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300"><RotateCcw size={13} aria-hidden="true"/> Restaurar</button>
    </div>
    <div className="mt-3 flex flex-wrap gap-2">
      {layout.map((item,index)=><div key={item.id} draggable onDragStart={()=>setDragging(item.id)} onDragOver={(event)=>event.preventDefault()} onDrop={()=>{ if(dragging) reorder(dragging,item.id); setDragging(null); }} className="flex items-center gap-1 rounded-md border border-white/8 bg-black/25 px-2 py-1.5 text-[10px] text-slate-300">
        <GripVertical size={12} className="text-slate-400" aria-hidden="true"/>
        <span className="max-w-28 truncate">{labels[item.id] ?? item.id}</span>
        <button type="button" onClick={()=>move(item.id,-1)} disabled={index===0} aria-label={`Mover ${labels[item.id] ?? item.id} para cima`} className="px-1 text-slate-500 hover:text-white disabled:opacity-30">↑</button>
        <button type="button" onClick={()=>move(item.id,1)} disabled={index===layout.length-1} aria-label={`Mover ${labels[item.id] ?? item.id} para baixo`} className="px-1 text-slate-500 hover:text-white disabled:opacity-30">↓</button>
        <button type="button" onClick={()=>toggle(item.id)} aria-label={item.hidden?`Mostrar ${labels[item.id] ?? item.id}`:`Ocultar ${labels[item.id] ?? item.id}`} className="px-1 text-slate-500 hover:text-white">{item.hidden?<EyeOff size={13}/>:<Eye size={13}/>}</button>
      </div>)}
    </div>
  </section>;
}

function EmptyViz({ label }: { label: string }) { return <div className="grid h-full place-items-center rounded-lg border border-dashed border-white/8 bg-black/15"><div className="text-center"><Database size={18} className="mx-auto text-slate-500"/><p className="mt-2 max-w-[220px] text-[10px] text-slate-400">{label}</p></div></div>; }
function HealthDot({label,ok}:{label:string;ok:boolean}) { return <Led id={`saude-${label}`} estado={ok ? "ok" : "desligado"} rotulo={label} detalhe={ok ? "com dados" : "sem fonte"} />; }
function CoreState({label,value}:{label:string;value:string}) { return <div className="rounded-md border border-white/7 bg-black/20 p-3"><p className="font-mono text-[10px] text-slate-400">{label}</p><p className="mt-1 text-[10px] font-semibold text-white">{value}</p></div>; }
function Terminal({title,icon,text}:{title:string;icon:React.ReactNode;text:string}) { return <article className="ninja-cyber-panel rounded-xl p-4"><div className="flex items-center gap-2 text-red-300">{icon}<span className="font-mono text-[10px] tracking-[.2em]">{title}</span></div><p className="mt-3 font-mono text-[10px] leading-5 text-slate-500">&gt; {text}</p></article>; }
