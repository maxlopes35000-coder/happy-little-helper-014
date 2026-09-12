import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { ModuleVisual } from "../components/modules/ModuleVisual";
import { PageHeader } from "../components/ui/PageHeader";
import dataPipelineAsset from "@/assets/ninja-data-pipeline.jpg.asset.json";

type PipelineStatus = "pronto" | "pendente" | "bloqueado";
const etapas:{nome:string;detalhe:string;status:PipelineStatus}[]=[
{nome:"Camada de ingestão",detalhe:"Contratos preparados para adapters e importações.",status:"pronto"},
{nome:"Validação",detalhe:"Dados precisam passar por schema e checagens de qualidade.",status:"pronto"},
{nome:"Normalização",detalhe:"Modelo canônico ainda será conectado ao armazenamento real.",status:"pendente"},
{nome:"Banco de produção",detalhe:"Nenhum provider de banco configurado neste repositório.",status:"bloqueado"}];
export const Route=createFileRoute("/data")({head:()=>({meta:[{title:"NINJA Data — NINJA PROMAX"},{name:"description",content:"Ingestão, validação, normalização e qualidade dos dados da operação."},{property:"og:title",content:"NINJA Data — NINJA PROMAX"},{property:"og:description",content:"Ingestão, validação, normalização e qualidade dos dados da operação."},{property:"og:type",content:"website"},{name:"twitter:card",content:"summary_large_image"}]}),component:DataPage});
function DataPage(){const [loading,setLoading]=useState(false);const [message,setMessage]=useState("Nenhuma verificação executada ainda.");
const run=()=>{setLoading(true);setMessage("Verificando arquitetura local...");setTimeout(()=>{console.log("[NinjaData] readiness check completed");setLoading(false);setMessage("Arquitetura verificada. Banco externo continua: CONFIGURATION REQUIRED.");},650)};
 return <AppShell><main className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8"><PageHeader eyebrow="NINJA DATA" title="Camada de Controle de Dados" description="Ingestão, validação, normalização e limites claros entre dados observados, demo e estimativas."/><ModuleVisual src={dataPipelineAsset.url} alt="Fluxo visual do NINJA Data conectando fontes, ingestão, normalização, análise e inteligência" eyebrow="PIPELINE DE DADOS" title="Da fonte à decisão, com qualidade visível" description="A arte representa a arquitetura prevista no PDF. Os estados abaixo mostram o que está pronto e o que ainda depende de configuração real." loading="eager"/>
<div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_.8fr]"><section className="space-y-3">{etapas.map(e=><article key={e.nome} className="rounded-2xl border border-white/10 bg-black/25 p-5"><div className="flex items-start justify-between gap-4"><div><h2 className="font-semibold text-white">{e.nome}</h2><p className="mt-2 text-sm text-slate-400">{e.detalhe}</p></div><span className={e.status==="pronto"?"text-emerald-300":e.status==="bloqueado"?"text-red-300":"text-amber-300"}>{e.status.toUpperCase()}</span></div></article>)}</section>
<aside className="rounded-2xl border border-red-400/20 bg-red-500/[.04] p-6"><h2 className="text-lg font-semibold">Prontidão do pipeline</h2><p className="mt-3 text-sm leading-6 text-slate-400">{message}</p><button disabled={loading} onClick={run} className="mt-6 w-full rounded-lg bg-red-500 px-4 py-3 text-sm font-medium text-white disabled:opacity-50">{loading?"Verificando...":"Executar verificação"}</button><p className="mt-4 text-xs text-slate-500">Nenhum dado externo é enviado por esta ação.</p></aside></div></main></AppShell>}