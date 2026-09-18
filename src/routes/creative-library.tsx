import { createFileRoute } from "@tanstack/react-router";
import { Film, FolderOpen, Image, Video } from "lucide-react";
import { useEffect, useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { listCreatorProjects, type CreatorProjectRecord } from "../services/ninja-creator-persistence";
import { useCurrentProject } from "../lib/ninja-data";

export const Route = createFileRoute("/creative-library")({ component: CreativeLibraryPage });

function CreativeLibraryPage() {
  const project = useCurrentProject();
  const [projects, setProjects] = useState<CreatorProjectRecord[]>([]);
  const [state, setState] = useState("Carregando biblioteca persistida...");
  useEffect(() => {
    if (!project.data?.projectId) { setState("Nenhum projeto autenticado disponível."); return; }
    listCreatorProjects(project.data.projectId).then((rows) => { setProjects(rows); setState(rows.length ? "Projetos criativos persistidos" : "Nenhum criativo persistido ainda."); }).catch(() => setState("Não foi possível consultar a biblioteca deste projeto."));
  }, [project.data?.projectId]);
  return <AppShell><main className="ninja-system-init mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8"><PageHeader eyebrow="CREATIVE / AD LIBRARY" title="Biblioteca de Criativos" description="Projetos e estados persistidos do Creator Studio. Arquivos inexistentes não são fabricados na interface."/><div className="mt-6 grid gap-4 md:grid-cols-3"><Stat icon={<Film/>} label="PROJETOS" value={String(projects.length)}/><Stat icon={<Image/>} label="ASSETS" value="Dados insuficientes"/><Stat icon={<Video/>} label="RENDERS" value="Persistência separada"/></div><section className="mt-6 rounded-2xl border border-white/10 bg-black/25 p-6"><div className="flex items-center gap-3"><FolderOpen className="text-cyan-300"/><div><p className="text-xs tracking-[.18em] text-slate-500">PERSISTENCE LIBRARY</p><h2 className="text-xl font-semibold text-white">{state}</h2></div></div>{projects.length ? <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{projects.map((item)=><article key={item.id} className="rounded-xl border border-white/10 bg-white/[.02] p-4"><p className="font-medium text-white">{item.name}</p><p className="mt-2 text-xs text-slate-500">{item.format} • {item.preset}</p><p className="mt-3 text-[10px] uppercase tracking-[.16em] text-cyan-300">{item.status}</p></article>)}</div> : <div className="mt-5 rounded-xl border border-dashed border-white/10 p-8 text-center text-sm text-slate-500">A biblioteca ficará preenchida quando houver projetos/ativos reais persistidos.</div>}</section></main></AppShell>;
}
function Stat({icon,label,value}:{icon:React.ReactNode;label:string;value:string}){return <article className="rounded-2xl border border-white/10 bg-black/25 p-5"><div className="text-cyan-300">{icon}</div><p className="mt-3 text-[10px] tracking-[.18em] text-slate-500">{label}</p><p className="mt-2 text-lg font-semibold text-white">{value}</p></article>}
