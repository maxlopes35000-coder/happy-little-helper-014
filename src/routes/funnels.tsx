import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { useCreateFunnelDefinition, useDeleteFunnelDefinition, useFunnelDefinitions, useLeads } from "../lib/ninja-crud";

export const Route=createFileRoute("/funnels")({component:FunnelsPage});

const canonicalStages=[["new","LEAD"],["qualified","QUALIFICADO"],["proposal","CHECKOUT / PROPOSTA"],["won","COMPRADO"],["lost","PERDIDO"]] as const;

function FunnelsPage(){
 const {data:project}=useCurrentProject();
 const projectId=project?.projectId;
 const leads=useLeads(projectId);
 const funnels=useFunnelDefinitions(projectId);
 const create=useCreateFunnelDefinition(projectId);
 const remove=useDeleteFunnelDefinition(projectId);
 const [name,setName]=useState("");
 const [message,setMessage]=useState("");
 const rows=leads.data??[];

 const createFunnel=async()=>{
   const trimmed=name.trim();
   if(!trimmed)return;
   try{
     await create.mutateAsync({
       name:trimmed,
       stages:canonicalStages.map(([id,label],order)=>({id,label,order})),
     });
     setName("");
     setMessage("Funil configurável salvo no projeto.");
   }catch(error){setMessage(error instanceof Error?error.message:"Não foi possível salvar o funil.");}
 };

 return <AppShell><main className="ninja-system-init mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
  <PageHeader eyebrow="NINJA FUNNELS" title="Funil real de contatos" description="Cada etapa exibida vem do contato persistido. A definição do funil é configurável e não cria contatos de demonstração."/>
  <section className="mt-6 grid gap-5 lg:grid-cols-[1fr_360px]">
   <article className="ninja-metric-panel rounded-2xl p-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="ninja-section-label">DEFINIÇÕES REAIS</p><h2 className="mt-2 text-xl font-semibold text-white">Funis configurados</h2></div><span className="text-xs text-slate-500">{funnels.data?.length??0} definições</span></div>
    <div className="mt-4 space-y-2">
     {funnels.data?.length ? funnels.data.map(f=><div key={f.id} className="rounded-xl border border-white/10 p-4"><div className="flex items-center justify-between gap-3"><p className="font-medium text-white">{f.name}</p><button onClick={()=>remove.mutate(f.id)} className="text-xs text-red-300">Excluir</button></div><div className="mt-3 flex flex-wrap gap-2">{[...f.stages].sort((a,b)=>a.order-b.order).map(s=><span key={s.id} className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300">{s.order+1}. {s.label}</span>)}</div></div>) : <p className="rounded-xl border border-white/10 p-5 text-sm text-slate-500">Nenhuma definição persistida. Configure o primeiro funil abaixo.</p>}
    </div>
   </article>
   <article className="ninja-panel rounded-2xl p-5">
    <p className="ninja-section-label">CONFIGURAR FUNIL</p>
    <h2 className="mt-2 text-lg font-semibold text-white">Nova sequência</h2>
    <input value={name} onChange={e=>setName(e.target.value)} placeholder="Nome do funil" className="mt-4 w-full rounded-lg border border-white/10 bg-black/30 p-3 text-sm text-white"/>
    <div className="mt-4 space-y-2">{canonicalStages.map(([id,label],i)=><div key={id} className="flex items-center gap-3 rounded-lg border border-white/10 p-3 text-xs text-slate-300"><span className="font-mono text-slate-500">{i+1}</span><span>{label}</span><span className="ml-auto text-[10px] text-cyan-300">{id}</span></div>)}</div>
    <button onClick={createFunnel} disabled={!name.trim()||create.isPending} className="mt-4 w-full rounded-lg bg-red-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-40">{create.isPending?"SALVANDO…":"SALVAR FUNIL"}</button>
    {message&&<p className="mt-3 text-xs text-slate-400">{message}</p>}
   </article>
  </section>
  <section className="mt-6 grid gap-3 md:grid-cols-5">{canonicalStages.map(([id,label])=><article key={id} className="ninja-metric-panel rounded-2xl p-4"><p className="text-[10px] tracking-[.14em] text-slate-500">{label}</p><p className="mt-3 text-3xl font-semibold text-white">{rows.filter(r=>r.stage===id).length}</p><p className="mt-2 text-[10px] text-cyan-300">{leads.isLoading?"AGUARDANDO":"OBSERVADO"}</p></article>)}</section>
  <section className="mt-6 rounded-2xl border border-white/10 bg-black/20 p-5"><div className="flex items-center justify-between"><div><p className="ninja-section-label">CONTATOS REAIS</p><h2 className="mt-2 text-xl font-semibold text-white">Posição atual de cada contato</h2></div><span className="font-mono text-[10px] text-slate-500">{rows.length} CONTATOS OBSERVADOS</span></div>
   {!rows.length&&!leads.isLoading?<p className="mt-5 rounded-xl border border-white/10 p-6 text-sm text-slate-500">Nenhum contato persistido ainda. O funil permanece vazio em vez de criar dados de exemplo.</p>:<div className="mt-5 grid gap-3">{rows.map(r=><div key={r.id} className="grid gap-3 rounded-xl border border-white/10 bg-black/20 p-4 md:grid-cols-[1fr_190px_120px]"><div><p className="text-sm font-medium text-white">{r.name}</p><p className="text-xs text-slate-500">{r.email??"Sem e-mail"}{r.source?" · "+r.source:""}</p></div><span className="text-xs text-cyan-300">{canonicalStages.find(([id])=>id===r.stage)?.[1]??r.stage}</span><span className="text-xs text-slate-400">PONTUAÇÃO {r.score}/100</span></div>)}</div>}
  </section>
 </main></AppShell>;
}
