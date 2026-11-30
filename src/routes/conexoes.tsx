import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Plug, ShieldCheck } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { supabase } from "@/integrations/supabase/client";
import { formatDateTimeLocalized } from "@/i18n/runtime";
import { Button } from "@/components/ui/button";
import { ACCESS_LABEL, accessState, daysLeft, providerLabel, type AccessState, type ConnectionRow } from "../services/connection-health";

const TITLE = "Contas conectadas — NINJA PROMAX";
const DESCRIPTION = "As contas que você autorizou (Google, Meta e outras), a validade de cada acesso e a última sincronização.";

export const Route = createFileRoute("/conexoes")({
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
  component: ConnectionsPage,
});

// Never select token ciphertext columns.
const SAFE_COLUMNS = "id,provider_id,account_name,provider_account_id,status,scopes,access_token_expires_at,refresh_token_expires_at,last_verified_at,last_sync_at,sync_status,last_error,created_at";

const tone: Record<AccessState, string> = {
  expirado: "border-red-400/40 bg-red-500/10 text-red-200",
  vence_logo: "border-orange-400/40 bg-orange-500/10 text-orange-200",
  valido: "border-emerald-400/30 text-emerald-300",
  renovavel: "border-emerald-400/30 text-emerald-300",
  sem_data: "border-white/15 text-slate-300",
};

function ConnectionsPage() {
  const { data: project, isLoading: projectLoading } = useCurrentProject();
  const projectId = project?.projectId;
  const q = useQuery({
    enabled: Boolean(projectId),
    queryKey: ["connections", projectId],
    queryFn: async (): Promise<ConnectionRow[]> => {
      if (!projectId) return [];
      const { data, error } = await supabase.from("integration_connections").select(SAFE_COLUMNS).eq("project_id", projectId).order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as ConnectionRow[];
    },
  });
  const rows = q.data ?? [];

  return (
    <AppShell>
      <main className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="INTEGRAÇÕES // CONTAS CONECTADAS" title="Contas conectadas" description="Cada conta que você autorizou, até quando o acesso vale e quando sincronizou pela última vez. As chaves ficam cifradas no servidor e nunca aparecem aqui." />
        <Button asChild variant="outline" className="mb-5 h-auto whitespace-normal"><Link to="/radar" search={{ aba: "fontes" }}><ShieldCheck size={16} />Central de Autorizações</Link></Button>
        {projectLoading ? <p className="text-sm text-slate-500">Carregando…</p> : !projectId ? (
          <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Entre na sua conta e selecione um projeto. <Link to="/auth" className="text-red-300 underline">Entrar</Link></p>
        ) : (
          <div className="space-y-4">
            {q.isError ? <p role="alert" className="rounded-lg border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-200">Não foi possível ler as contas conectadas. Situação não verificada.</p> : null}
            {q.isLoading ? <p className="text-sm text-slate-500">Carregando…</p> : null}
            {!q.isLoading && !q.isError && !rows.length ? (
              <div className="rounded-2xl border border-dashed border-white/10 p-6">
                <p className="flex items-center gap-2 text-sm text-white"><Plug size={16} className="text-red-300" />Nenhuma conta conectada neste projeto.</p>
                <p className="mt-2 text-sm text-slate-400">Quando você autorizar uma conta (por exemplo, "Conectar Google"), ela aparece aqui com a validade do acesso.</p>
                <Link to="/integrations" className="mt-4 inline-flex rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-200">Ver todas as fontes</Link>
              </div>
            ) : null}
            <ul className="grid gap-3 lg:grid-cols-2">
              {rows.map((c) => {
                const st = accessState(c);
                const until = c.refresh_token_expires_at ?? c.access_token_expires_at;
                const left = daysLeft(until);
                return (
                  <li key={c.id} className="rounded-2xl border border-white/8 bg-black/25 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-base font-semibold text-white">{providerLabel(c.provider_id)}</p>
                        <p className="truncate text-xs text-slate-400">{c.account_name ?? c.provider_account_id ?? "Conta sem nome informado"}</p>
                      </div>
                      <span className={`rounded-full border px-2 py-0.5 text-[11px] ${tone[st]}`}>{ACCESS_LABEL[st]}</span>
                    </div>
                    <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                      <dt className="text-slate-500">Validade</dt><dd className="text-slate-200">{until ? `${formatDateTimeLocalized(until)}${left !== null && left > 0 ? ` (${left} dia${left === 1 ? "" : "s"})` : ""}` : "—"}</dd>
                      <dt className="text-slate-500">Última verificação</dt><dd className="text-slate-200">{c.last_verified_at ? formatDateTimeLocalized(c.last_verified_at) : "—"}</dd>
                      <dt className="text-slate-500">Última sincronização</dt><dd className="text-slate-200">{c.last_sync_at ? formatDateTimeLocalized(c.last_sync_at) : "—"}{c.sync_status ? ` · ${c.sync_status}` : ""}</dd>
                      <dt className="text-slate-500">Conectada em</dt><dd className="text-slate-200">{formatDateTimeLocalized(c.created_at)}</dd>
                    </dl>
                    {c.scopes?.length ? <p className="mt-3 text-[11px] text-slate-500"><ShieldCheck size={11} className="mr-1 inline" />Permissões concedidas: {c.scopes.length}</p> : null}
                    {c.last_error ? <p className="mt-2 rounded-lg border border-orange-400/20 bg-orange-500/5 p-2 text-[11px] text-orange-200">Último erro: {c.last_error.slice(0, 200)}</p> : null}
                  </li>
                );
              })}
            </ul>
            {rows.length ? <p className="text-[11px] text-slate-500">Para conectar outra conta ou desconectar, use <Link to="/integrations" className="underline">Todas as fontes</Link>.</p> : null}
          </div>
        )}
      </main>
    </AppShell>
  );
}
