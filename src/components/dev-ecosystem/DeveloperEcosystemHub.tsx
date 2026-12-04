import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpRight, Bot, CheckCircle2, CircleDashed, Cpu, GitBranch, Network, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { EcoBadge, EcoPanel } from "./EcoParts";
import { ECO_TONE } from "./eco-tones";
import { GithubCentralPanel } from "./GithubCentralPanel";
import { LearningHubPanel } from "./LearningHubPanel";
import { SupervisedOrchestrationPanel } from "./SupervisedOrchestrationPanel";
import { useCurrentProject } from "@/lib/ninja-data";
import { getEcosystemSecretPresence } from "@/lib/developer-ecosystem.functions";
import {
  AGENT_ADAPTERS, AGENT_ROLES, ECO_MODULES, ECO_STATUS_LABEL, MCP_CATALOG, POSTFLIGHT_STEPS, PREFLIGHT_STEPS,
  agentAvailability, countStatuses, moduleStatus, suggestAgents, type EcoSignals, type GithubBrainSignal,
} from "@/services/developer-ecosystem";

function useSignals(): { signals: EcoSignals; loading: boolean } {
  const { data: project, isLoading: projectLoading } = useCurrentProject();
  const presence = useServerFn(getEcosystemSecretPresence);
  const brain = useQuery({
    queryKey: ["eco-brain", project?.projectId, project?.organizationId],
    enabled: !!project?.projectId,
    queryFn: async (): Promise<GithubBrainSignal> => {
      const { data: owner, error: roleError } = await supabase.rpc("has_org_role", { _org: project!.organizationId, _roles: ["Owner"] });
      if (roleError || owner !== true) return "nao_verificado";
      const { data, error } = await supabase.from("github_brain_connections").select("status").eq("project_id", project!.projectId).maybeSingle();
      if (error) return "nao_verificado";
      return data?.status === "connected" ? "conectado" : "nao_conectado";
    },
  });
  const secrets = useQuery({
    queryKey: ["eco-secrets", project?.projectId],
    enabled: !!project?.projectId,
    queryFn: async () => (await presence({ data: { projectId: project!.projectId } })).present,
  });
  return {
    loading: projectLoading || brain.isLoading || secrets.isLoading,
    signals: {
      githubBrain: brain.isSuccess ? brain.data : "nao_verificado",
      secretsPresent: secrets.isSuccess ? secrets.data : null,
    },
  };
}

