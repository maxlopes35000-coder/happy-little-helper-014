import { ArrowUpRight, GitPullRequest, Network } from "lucide-react";
import { EcoBadge, EcoPanel } from "./EcoParts";
import {
  GRAPHIFY_BLOCKED_TOOLS, GRAPHIFY_CLIENT_PR, GRAPHIFY_MAIN_EVIDENCE, GRAPHIFY_STATES, GRAPHIFY_STATE_INFO, deriveGraphifyState,
} from "@/services/graphify-connection-state";

export function GraphifyConnectionPanel() {
  const state = deriveGraphifyState(GRAPHIFY_MAIN_EVIDENCE);
  const info = GRAPHIFY_STATE_INFO[state];
  return (
    <EcoPanel title="Graphify — mapa do código" icon={<Network size={16} />} action={<EcoBadge status={info.status} label={info.label} />}>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-3">
          <p className="text-[13px] text-slate-300">{info.meaning}</p>
          <div className="rounded-xl border border-amber-400/30 bg-amber-400/5 p-3 text-[12px] text-amber-100">
            <p className="flex items-center gap-1.5 font-semibold"><GitPullRequest size={13} />A conexão está sendo construída no PR #{GRAPHIFY_CLIENT_PR.number}</p>
            <p className="mt-1 text-amber-100/80">O botão Conectar Graphify aparece aqui quando esse trabalho for revisado e aprovado por você. Até lá, nenhum estado verde é mostrado.</p>
            <a href={GRAPHIFY_CLIENT_PR.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 underline-offset-2 hover:underline">Ver o PR no GitHub<ArrowUpRight size={12} /></a>
          </div>
          <div className="text-[12px] text-slate-400">
            <p className="font-semibold text-slate-300">Toda análise do Graphify vai mostrar</p>
            <ul className="mt-1 grid gap-0.5">
              <li>· repositório e commit analisados, e quando o índice foi atualizado;</li>
              <li>· arquivos encontrados;</li>
              <li>· o que é evidência (vinda do Graphify com arquivo) e o que é hipótese da IA;</li>
              <li>· aviso: análise estática não comprova o comportamento em produção.</li>
            </ul>
            <p className="mt-2">Bloqueadas na primeira fase: {GRAPHIFY_BLOCKED_TOOLS.join(", ")} (escrita compartilhada).</p>
          </div>
        </div>
        <div>
          <p className="mb-2 text-[11px] font-semibold tracking-[.14em] text-slate-500 uppercase">Estados possíveis</p>
          <ul className="grid gap-1.5">
            {GRAPHIFY_STATES.map((s) => (
              <li key={s} className={`grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2 rounded-lg border p-2 ${s === state ? "border-(--section-color)/60 bg-white/[.03]" : "border-white/5"}`}>
                <EcoBadge status={GRAPHIFY_STATE_INFO[s].status} label={GRAPHIFY_STATE_INFO[s].label} />
                <span className="min-w-0 text-[12px] text-slate-400">{GRAPHIFY_STATE_INFO[s].meaning}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </EcoPanel>
  );
}
