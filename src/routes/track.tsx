import { contentHead } from "@/lib/content-head";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { ModuleBoard } from "../components/modules/ModuleBoard";
import { useCurrentProject } from "../lib/ninja-data";
import { captureTrackingEvent, captureStandardEvent, NINJA_STANDARD_EVENTS } from "../lib/ninja-track";

export const Route = createFileRoute("/track")({ head: () => contentHead("Rastreamento de eventos", "Consulta e testes dos eventos observados e suas origens."), component: TrackPage });

function TrackPage() {
  const project = useCurrentProject();
  const [status, setStatus] = useState("Pronto para registrar um evento observado.");
  const [loading, setCarregando] = useState(false);
  const [eventCarregando, setEventCarregando] = useState<string | null>(null);

  const runTest = async () => {
    if (!project.data?.projectId) { setStatus("Nenhum projeto disponível. Crie ou selecione um projeto antes de testar o tracking."); return; }
    setCarregando(true);
    try {
      const result = await captureTrackingEvent({ projectId: project.data.projectId, eventName: "ninja_track_test", properties: { source: "track-console", tested_at: new Date().toISOString() } });
      setStatus(`Evento registrado com sucesso: ${result.eventId}`);
    } catch { setStatus("Não foi possível registrar o evento. Verifique autenticação, permissões e configuração do Supabase."); }
    finally { setCarregando(false); }
  };

  const captureStandard = async (eventName: typeof NINJA_STANDARD_EVENTS[number]) => {
    if (!project.data?.projectId) { setStatus("Nenhum projeto disponível para capturar eventos."); return; }
    setEventCarregando(eventName);
    try {
      const result = await captureStandardEvent(project.data.projectId, eventName, { source: "track-console" });
      setStatus(`${eventName} observado com sucesso: ${result.eventId}`);
    } catch { setStatus(`Falha ao registrar ${eventName}. Verifique permissões e configuração.`); }
    finally { setEventCarregando(null); }
  };

  return <AppShell><div className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
    <PageHeader eyebrow="NINJA TRACK" title="Motor de Tracking" description="Captura eventos observados do projeto atual com identificação de visitante, sessão, UTM e propriedades." />
    <div className="mt-6 grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
      <ModuleBoard actionLabel="Tracking ativo" items={[
        { name: "Taxonomia de eventos", detail: "Eventos canônicos são enviados como dados OBSERVADO.", status: "ready" },
        { name: "Identificadores", detail: "ID do visitante persistente e ID da sessão por captura.", status: "ready" },
        { name: "Governança de UTM", detail: "UTMs são coletadas e preservadas no contexto do evento.", status: "ready" },
      ]} />
      <section className="rounded-2xl border border-red-400/20 bg-red-500/[.04] p-6">
        <h2 className="text-lg font-semibold text-white">Teste de integridade</h2>
        <p className="mt-3 text-sm leading-6 text-slate-400">{project.isLoading ? "Carregando projeto..." : status}</p>
        <button type="button" disabled={loading || project.isLoading} onClick={runTest} className="mt-6 w-full rounded-lg bg-red-500 px-4 py-3 text-sm font-medium text-white transition hover:bg-red-400 disabled:opacity-50">{loading ? "Registrando…" : "Registrar evento de teste"}</button>
      </section>
    </div>
    <section className="mt-6 rounded-2xl border border-white/10 bg-white/[.02] p-6">
      <h2 className="text-lg font-semibold text-white">Eventos padrão</h2>
      <p className="mt-2 text-sm text-slate-400">Registre apenas eventos observados. O contexto UTM é anexado automaticamente.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{NINJA_STANDARD_EVENTS.map((eventName) => <button key={eventName} type="button" disabled={Boolean(eventCarregando)} onClick={() => captureStandard(eventName)} className="rounded-lg border border-red-400/20 px-3 py-3 text-sm text-slate-200 hover:border-red-400/50 hover:bg-red-500/10 disabled:opacity-50">{eventCarregando === eventName ? "Registrando…" : eventName}</button>)}</div>
    </section>
    {project.isError && <p className="mt-6 rounded-xl border border-red-400/30 bg-red-500/10 p-4 text-sm text-red-200">Erro ao carregar o contexto do projeto.</p>}
  </div></AppShell>;
}