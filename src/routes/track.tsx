import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";

const events=["page_view","lead","checkout_started","purchase"];
export const Route=createFileRoute("/track")({component:TrackPage});
function TrackPage(){const [source,setSource]=useState("");const [saved,setSaved]=useState(false);const [error,setError]=useState("");
const submit=()=>{setError("");setSaved(false);if(!source.trim()){setError("Informe uma origem de evento antes de continuar.");return;}console.log("[NinjaTrack] source configuration validated");setSaved(true)};
return <AppShell><main className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8"><PageHeader eyebrow="NINJA TRACK" title="Motor de Tracking" description="Arquitetura para eventos, UTMs e fontes de conversão. Nenhum pixel externo é enviado sem configuração real."/>
<div className="mt-6 grid gap-6 lg:grid-cols-2"><section className="rounded-2xl border border-white/10 bg-black/25 p-6"><h2 className="font-semibold">Taxonomia de eventos</h2><div className="mt-4 flex flex-wrap gap-2">{events.map(e=><span key={e} className="rounded-full border border-red-400/20 px-3 py-2 text-xs text-red-100">{e}</span>)}</div><p className="mt-5 text-sm text-slate-400">Os eventos serão armazenados como dados observados somente depois que uma fonte real estiver conectada.</p></section>
<section className="rounded-2xl border border-white/10 bg-black/25 p-6"><h2 className="font-semibold">Configurar origem</h2><label className="mt-5 block text-sm text-slate-300">Nome da origem<input value={source} onChange={e=>setSource(e.target.value)} placeholder="Ex.: meu checkout" className="mt-2 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-3 text-white"/></label>{error&&<p className="mt-3 text-sm text-red-300">{error}</p>}{saved&&<p className="mt-3 text-sm text-emerald-300">Configuração local validada. Integração externa ainda não conectada.</p>}<button onClick={submit} className="mt-5 rounded-lg bg-red-500 px-4 py-3 text-sm font-medium text-white">Validar origem</button></section></div></main></AppShell>}