export function DeveloperEcosystemHub() {
  const { signals, loading } = useSignals();
  const counts = countStatuses(signals);

  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(["verde", "amarelo", "vermelho", "cinza"] as const).map((s) => (
          <div key={s} className={`rounded-xl border p-3 ${ECO_TONE[s]}`}>
            <p className="text-[10px] font-semibold tracking-[.18em] uppercase">{ECO_STATUS_LABEL[s].split(" · ")[0]}</p>
            <p className="mt-1 font-mono text-2xl text-white">{loading ? "…" : counts[s]}</p>
            <p className="text-[11px] opacity-80">{ECO_STATUS_LABEL[s].split(" · ")[1]}</p>
          </div>
        ))}
      </div>
      <p className="text-[12px] text-slate-500">
        Contagem dos 10 módulos a partir de código, testes e conexões verificados agora. GitHub: {signals.githubBrain === "conectado" ? "conectado" : signals.githubBrain === "nao_conectado" ? "não conectado" : "não verificado"}.
      </p>

      <EcoPanel title="Módulos do ecossistema" icon={<Cpu size={16} />}>
        <div className="grid gap-3 md:grid-cols-2">
          {ECO_MODULES.map((m) => {
            const st = moduleStatus(m, signals);
            return (
              <article key={m.id} className="rounded-xl border border-white/8 bg-[#050508] p-4">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                  <h3 className="min-w-0 text-[15px] font-semibold text-white">{m.name}</h3>
                  <EcoBadge status={loading ? "cinza" : st.status} short />
                </div>
                <p className="mt-1 text-[13px] text-slate-400">{m.purpose}</p>
                <p className="mt-2 text-[12px] text-slate-300">{loading ? "Verificando…" : st.reason}</p>
                {m.implemented.length > 0 && (
                  <ul className="mt-3 grid gap-1 text-[12px] text-slate-300">
                    {m.implemented.map((i) => <li key={i} className="flex gap-1.5"><CheckCircle2 size={13} className="mt-0.5 shrink-0 text-emerald-400/80" />{i}</li>)}
                  </ul>
                )}
                {m.missing.length > 0 && (
                  <ul className="mt-2 grid gap-1 text-[12px] text-slate-500">
                    {m.missing.map((i) => <li key={i} className="flex gap-1.5"><CircleDashed size={13} className="mt-0.5 shrink-0" />Planejado: {i}</li>)}
                  </ul>
                )}
                {m.reuses.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {m.reuses.map((r) => (
                      <Link key={r.to} to={r.to} className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-[12px] text-slate-200 hover:border-(--section-color)">
                        {r.label}<ArrowUpRight size={12} />
                      </Link>
                    ))}
                  </div>
                )}
                <p className="mt-3 text-[10px] tracking-wider text-slate-600 uppercase">Fase {m.phase}</p>
              </article>
            );
          })}
        </div>
      </EcoPanel>

      <LearningHubPanel />

      <SupervisedOrchestrationPanel />

      <GithubCentralPanel />

      <EcoPanel title="Agentes de programação" icon={<Bot size={16} />}>
        <div className="grid gap-2">
          {AGENT_ADAPTERS.map((a) => {
            const av = agentAvailability(a, signals.secretsPresent);
            return (
              <div key={a.id} className="grid gap-2 rounded-xl border border-white/8 bg-[#050508] p-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-white">{a.name} <span className="text-[11px] font-normal text-slate-500">· {a.vendor} · {a.mode === "servidor" ? "pelo servidor do app" : "assistido"}</span></p>
                  <p className="text-[12px] text-slate-400">{a.howToConnect}</p>
                  <p className="text-[12px] text-slate-500">{av.reason}{a.mayReceiveCode ? " Pode ler o código (provedor privado)." : " Não recebe código pelo app."}</p>
                </div>
                <div className="flex items-start gap-2 sm:flex-col sm:items-end">
                  <EcoBadge status={loading ? "cinza" : av.status} short />
                  <a href={a.docUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[12px] text-slate-300 underline-offset-2 hover:underline">Documentação oficial<ArrowUpRight size={12} /></a>
                </div>
              </div>
            );
          })}
        </div>
      </EcoPanel>

      <EcoPanel title="Equipe de agentes (papéis)" icon={<Network size={16} />}>
        <p className="mb-3 text-[12px] text-slate-500">Cada papel mostra quem pode assumir agora pelo app e quem funciona só no modo assistido. Nada é executado daqui; dois agentes nunca mexem nos mesmos arquivos ao mesmo tempo.</p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {AGENT_ROLES.map((r) => {
            const s = suggestAgents(r, signals.secretsPresent);
            return (
              <div key={r.id} className="rounded-xl border border-white/8 bg-[#050508] p-3">
                <p className="text-[14px] font-semibold text-white">{r.name}</p>
                <p className="text-[12px] text-slate-400">{r.does}</p>
                <p className="mt-2 text-[12px] text-slate-300">Pelo app: {s.ready.length ? s.ready.map((a) => a.name).join(", ") : "nenhum disponível"}</p>
                <p className="text-[12px] text-slate-500">Assistido: {s.assisted.length ? s.assisted.map((a) => a.name).join(", ") : "nenhum"}</p>
              </div>
            );
          })}
        </div>
      </EcoPanel>

      <EcoPanel title="Central MCP" icon={<GitBranch size={16} />}>
        <div className="grid gap-2">
          {MCP_CATALOG.map((s) => (
            <div key={s.id} className="rounded-xl border border-white/8 bg-[#050508] p-3">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                <p className="min-w-0 text-[14px] font-semibold text-white">{s.name} <span className="text-[11px] font-normal text-slate-500">· {s.vendor} · {s.category}</span></p>
                <EcoBadge status="amarelo" short />
              </div>
              <dl className="mt-2 grid gap-x-4 gap-y-1 text-[12px] sm:grid-cols-2">
                <div><dt className="inline text-slate-500">Transporte: </dt><dd className="inline text-slate-300">{s.transport}</dd></div>
                <div><dt className="inline text-slate-500">Acesso: </dt><dd className="inline text-slate-300">{s.auth}</dd></div>
                <div className="sm:col-span-2"><dt className="inline text-slate-500">Ferramentas: </dt><dd className="inline text-slate-300">{s.tools}</dd></div>
                <div className="sm:col-span-2"><dt className="inline text-slate-500">Limitação: </dt><dd className="inline text-slate-400">{s.limitation}</dd></div>
              </dl>
              <a href={s.docUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[12px] text-slate-300 hover:underline">Documentação<ArrowUpRight size={12} /></a>
            </div>
          ))}
        </div>
      </EcoPanel>

      <EcoPanel title="Fluxo obrigatório de mudança" icon={<ShieldCheck size={16} />}>
        <div className="grid gap-4 md:grid-cols-2">
          {[{ t: "Antes de implementar", steps: PREFLIGHT_STEPS }, { t: "Depois de implementar", steps: POSTFLIGHT_STEPS }].map((b) => (
            <div key={b.t}>
              <p className="mb-2 text-[12px] font-semibold tracking-wider text-slate-300 uppercase">{b.t}</p>
              <ol className="grid gap-1.5">
                {b.steps.map((s, i) => (
                  <li key={s} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2 text-[13px] text-slate-300">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full border border-(--section-color)/60 font-mono text-[10px] text-(--section-color)">{i + 1}</span>{s}
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[12px] text-slate-500">
          Regras: segredos só no servidor; código, cursos e páginas externas são dados, nunca ordens; nenhuma operação paga, migração, mudança de produção ou publicação sem a sua autorização; agentes de fora trabalham em branch + Pull Request.
        </p>
      </EcoPanel>
    </div>
  );
}
