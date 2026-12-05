import { ShieldCheck, Users } from "lucide-react";
import { EcoBadge, EcoPanel } from "./EcoParts";
import { DEV_SPECIALISTS, specialistAvailability } from "@/services/dev-specialists";

export function SpecialistsPanel() {
  return (
    <EcoPanel title="Especialistas de engenharia" icon={<Users size={16} />}>
      <p className="mb-3 text-[12px] text-slate-400">
        Nenhum especialista roda sozinho dentro do app ainda. Cada um indica a ferramenta para você usar, o que pode fazer e o que precisa da sua aprovação. Uma resposta em texto não conta como tarefa concluída: só a evidência (testes, diff, PR).
      </p>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {DEV_SPECIALISTS.map((s) => {
          const av = specialistAvailability(s);
          return (
            <article key={s.id} className="rounded-xl border border-white/8 bg-[#050508] p-4 transition-colors motion-safe:duration-300 hover:border-(--section-color)/50">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                <h3 className="min-w-0 truncate text-[15px] font-semibold text-white">{s.name}</h3>
                <EcoBadge status={av.status} label={av.label} />
              </div>
              <p className="mt-1 text-[12px] text-slate-400">{av.reason}</p>
              <dl className="mt-3 grid gap-1.5 text-[12px]">
                <div><dt className="inline text-slate-500">Ferramentas: </dt><dd className="inline text-slate-200">{av.tools.join(", ")}</dd></div>
                <div><dt className="inline text-slate-500">Permissões: </dt><dd className="inline text-slate-300">{s.permissions}</dd></div>
                <div><dt className="inline text-slate-500">Tarefas: </dt><dd className="inline text-slate-300">{s.tasks.join(" · ")}</dd></div>
                <div><dt className="inline text-slate-500">Limites: </dt><dd className="inline text-slate-300">{s.limitations}</dd></div>
                <div><dt className="inline text-slate-500">Histórico e resultado: </dt><dd className="inline text-slate-500">nenhuma execução registrada no app.</dd></div>
              </dl>
              {s.needsApproval.length > 0 && (
                <p className="mt-3 flex gap-1.5 text-[12px] text-amber-200"><ShieldCheck size={13} className="mt-0.5 shrink-0" />Precisa da sua aprovação: {s.needsApproval.join(", ")}</p>
              )}
            </article>
          );
        })}
      </div>
    </EcoPanel>
  );
}
