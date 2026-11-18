import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { getFactoryEngines } from "@/lib/promax-factory.functions";
import { factoryEngines, factoryLinks, usageSummary } from "@/services/promax-factory-infra";
import { sanitizeFields } from "@/services/promax-factory";

const card = "rounded-2xl border border-white/10 bg-white/[.02] p-4";
const tone = { pronto: "text-emerald-300", "sem chave": "text-amber-300", desligado: "text-slate-500" } as const;

export function FactoryInfra({ pid }: { pid: string }) {
  const fetchEngines = useServerFn(getFactoryEngines);
  const engines = useQuery({ queryKey: ["factory-engines"], queryFn: () => fetchEngines() });
  const runs = useQuery({ queryKey: ["factory-runs-usage", pid], queryFn: async () => {
    const { data, error } = await supabase.from("factory_image_runs").select("created_at, mode").eq("project_id", pid).order("created_at", { ascending: false }).limit(500);
    if (error) throw error; return data;
  } });
  const brief = useQuery({ queryKey: ["factory-last-brief", pid], queryFn: async () => {
    const { data, error } = await supabase.from("production_briefs").select("title, fields").eq("project_id", pid).order("updated_at", { ascending: false }).limit(1).maybeSingle();
    if (error) throw error; return data;
  } });
  const usage = runs.data ? usageSummary(runs.data) : null;
  const fields = brief.data ? sanitizeFields(brief.data.fields) : null;
  return <div className="grid gap-4 lg:grid-cols-2">
    <section className={card}>
      <p className="text-xs tracking-widest text-slate-400">F · MOTORES GRÁTIS</p>
      {engines.error ? <p className="mt-2 text-xs text-amber-300">Não verificado: não consegui ler os motores agora.</p> : !engines.data ? <p className="mt-2 text-xs text-slate-500">Verificando…</p> :
        <ul className="mt-3 space-y-2">{factoryEngines(engines.data).map((e) => <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/5 pb-2 text-sm">
          <span className="text-white">{e.label} <span className="text-xs text-slate-500">· {e.provider}</span></span>
          <span className={`text-xs font-semibold ${tone[e.state]}`}>{e.state.toUpperCase()}</span>
          <span className="w-full text-[11px] text-slate-500">{e.note}</span>
        </li>)}</ul>}
    </section>
    <section className={card}>
      <p className="text-xs tracking-widest text-slate-400">F · FILA E USO (30 DIAS)</p>
      {runs.error ? <p className="mt-2 text-xs text-amber-300">Não verificado.</p> : !usage ? <p className="mt-2 text-xs text-slate-500">Carregando…</p> : <>
        <p className="mt-3 text-3xl font-semibold text-white">{usage.total}</p>
        <p className="text-xs text-slate-400">imagens geradas · OBSERVADO (histórico salvo)</p>
        <p className="mt-2 text-xs text-slate-400">{Object.entries(usage.byMode).map(([m, n]) => `${m}: ${n}`).join(" · ") || "Nenhuma geração ainda."}</p>
        <p className="mt-3 text-sm text-emerald-300">Custo: {usage.cost}</p>
        <p className="mt-1 text-[11px] text-slate-500">Uma geração por clique; a fila é a ordem dos seus cliques. Arquivos ficam no Cofre de mídia privado do projeto.</p>
      </>}
    </section>
    <section className={`${card} lg:col-span-2`}>
      <p className="text-xs tracking-widest text-slate-400">G · LIGAR COM OS OUTROS MÓDULOS</p>
      <p className="mt-1 text-xs text-slate-500">{brief.data ? `Baseado no brief mais recente: ${brief.data.title}` : "Crie um brief para as sugestões usarem país e produto."} Os botões só abrem as telas; nada é publicado ou gasto.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{factoryLinks(fields).map((l) => <Link key={l.to} to={l.to} className="min-h-11 rounded-xl border border-white/10 p-3 hover:bg-white/5">
        <p className="text-sm text-white">{l.label}</p><p className="text-[11px] text-slate-400">{l.why}</p>
      </Link>)}</div>
    </section>
  </div>;
}
