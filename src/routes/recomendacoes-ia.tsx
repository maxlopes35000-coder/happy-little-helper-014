import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CheckCircle2, Gauge, Loader2, RefreshCw, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../components/ui/alert-dialog";
import { useCurrentProject } from "../lib/ninja-data";
import { applyRecommendation, listRecommendations } from "../lib/ninja-ai-recommendations.functions";
import type { Recommendation } from "../services/ninja-ai-recommendations";

const TITLE = "Recomendações com APLICAR — Ninja AI";
const DESCRIPTION = "Ações sugeridas a partir dos seus números reais, com o motivo e o risco de cada uma. Nada é executado sem a sua confirmação.";

export const Route = createFileRoute("/recomendacoes-ia")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RecommendationsPage,
});

const RISK: Record<Recommendation["risk"], string> = {
  alto: "border-amber-500/50 bg-amber-500/[.12] text-amber-200",
  "médio": "border-amber-400/30 bg-amber-500/[.07] text-amber-300",
  baixo: "border-white/10 bg-white/[.03] text-slate-300",
};

function Card({ rec, canWrite, onApply }: { rec: Recommendation; canWrite: boolean; onApply: (r: Recommendation) => void }) {
  const isCap = rec.action.kind === "set_spend_cap";
  return (
    <article className={`ninja-cyber-panel flex flex-col rounded-2xl p-4 ${rec.alreadyDone ? "opacity-60" : ""}`}>
      <div className="flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-red-400/30 bg-red-500/[.08] text-red-300">{isCap ? <Gauge size={16} /> : <Zap size={16} />}</span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[13px] font-semibold leading-5 text-white">{rec.title}</h3>
          <span className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${RISK[rec.risk]}`}>Risco {rec.risk}</span>
        </div>
      </div>
      <p className="mt-3 text-[12px] leading-5 text-slate-400">{rec.why}</p>
      <dl className="mt-3 grid grid-cols-2 gap-2">
        {rec.evidence.map((e) => (
          <div key={e.label} className="rounded-lg border border-white/6 bg-white/[.02] px-2.5 py-2">
            <dt className="text-[9px] uppercase tracking-wider text-slate-500">{e.label}</dt>
            <dd className="mt-0.5 truncate text-[12px] font-semibold text-white" title={e.value}>{e.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[10px] text-slate-500">{rec.rule}</p>
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
        {rec.alreadyDone ? (
          <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400"><CheckCircle2 size={13} className="text-red-300" /> Lembrete já está em Alertas</span>
        ) : (
          <button type="button" disabled={!canWrite} onClick={() => onApply(rec)} title={canWrite ? undefined : "Seu papel neste projeto só permite ver"}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-red-400/40 bg-gradient-to-br from-red-500 to-red-700 px-4 text-[11px] font-bold uppercase tracking-wider text-white shadow-[0_0_14px_rgba(255,0,51,.25)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40">
            <Sparkles size={13} /> Aplicar
          </button>
        )}
        <Link to={rec.link.href} className="rounded-lg border border-white/10 px-3 py-2 text-[11px] text-slate-300 transition hover:border-red-400/30">{rec.link.label}</Link>
      </div>
    </article>
  );
}

function RecommendationsPage() {
  const { data: project, isLoading: projectLoading } = useCurrentProject();
  const projectId = project?.projectId ?? null;
  const list = useServerFn(listRecommendations);
  const apply = useServerFn(applyRecommendation);
  const qc = useQueryClient();
  const [pending, setPending] = useState<Recommendation | null>(null);

  const query = useQuery({
    queryKey: ["ai-recommendations", projectId],
    enabled: !!projectId,
    queryFn: () => list({ data: { projectId: projectId! } }),
  });

  const mutation = useMutation({
    mutationFn: (rec: Recommendation) => apply({ data: { projectId: projectId!, recommendationId: rec.id } }),
    onSuccess: (res) => {
      if (res.status === "applied") toast.success("Aplicado", { description: res.title });
      else toast.error(res.message);
      qc.invalidateQueries({ queryKey: ["ai-recommendations", projectId] });
    },
    onError: () => toast.error("Não foi possível aplicar agora. Nada foi alterado."),
    onSettled: () => setPending(null),
  });

  const data = query.data;
  const recs = data?.status === "ok" ? data.recommendations : [];
  const open = recs.filter((r) => !r.alreadyDone).length;

  return (
    <AppShell>
      <main className="px-3 pb-12 pt-4 sm:px-5 lg:px-7">
        <PageHeader eyebrow="NINJA AI // RECOMENDAÇÕES" title="Recomendações" description="O Ninja confere os seus números e sugere ações. Cada cartão mostra o motivo, os números e o que muda. Só executa quando você confirma." />

        <section className="ninja-cyber-panel mt-4 flex flex-wrap items-center gap-3 rounded-2xl p-4">
          <ShieldCheck size={16} className="text-red-300" />
          <p className="flex-1 text-[11px] text-slate-400">Regras fixas sobre dados reais do projeto — demonstrações ficam de fora. Cada ação aplicada fica registrada na auditoria do Ninja AI.</p>
          {data?.status === "ok" && <span className="font-mono text-[11px] text-slate-300">{open} para decidir</span>}
          <button type="button" disabled={!projectId || query.isFetching} onClick={() => query.refetch()} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/10 px-3 text-[11px] text-slate-300 transition hover:border-red-400/30 disabled:opacity-50">
            <RefreshCw size={13} className={query.isFetching ? "animate-spin" : ""} /> Conferir de novo
          </button>
        </section>

        {!projectLoading && !projectId && <p className="mt-4 text-[12px] text-amber-300">Crie ou escolha um projeto para ver recomendações.</p>}
        {query.isLoading && <p className="mt-4 inline-flex items-center gap-2 text-[12px] text-slate-400"><Loader2 size={14} className="animate-spin" /> Conferindo seus números…</p>}
        {(query.isError || data?.status === "error") && <p className="mt-4 rounded-xl border border-amber-400/30 bg-amber-500/[.06] p-3 text-[12px] text-amber-200">Não foi possível ler os dados do projeto agora. Tente “Conferir de novo”.</p>}
        {data?.status === "ok" && !data.canWrite && recs.length > 0 && <p className="mt-4 text-[11px] text-amber-300">Seu papel neste projeto só permite ver. Quem administra o projeto pode aplicar.</p>}

        {data?.status === "ok" && recs.length === 0 && (
          <section className="ninja-cyber-panel mt-4 rounded-2xl p-6 text-center">
            <CheckCircle2 size={22} className="mx-auto text-red-300" />
            <h2 className="mt-2 text-sm font-semibold text-white">Nada para ajustar agora</h2>
            <p className="mx-auto mt-1 max-w-md text-[12px] text-slate-400">Nenhuma regra disparou com os dados atuais. Isso também acontece quando ainda não há campanhas, produtos ou pedidos registrados.</p>
            <Link to="/diagnostico-ia" className="mt-4 inline-block rounded-lg border border-white/10 px-3 py-2 text-[11px] text-slate-300 hover:border-red-400/30">Gerar diagnóstico com IA</Link>
          </section>
        )}

        {recs.length > 0 && (
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {recs.map((r) => <Card key={r.id} rec={r} canWrite={data?.status === "ok" && data.canWrite} onApply={setPending} />)}
          </div>
        )}

        <AlertDialog open={!!pending} onOpenChange={(o) => { if (!o && !mutation.isPending) setPending(null); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Aplicar esta recomendação?</AlertDialogTitle>
              <AlertDialogDescription asChild>
                <div className="space-y-2">
                  <p className="font-semibold text-foreground">{pending?.title}</p>
                  <p>{pending?.effect}</p>
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={mutation.isPending}>Cancelar</AlertDialogCancel>
              <AlertDialogAction disabled={mutation.isPending} onClick={(e) => { e.preventDefault(); if (pending) mutation.mutate(pending); }}>
                {mutation.isPending ? "Aplicando…" : "Confirmar e aplicar"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </main>
    </AppShell>
  );
}
