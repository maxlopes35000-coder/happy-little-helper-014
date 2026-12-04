import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpRight, GitPullRequest, RefreshCw } from "lucide-react";
import { useCurrentProject } from "@/lib/ninja-data";
import { getGithubCentral } from "@/lib/project-brain.functions";
import { branchDrift, prMergeState, runStatus, sectionFailure, summarizeCentral } from "@/services/github-central";
import { EcoBadge, EcoPanel } from "./EcoParts";

function when(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";
}

export function GithubCentralPanel() {
  const { data: project } = useCurrentProject();
  const read = useServerFn(getGithubCentral);
  const q = useQuery({
    queryKey: ["github-central", project?.projectId],
    enabled: !!project?.projectId,
    staleTime: 5 * 60_000,
    retry: false,
    queryFn: () => read({ data: { projectId: project!.projectId } }),
  });

  const refresh = (
    <button type="button" onClick={() => void q.refetch()} disabled={q.isFetching}
      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1 text-[12px] text-slate-200 hover:border-(--section-color) disabled:opacity-50">
      <RefreshCw size={12} className={q.isFetching ? "motion-safe:animate-spin" : ""} />Atualizar
    </button>
  );

  return (
    <EcoPanel title="Central GitHub" icon={<GitPullRequest size={16} />} action={refresh}>
      {q.isLoading || !project ? (
        <p className="text-[13px] text-slate-400">Lendo o GitHub…</p>
      ) : q.isError ? (
        <p className="text-[13px] text-amber-200">Não verificado: {q.error instanceof Error ? q.error.message : "a leitura falhou."}</p>
      ) : !q.data?.connected ? (
        <p className="text-[13px] text-slate-300">GitHub não conectado. <Link to="/cerebro-projeto" className="underline">Conectar no Cérebro do Projeto</Link></p>
      ) : (
        <GithubCentralBody data={q.data} />
      )}
    </EcoPanel>
  );
}

type Central = Extract<Awaited<ReturnType<typeof getGithubCentral>>, { connected: true }>;

function GithubCentralBody({ data }: { data: Central }) {
  const prs = data.pulls.map((p) => ({ p, m: prMergeState({ draft: p.draft, mergeable: p.mergeable, mergeableState: p.mergeableState }) }));
  const runs = data.runs.map((r) => ({ r, s: runStatus(r) }));
  const branches = data.branches.map((b) => ({ b, d: branchDrift(b.compare) }));
  const sum = summarizeCentral({ prs: prs.map((x) => x.m), runs: runs.map((x) => x.s), branches: branches.map((x) => x.d) });

  return (
    <div className="grid gap-4">
      <p className="text-[12px] text-slate-500">
        Repositório <span className="font-mono text-slate-300">{data.repository}</span> · principal <span className="font-mono text-slate-300">{data.defaultBranch}</span> · chave Nível {data.level}{data.level < 2 ? " (só leitura — criar branch e PR pelo app exige Nível 2)" : ""} · lido em {when(data.checkedAt)}. Merge e publicação nunca acontecem por aqui.
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {[
          ["PRs abertos", data.pullsStatus === 200 ? data.pulls.length : "—"],
          ["PRs com conflito", data.pullsStatus === 200 ? sum.prsConflict : "—"],
          ["Execuções falhando", data.runsStatus === 200 ? sum.runsFailed : "—"],
          ["Execuções ok", data.runsStatus === 200 ? sum.runsOk : "—"],
          ["Branches muito atrás", data.branchesStatus === 200 ? sum.branchesStale : "—"],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-xl border border-white/8 bg-[#050508] p-2.5">
            <p className="text-[10px] tracking-wider text-slate-500 uppercase">{label}</p>
            <p className="font-mono text-xl text-white">{value}</p>
          </div>
        ))}
      </div>

      <div>
        <h3 className="mb-2 text-[12px] font-semibold tracking-wider text-slate-300 uppercase">Pull requests abertos</h3>
        {data.pullsStatus !== 200 ? <p className="text-[12px] text-amber-200">Não verificado: {sectionFailure(data.pullsStatus)}</p>
          : prs.length === 0 ? <p className="text-[12px] text-slate-400">Nenhum PR aberto (observado agora).</p>
          : (
            <ul className="grid gap-2">
              {prs.map(({ p, m }) => (
                <li key={p.number} className="grid gap-1 rounded-xl border border-white/8 bg-[#050508] p-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <div className="min-w-0">
                    <a href={p.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[14px] font-semibold text-white hover:underline">#{p.number} {p.title}<ArrowUpRight size={12} /></a>
                    <p className="truncate font-mono text-[11px] text-slate-500">{p.head} → {p.base} · {p.author} · atualizado {when(p.updatedAt)}</p>
                    {p.changedFiles !== null && <p className="text-[11px] text-slate-400">{p.changedFiles} arquivos · +{p.additions ?? 0} −{p.deletions ?? 0}</p>}
                  </div>
                  <EcoBadge status={m.status} label={m.label} />
                </li>
              ))}
            </ul>
          )}
      </div>

      <div>
        <h3 className="mb-2 text-[12px] font-semibold tracking-wider text-slate-300 uppercase">GitHub Actions (últimas execuções)</h3>
        {data.runsStatus !== 200 ? <p className="text-[12px] text-amber-200">Não verificado: {sectionFailure(data.runsStatus)}</p>
          : runs.length === 0 ? <p className="text-[12px] text-slate-400">Nenhuma execução registrada no repositório.</p>
          : (
            <ul className="grid gap-1.5">
              {runs.map(({ r, s }) => (
                <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border border-white/8 bg-[#050508] px-3 py-2">
                  <a href={r.url} target="_blank" rel="noreferrer" className="min-w-0 truncate text-[13px] text-slate-200 hover:underline">{r.name} · <span className="font-mono text-[11px] text-slate-500">{r.branch} {r.sha}</span> · <span className="text-[11px] text-slate-500">{when(r.createdAt)}</span></a>
                  <EcoBadge status={s.status} label={s.label} />
                </li>
              ))}
            </ul>
          )}
      </div>

      <div>
        <h3 className="mb-2 text-[12px] font-semibold tracking-wider text-slate-300 uppercase">Branches × principal</h3>
        {data.branchesStatus !== 200 ? <p className="text-[12px] text-amber-200">Não verificado: {sectionFailure(data.branchesStatus)}</p>
          : branches.length === 0 ? <p className="text-[12px] text-slate-400">Só existe a branch principal.</p>
          : (
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {branches.map(({ b, d }) => (
                <li key={b.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border border-white/8 bg-[#050508] px-3 py-2">
                  <span className="min-w-0 truncate font-mono text-[12px] text-slate-200">{b.name}{b.protected ? " 🔒" : ""}</span>
                  <EcoBadge status={d.status} label={d.label} />
                </li>
              ))}
            </ul>
          )}
        <p className="mt-2 text-[11px] text-slate-600">Mostra até 10 branches além da principal.</p>
      </div>
    </div>
  );
}
