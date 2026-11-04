import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { ErrorDetailsBox } from "../components/ui/ErrorDetailsBox";
import { useCurrentProject } from "../lib/ninja-data";
import { runConnectionSelfTest } from "../lib/connection-selftest.functions";
import { summarizeSelfTest, type SelfTestRow, type Tone } from "../services/connection-selftest";
import type { ErrorInput } from "../services/error-details";
import { formatDateTimeLocalized } from "@/i18n/runtime";

const TITLE = "Testar conexões — NINJA PROMAX";
const DESCRIPTION = "Autoteste de cada integração: servidor, segredos, endereço de retorno, permissão de gravar e conta — com a causa e o caminho para corrigir.";

export const Route = createFileRoute("/diagnostico_/conexoes")({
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
  component: ConnectionSelfTestPage,
});

const TONE_CLASS: Record<Tone, string> = {
  verde: "border-emerald-400/30 text-emerald-300",
  amarelo: "border-amber-400/30 text-amber-300",
  vermelho: "border-red-400/40 text-red-300",
  cinza: "border-white/10 text-slate-500",
};
const TONE_LABEL: Record<Tone, string> = { verde: "OK", amarelo: "ATENÇÃO", vermelho: "FALHA", cinza: "N/A" };

function ConnectionSelfTestPage() {
  const project = useCurrentProject();
  const projectId = project.data?.projectId;
  const [rows, setRows] = useState<SelfTestRow[] | null>(null);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [failure, setFailure] = useState<ErrorInput | null>(null);

  const run = async () => {
    if (!projectId) return;
    setRunning(true); setFailure(null);
    try {
      const r = await runConnectionSelfTest({ data: { projectId, origin: window.location.origin } });
      if (r.status !== "ok") { setFailure({ action: "testar as conexões", serverCode: r.status, error: r.message }); return; }
      setRows(r.rows); setCheckedAt(r.checkedAt);
    } catch (error) {
      setFailure({ action: "testar as conexões", error });
    } finally { setRunning(false); }
  };

  const counts = rows ? summarizeSelfTest(rows) : null;

  return (
    <AppShell>
      <main className="mx-auto max-w-6xl space-y-6 p-6 sm:p-8">
        <PageHeader eyebrow="NINJA INTEGRAÇÕES" title="Testar conexões" description="O que é isso? Um botão que confere agora, no servidor, cada integração: se responde, se as chaves existem (só os nomes), se o endereço de retorno está certo, se você pode gravar e se a conta está válida." />

        {project.isSuccess && !projectId ? <p className="rounded-xl border border-orange-400/30 bg-orange-500/5 px-4 py-3 text-xs text-orange-200">Sua conta ainda não tem projeto. <Link to="/onboarding" className="underline">Concluir a configuração inicial</Link></p> : null}

        <section className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-black/20 p-4">
          <button type="button" onClick={() => void run()} disabled={running || !projectId} className="min-h-10 rounded-lg border border-red-400/30 px-4 py-2 text-xs text-red-100 transition hover:bg-red-500/10 disabled:opacity-50">{running ? "Testando tudo…" : "Testar tudo"}</button>
          <span className="text-xs text-slate-500">{checkedAt ? `Último teste: ${formatDateTimeLocalized(checkedAt)}` : "Nenhum teste rodado nesta visita."}</span>
          {counts ? (
            <span className="ml-auto flex flex-wrap gap-2 text-[11px]">
              {(["verde", "amarelo", "vermelho", "cinza"] as Tone[]).map((t) => <span key={t} className={"rounded-full border px-2 py-0.5 " + TONE_CLASS[t]}>{TONE_LABEL[t]}: {counts[t]}</span>)}
            </span>
          ) : null}
        </section>

        {failure ? <ErrorDetailsBox input={failure} onRetry={() => void run()} /> : null}

        {rows ? (
          <section className="space-y-3">
            {rows.map((row) => (
              <article key={row.id} className="rounded-2xl border border-white/10 bg-black/25 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-semibold text-white">{row.name}</h2>
                  <div className="flex items-center gap-2">
                    <span className={"rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wider " + TONE_CLASS[row.tone]}>{TONE_LABEL[row.tone]}</span>
                    {row.fix ? <Link to={row.fix.to} className="min-h-9 rounded-lg border border-red-400/30 px-3 py-1.5 text-xs text-red-100 hover:bg-red-500/10">{row.fix.label}</Link> : null}
                  </div>
                </div>
                <p className="mt-1 text-xs text-slate-400">{row.cause}</p>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                  {row.checks.map((c) => (
                    <li key={c.label} className={"rounded-lg border bg-black/20 p-2 " + TONE_CLASS[c.tone]}>
                      <p className="text-[10px] font-semibold tracking-[.12em]">{c.label.toUpperCase()}</p>
                      <p className="mt-1 break-words text-[11px] leading-4 text-slate-400">{c.detail}</p>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </section>
        ) : !failure ? <p className="text-xs text-slate-500">Clique em "Testar tudo" para rodar o autoteste agora.</p> : null}
      </main>
    </AppShell>
  );
}
