import { useCallback, useEffect, useMemo, useState } from "react";
import { formatDateLocalized, formatDateTimeLocalized } from "@/i18n/runtime";
import { CheckCircle2, Clock3, ExternalLink, Loader2, RefreshCw, Send, ShieldAlert, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";


type OrganicVia = "search_seo"|"merchant_shopping"|"youtube_video"|"maps_local";
type Connection = { id:string; name:string|null; scopes:string[]; lastVerifiedAt:string|null };
type QueueItem = { id:string; via_utilizada:OrganicVia; status_atual:string; agendado_para:string; tentativas:number; log_erro:string|null; google_resource_id:string|null };

const VIAS: Array<{id:OrganicVia;title:string;detail:string;example:string}> = [
 {id:"search_seo",title:"Pesquisa / SEO",detail:"Sitemap + Search Console. Indexing API só é acionada para tipos oficialmente elegíveis.",example:'{"siteUrl":"https://seu-site.com","sitemapUrl":"https://seu-site.com/sitemap.xml","url":"https://seu-site.com/pagina","contentType":"unsupported"}'},
 {id:"merchant_shopping",title:"Merchant Center",detail:"Produto físico em fonte de dados API do Merchant Center.",example:'{"accountId":"123456","dataSourceId":"789","offerId":"SKU-001","contentLanguage":"pt","feedLabel":"BR","productAttributes":{"title":"Produto","description":"Descrição","link":"https://seu-site.com/p/SKU-001","availability":"IN_STOCK","condition":"NEW"}}'},
 {id:"youtube_video",title:"YouTube",detail:"Envia vídeo do Creator Studio para o canal autorizado.",example:'{"videoUrl":"https://seu-site.com/video.mp4","title":"Título","description":"Descrição","categoryId":"22","privacyStatus":"private"}'},
 {id:"maps_local",title:"Perfil da Empresa",detail:"Somente negócio com endereço local e localização autorizada.",example:'{"hasLocalAddress":true,"accountId":"123","locationId":"456","post":{"languageCode":"pt-BR","summary":"Novidade no negócio","topicType":"STANDARD","callToAction":{"actionType":"LEARN_MORE","url":"https://seu-site.com"}}}'},
];

export function OrganicPublicationPanel({ projectId }:{projectId?:string}) {
 const [connections,setConnections]=useState<Connection[]>([]);
 const [queue,setQueue]=useState<QueueItem[]>([]);
 const [drafts,setDrafts]=useState<Record<string,string>>({});
 const [loading,setLoading]=useState(false);
 const [message,setMessage]=useState<string|null>(null);

 const load=useCallback(async()=>{if(!projectId)return;const {data}=await supabase.auth.getSession();const token=data.session?.access_token;if(!token)return;setLoading(true);try{const [s,q]=await Promise.all([fetch("/api/organic-publication/status?projectId="+encodeURIComponent(projectId),{headers:{Authorization:"Bearer "+token}}),fetch("/api/organic-publication/queue?projectId="+encodeURIComponent(projectId),{headers:{Authorization:"Bearer "+token}})]);const sp=await s.json() as {connections?:Connection[]};const qp=await q.json() as {queue?:QueueItem[]};setConnections(sp.connections??[]);setQueue(qp.queue??[]);}finally{setLoading(false);}},[projectId]);
 useEffect(()=>{void load();},[load]);
 const connection=connections[0];
 const grouped=useMemo<Record<string,QueueItem[]>>(()=>Object.fromEntries(VIAS.map(v=>[v.id,queue.filter(q=>q.via_utilizada===v.id).slice(0,5)])),[queue]);

 const connect=async()=>{if(!projectId){setMessage("Projeto não selecionado.");return;}const {data}=await supabase.auth.getSession();const token=data.session?.access_token;if(!token){setMessage("Sessão não encontrada.");return;}const response=await fetch("/api/integrations/oauth/start?projectId="+encodeURIComponent(projectId)+"&provider=google-organic&mode=json",{headers:{Authorization:"Bearer "+token}});const body=await response.json() as {authorizationUrl?:string;error?:string};if(!response.ok||!body.authorizationUrl){setMessage(body.error==="oauth_provider_not_configured"?"OAuth Google Orgânico ainda não foi configurado no servidor.":"Não foi possível iniciar a conexão.");return;}window.location.href=body.authorizationUrl;};
 const enqueue=async(via:OrganicVia)=>{if(!projectId||!connection){setMessage("Conecte uma conta Google Orgânico antes de enfileirar.");return;}try{const payload=JSON.parse(drafts[via]||"{}") as Record<string,unknown>;const {data}=await supabase.auth.getSession();const token=data.session?.access_token;if(!token)throw new Error("Sessão não encontrada.");const response=await fetch("/api/organic-publication/queue",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({projectId,via,connectionId:connection.id,payload})});const body=await response.json() as {error?:string};if(!response.ok)throw new Error(body.error??"Falha ao enfileirar.");setMessage("Publicação enfileirada. O worker executará quando chegar o horário.");await load();}catch(e){setMessage(e instanceof Error?e.message:"JSON inválido.");}};

 return <section className="mt-8 rounded-2xl border border-red-400/15 bg-red-500/[.025] p-5">
  <div className="flex flex-wrap items-start justify-between gap-3">
   <div><p className="font-mono text-[10px] tracking-[.18em] text-red-300">CAMPANHAS · PUBLICAÇÃO GRATUITA</p><h2 className="mt-1 text-lg font-semibold text-white">Fila orgânica oficial</h2><p className="mt-2 max-w-3xl text-xs leading-5 text-slate-400">Publicar é grátis, mas o Google decide quando e onde mostrar. Resultados orgânicos levam tempo.</p></div>
   <div className="flex items-center gap-2">{connection?<span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/20 bg-emerald-500/10 px-2.5 py-1 text-[10px] text-emerald-200"><CheckCircle2 size={12}/> CONECTADA · OBSERVADO</span>:<button type="button" onClick={connect} className="inline-flex items-center gap-2 rounded-lg bg-red-500 px-3 py-2 text-xs font-medium text-white"><ExternalLink size={13}/>Conectar Google</button>}<button type="button" onClick={()=>void load()} className="rounded-lg border border-white/10 p-2 text-slate-400" aria-label="Atualizar fila"><RefreshCw size={14}/></button></div>
  </div>
  {!connection&&<div className="mt-4 flex gap-3 rounded-xl border border-amber-400/15 bg-amber-500/[.04] p-3 text-xs text-amber-200"><ShieldAlert size={16} className="shrink-0"/><span>Sem OAuth concluído, nenhuma via é marcada como conectada e nenhuma publicação é executada.</span></div>}
  <div className="mt-5 grid gap-4 xl:grid-cols-2">
   {VIAS.map(v=> <article key={v.id} className="rounded-xl border border-white/10 bg-black/20 p-4">
    <div className="flex items-start justify-between gap-3"><div><h3 className="text-sm font-semibold text-white">{v.title}</h3><p className="mt-1 text-[11px] leading-5 text-slate-500">{v.detail}</p></div><span className={connection?"text-emerald-300":"text-amber-300"}>{connection?"CONECTADA":"AGUARDANDO CONEXÃO"}</span></div>
    <textarea value={drafts[v.id]??v.example} onChange={e=>setDrafts(d=>({...d,[v.id]:e.target.value}))} rows={5} className="mt-3 w-full rounded-lg border border-white/10 bg-black/30 p-3 font-mono text-[10px] text-slate-300 outline-none" />
    <button type="button" onClick={()=>void enqueue(v.id)} disabled={!connection||loading} className="mt-2 inline-flex items-center gap-2 rounded-lg border border-red-400/25 px-3 py-2 text-[11px] text-red-100 disabled:opacity-40"><Send size={13}/>Enfileirar publicação</button>
    <div className="mt-3 space-y-1">{(grouped[v.id]??[]).map(item=><div key={item.id} className="flex items-center justify-between gap-2 rounded-lg border border-white/5 px-2.5 py-2 text-[10px]"><span className="flex items-center gap-1.5">{item.status_atual==="sucesso"?<CheckCircle2 size={12} className="text-emerald-300"/>:item.status_atual==="erro"?<XCircle size={12} className="text-red-300"/>:item.status_atual==="processando"?<Loader2 size={12} className="animate-spin text-cyan-300"/>:<Clock3 size={12} className="text-amber-300"/>}{item.status_atual}</span><span className="text-slate-600">{item.google_resource_id??item.log_erro??formatDateTimeLocalized(item.agendado_para)}</span></div>)}</div>
   </article>)}
  </div>
  {message&&<p className="mt-4 text-xs text-slate-400">{message}</p>}
  <p className="mt-4 text-[10px] leading-4 text-slate-600">A origem do status desta fila é OBSERVADO: banco da fila + resposta da API oficial. Não há promessa de indexação instantânea.</p>
 </section>;
}
