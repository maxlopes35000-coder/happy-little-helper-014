import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";

const providers=["Meta Ads","Google Ads","TikTok","Shopify","WooCommerce","Stripe","Mercado Pago","Hotmart","Kiwify","Webhooks"];
export const Route=createFileRoute("/integrations")({component:IntegrationsPage});
function IntegrationsPage(){const [selected,setSelected]=useState<string|null>(null);const [state,setState]=useState<"idle"|"loading"|"error">("idle");
const configure=(name:string)=>{setSelected(name);setState("loading");console.log("[Integrations] adapter configuration requested",name);setTimeout(()=>setState("error"),500)};
return <AppShell><main className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8"><PageHeader eyebrow="CENTRO DE INTEGRAÇÕES" title="Sistemas e provedores" description="Nenhum provedor é exibido como conectado até autenticação e sincronização reais serem configuradas."/>
<div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{providers.map(p=><article key={p} className="rounded-2xl border border-white/10 bg-black/25 p-5"><h2 className="font-semibold text-white">{p}</h2><p className="mt-2 text-xs text-red-300">NÃO CONECTADO</p><p className="mt-3 text-sm text-slate-400">Adapter preparado. OAuth/API e permissões ainda não configurados.</p><button disabled={state==="loading"&&selected===p} onClick={()=>configure(p)} className="mt-5 rounded-lg border border-red-400/30 px-3 py-2 text-xs text-red-100 disabled:opacity-50">{state==="loading"&&selected===p?"Verificando...":"Configurar adapter"}</button></article>)}</div>
{selected&&<section className="mt-6 rounded-2xl border border-amber-400/20 bg-amber-500/[.04] p-5"><h2 className="font-semibold">{selected}</h2><p className="mt-2 text-sm text-slate-400">{state==="loading"?"Verificando configuração...":"CONFIGURATION REQUIRED — faltam credenciais autorizadas e configuração do provider. Nenhuma conexão foi fingida."}</p></section>}</main></AppShell>}