import {useEffect,useMemo,useState} from "react";
import {BookOpen,CheckCircle2,ExternalLink,GraduationCap} from "lucide-react";
import {EcoPanel} from "@/components/dev-ecosystem/EcoParts";
import {EMPTY_LEARNING_PROGRESS,LEARNING_STORAGE_KEY,LEARNING_TRACKS,learningOverallProgress,learningTrackProgress,parseLearningProgress,toggleLearningLesson,type LearningProgress} from "@/services/learning-hub";
export function LearningHubPanel(){
 const [progress,setProgress]=useState<LearningProgress>(EMPTY_LEARNING_PROGRESS);
 const [ready,setReady]=useState(false);
 const [expanded,setExpanded]=useState<string|null>(LEARNING_TRACKS[0]?.id??null);
 useEffect(()=>{try{setProgress(parseLearningProgress(window.localStorage.getItem(LEARNING_STORAGE_KEY)));}catch{setProgress(EMPTY_LEARNING_PROGRESS);}setReady(true);},[]);
 useEffect(()=>{if(!ready)return;try{window.localStorage.setItem(LEARNING_STORAGE_KEY,JSON.stringify(progress));}catch{/* sessão utilizável, mas sem alegar persistência. */}},[progress,ready]);
 const overall=useMemo(()=>learningOverallProgress(progress),[progress]);
 const toggle=(id:string)=>setProgress((current)=>toggleLearningLesson(current,id));
 return <EcoPanel title="Learning Hub · trilhas de aprendizagem" icon={<GraduationCap size={16}/>}>
  <div className="grid gap-3">
   <div className="rounded-xl border border-white/10 bg-[#050508] p-3">
    <div className="flex items-center justify-between gap-3"><p className="text-sm font-semibold text-white">Seu progresso</p><span className="font-mono text-sm text-emerald-300">{ready?overall.percent+"%":"…"}</span></div>
    <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-emerald-500 transition-[width]" style={{width:overall.percent+"%"}}/></div>
    <p className="mt-2 text-[11px] text-slate-500">{overall.done} de {overall.total} aulas concluídas · salvo neste navegador, neste dispositivo.</p>
   </div>
   {LEARNING_TRACKS.map(track=>{const stats=learningTrackProgress(track,progress);const isOpen=expanded===track.id;return <section key={track.id} className="rounded-xl border border-white/10 bg-[#050508] p-3">
    <button type="button" aria-expanded={isOpen} onClick={()=>setExpanded(isOpen?null:track.id)} className="flex w-full items-start justify-between gap-3 text-left">
     <span className="min-w-0"><span className="block text-sm font-semibold text-white">{track.title}</span><span className="mt-1 block text-xs text-slate-400">{track.description}</span></span>
     <span className="shrink-0 text-right"><span className="block font-mono text-sm text-slate-200">{stats.done}/{stats.total}</span><span className="text-[10px] uppercase tracking-wider text-slate-500">{track.level}</span></span>
    </button>
    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-red-500 transition-[width]" style={{width:stats.percent+"%"}}/></div>
    {isOpen&&<ul className="mt-3 grid gap-2">{track.lessons.map(lesson=>{const done=progress.completedLessonIds.includes(lesson.id);return <li key={lesson.id} className="rounded-lg border border-white/8 p-3">
     <div className="flex items-start gap-2"><button type="button" aria-pressed={done} onClick={()=>toggle(lesson.id)} className={"mt-0.5 shrink-0 "+(done?"text-emerald-400":"text-slate-500 hover:text-white")} aria-label={(done?"Desmarcar ":"Marcar ")+lesson.title+" como concluída"}><CheckCircle2 size={18}/></button>
      <div className="min-w-0 flex-1"><p className={"text-[13px] font-semibold "+(done?"text-emerald-200":"text-slate-100")}>{lesson.title}</p><p className="mt-1 text-[12px] text-slate-400">{lesson.objective}</p><p className="mt-2 text-[11px] text-slate-500"><BookOpen size={11} className="mr-1 inline"/>Prática: {lesson.practice}</p>
       <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px]"><span className="text-slate-500">{lesson.minutes} min</span><a href={lesson.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-red-200 underline-offset-2 hover:underline">{lesson.sourceLabel}<ExternalLink size={11}/></a></div>
      </div>
     </div>
    </li>;})}</ul>}
   </section>;})}
   <p className="text-[11px] text-amber-200/80">Versão inicial local: o progresso não sincroniza entre dispositivos nem entre navegadores. Nenhum curso externo é importado automaticamente; os links abrem materiais oficiais de terceiros.</p>
  </div>
 </EcoPanel>;
}