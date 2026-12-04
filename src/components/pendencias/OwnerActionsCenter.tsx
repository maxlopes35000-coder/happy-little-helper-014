import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, ChevronDown, ClipboardList } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentProject } from "@/lib/ninja-data";
import { ECO_STATUS_LABEL } from "@/services/developer-ecosystem";
import {
  PENDING_ITEMS, PENDING_MODULES, countPending, filterPending, groupPending, parsePendingSearch,
  type IntegrationState, type PendingFilters, type PendingSignals,
} from "@/services/owner-actions";
import { EcoBadge, EcoPanel } from "@/components/dev-ecosystem/EcoParts";
import { ECO_TONE } from "@/components/dev-ecosystem/eco-tones";

const OWNER_LABEL = { dono: "Você (dono)", sistema: "Construção técnica", provedor: "Provedor externo" } as const;
const PRIORITY_LABEL = { alta: "Alta", media: "Média", baixa: "Baixa" } as const;

function usePendingSignals(): { signals: PendingSignals; loading: boolean; checkedAt: string | null } {
  const { data: project, isLoading } = useCurrentProject();
  const integrations = useQuery({
    queryKey: ["pendencias-readiness", project?.projectId],
    enabled: !!project?.projectId,
    retry: false,
    queryFn: async () => {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("sem sessão");
      const res = await fetch(`/api/integrations/readiness?projectId=${encodeURIComponent(project!.projectId)}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error(`readiness ${res.status}`);
      const body = (await res.json()) as { checkedAt?: string; integrations?: { id: string; status: IntegrationState }[] };
      return { checkedAt: body.checkedAt ?? null, map: Object.fromEntries((body.integrations ?? []).map((i) => [i.id, i.status])) as Record<string, IntegrationState> };
    },
  });
  const github = useQuery({
    queryKey: ["pendencias-github", project?.projectId, project?.organizationId],
    enabled: !!project?.projectId,
    retry: false,
    queryFn: async (): Promise<0 | 1 | 2 | null> => {
      const { data: owner, error: roleError } = await supabase.rpc("has_org_role", { _org: project!.organizationId, _roles: ["Owner"] });
      if (roleError || owner !== true) return null;
      const { data, error } = await supabase.from("github_brain_connections").select("status, level").eq("project_id", project!.projectId).maybeSingle();
      if (error) return null;
      if (!data || data.status !== "connected") return 0;
      return data.level === 2 ? 2 : 1;
    },
  });
  return {
    loading: isLoading || integrations.isLoading || github.isLoading,
    checkedAt: integrations.data?.checkedAt ?? null,
    signals: {
      integrations: integrations.isSuccess ? integrations.data.map : null,
      githubLevel: github.isSuccess ? github.data : null,
    },
  };
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: readonly (readonly [string, string])[] }) {
  return (
    <label className="grid gap-1 text-[11px] tracking-wider text-slate-500 uppercase">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-white/10 bg-[#050508] px-2.5 py-2 text-[13px] tracking-normal text-slate-200 normal-case focus:border-(--section-color) focus:outline-hidden">
        <option value="">Todos</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

export function OwnerActionsCenter({ filters }: { filters: PendingFilters }) {
  const navigate = useNavigate({ from: "/pendencias" });
  const { signals, loading, checkedAt } = usePendingSignals();
  const counts = countPending(PENDING_ITEMS, signals);
  const rows = filterPending(PENDING_ITEMS, signals, filters);
  const groups = groupPending(rows);
  const [open, setOpen] = useState<string | null>(null);

  const set = (key: "modulo" | "prioridade" | "responsavel" | "externo", v: string) =>
    void navigate({ to: ".", search: (prev) => parsePendingSearch({ ...prev, [key]: v || undefined }) });

  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-xl border border-(--section-color)/40 bg-[#0D0E12] p-3">
          <p className="text-[10px] font-semibold tracking-[.18em] text-slate-400 uppercase">Dependem de você</p>
          <p className="mt-1 font-mono text-2xl text-white">{loading ? "…" : counts.donoAberto}</p>
          <p className="text-[11px] text-slate-500">ações abertas</p>
        </div>
        {(["verde", "amarelo", "vermelho", "cinza"] as const).map((s) => (
          <div key={s} className={`rounded-xl border p-3 ${ECO_TONE[s]}`}>
            <p className="text-[10px] font-semibold tracking-[.18em] uppercase">{ECO_STATUS_LABEL[s].split(" · ")[0]}</p>
            <p className="mt-1 font-mono text-2xl text-white">{loading ? "…" : counts[s]}</p>
            <p className="text-[11px] opacity-80">{ECO_STATUS_LABEL[s].split(" · ")[1]}</p>
          </div>
        ))}
      </div>
      <p className="text-[12px] text-slate-500">
        Estados lidos agora{checkedAt ? ` (${new Date(checkedAt).toLocaleString("pt-BR", { timeZone: "UTC" })} UTC)` : ""}: conexões pelo teste real de cada serviço e GitHub pela conexão do Cérebro. Ações que o app não consegue confirmar ficam AMARELAS até você concluir. Nunca cole senhas ou chaves na conversa.
      </p>

      <EcoPanel title="Filtros" icon={<ClipboardList size={16} />}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Select label="Módulo" value={filters.modulo ?? ""} onChange={(v) => set("modulo", v)} options={Object.entries(PENDING_MODULES)} />
          <Select label="Prioridade" value={filters.prioridade ?? ""} onChange={(v) => set("prioridade", v)} options={Object.entries(PRIORITY_LABEL)} />
          <Select label="Responsável" value={filters.responsavel ?? ""} onChange={(v) => set("responsavel", v)} options={Object.entries(OWNER_LABEL)} />
          <Select label="Dependência externa" value={filters.externo ?? ""} onChange={(v) => set("externo", v)} options={[["sim", "Sim"], ["nao", "Não"]]} />
          <label className="flex items-end gap-2 pb-2 text-[13px] text-slate-300">
            <input type="checkbox" checked={!!filters.concluidas}
              onChange={(e) => void navigate({ to: ".", search: (prev) => parsePendingSearch({ ...prev, concluidas: e.target.checked }) })}
              className="h-4 w-4 accent-(--section-color)" />
            Mostrar concluídas
          </label>
        </div>
      </EcoPanel>

      {groups.length === 0 ? (
        <p className="rounded-xl border border-white/10 bg-[#0D0E12] p-4 text-[13px] text-slate-400">Nenhuma pendência com esses filtros.</p>
      ) : groups.map((g) => (
        <section key={g.group} className="grid gap-2">
          <h2 className="text-[12px] font-semibold tracking-[.16em] text-slate-400 uppercase">{g.group} <span className="text-slate-600">· {g.rows.length}</span></h2>
          {g.rows.map(({ item, ev }) => {
            const isOpen = open === item.id;
            return (
              <article key={item.id} className="rounded-xl border border-white/10 bg-[#0D0E12]">
                <button type="button" onClick={() => setOpen(isOpen ? null : item.id)} aria-expanded={isOpen}
                  className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-start gap-2 p-4 text-left">
                  <span className="min-w-0">
                    <span className="block text-[15px] font-semibold text-white">{item.title}</span>
                    <span className="mt-0.5 block text-[12px] text-slate-400">{item.service} · {item.module} · prioridade {PRIORITY_LABEL[item.priority].toLowerCase()} · {OWNER_LABEL[item.owner]}{item.external ? " · depende de serviço externo" : ""}</span>
                    <span className="mt-1 block text-[12px] text-slate-300">{loading ? "Verificando…" : ev.reason}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <EcoBadge status={loading ? "cinza" : ev.status} short />
                    <ChevronDown size={16} className={`text-slate-500 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                  </span>
                </button>
                {isOpen && (
                  <dl className="grid gap-3 border-t border-white/8 p-4 text-[13px] sm:grid-cols-2">
                    <div className="sm:col-span-2"><dt className="text-[11px] tracking-wider text-slate-500 uppercase">Motivo</dt><dd className="text-slate-200">{item.reason}</dd></div>
                    <div className="sm:col-span-2">
                      <dt className="text-[11px] tracking-wider text-slate-500 uppercase">Passo a passo</dt>
                      <dd><ol className="mt-1 grid list-decimal gap-1 pl-5 text-slate-200">{item.steps.map((s) => <li key={s}>{s}</li>)}</ol></dd>
                    </div>
                    <div><dt className="text-[11px] tracking-wider text-slate-500 uppercase">Onde fazer</dt>
                      <dd><Link to={item.where.to} {...(item.where.search ? { search: item.where.search } : {})} className="inline-flex items-center gap-1 text-slate-100 underline-offset-2 hover:underline">{item.where.label}<ArrowUpRight size={12} /></Link></dd></div>
                    <div><dt className="text-[11px] tracking-wider text-slate-500 uppercase">Permissões necessárias</dt><dd className="text-slate-300">{item.permissions}</dd></div>
                    <div><dt className="text-[11px] tracking-wider text-slate-500 uppercase">Risco</dt><dd className="text-slate-300">{item.risk}</dd></div>
                    <div><dt className="text-[11px] tracking-wider text-slate-500 uppercase">Como testar depois</dt><dd className="text-slate-300">{item.howToTest}</dd></div>
                    <div className="sm:col-span-2"><dt className="text-[11px] tracking-wider text-slate-500 uppercase">Resultado esperado</dt><dd className="text-slate-300">{item.expected}</dd></div>
                  </dl>
                )}
              </article>
            );
          })}
        </section>
      ))}
    </div>
  );
}
