import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { ModuleBoard } from "../components/modules/ModuleBoard";
import { useCurrentProject } from "../lib/ninja-data";
import { captureTrackingEvent, captureStandardEvent, NINJA_STANDARD_EVENTS } from "../lib/ninja-track";

export const Route = createFileRoute("/track")({ component: TrackPage });

function TrackPage() {
  const project = useCurrentProject();
  const [status, setStatus] = useState("Pronto para registrar um evento observado.");
  const [loading, setLoading] = useState(false);\n  const [eventLoading, setEventLoading] = useState<string | null>(null);

  const runTest = async () => {
    if (!project.data?.projectId) {
      setStatus("Nenhum projeto disponível. Crie ou selecione um projeto antes de testar o tracking.");
      return;
    }

    setLoading(true);
    setStatus("Registrando evento de teste...");
    try {
      const result = await captureTrackingEvent({
        projectId: project.data.projectId,
        eventName: "ninja_track_test",
        properties: { source: "track-console", tested_at: new Date().toISOString() },
      });
      setStatus(`Evento registrado com sucesso: ${result.eventId}`);
    } catch {
      setStatus("Não foi possível registrar o evento. Verifique autenticação, permissões e configuração do Supabase.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <PageHeader
          eyebrow="NINJA TRACK"
          title="Motor de Tracking"
          description="Captura eventos observados do projeto atual com identificação de visitante, sessão e propriedades."
        />

        <div className="mt-6 grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
          <ModuleBoard
            actionLabel="Tracking ativo"
            items={[
              { name: "Taxonomia de eventos", detail: "Nomes canônicos e propriedades são enviados como dados OBSERVED.", status: "ready" },
              { name: "Identificadores", detail: "Visitor ID persistente e Session ID por sessão de captura.", status: "ready" },
              { name: "UTM governance", detail: "Campos UTM já existem no contrato do banco e serão preenchidos pelo coletor público.", status: "pending" },
            ]}
          />

          <section className="rounded-2xl border border-red-400/20 bg-red-500/[.04] p-6">
            <h2 className="text-lg font-semibold text-white">Teste de integridade</h2>
            <p className="mt-3 text-sm leading-6 text-slate-400">
              {project.isLoading ? "Carregando projeto..." : status}
            </p>
            <button
              type="button"
              disabled={loading || project.isLoading}
              onClick={runTest}
              className="mt-6 w-full rounded-lg bg-red-500 px-4 py-3 text-sm font-medium text-white transition hover:bg-red-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Registrando..." : "Registrar evento de teste"}
            </button>
            <p className="mt-4 text-xs text-slate-500">
              Nenhum dado é enviado a provedores externos por este teste. O evento é salvo apenas no projeto atual.
            </p>
          </section>
        </div>

        {project.isError && (
          <p className="mt-6 rounded-xl border border-red-400/30 bg-red-500/10 p-4 text-sm text-red-200">
            Erro ao carregar o contexto do projeto. Atualize a página ou verifique sua sessão.
          </p>
        )}
      </div>
    </AppShell>
  );
}
