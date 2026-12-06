import { Button } from "@/components/ui/button";
import { Plug, Settings2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createFileRoute } from "@tanstack/react-router";
import { formatDateTimeLocalized } from "@/i18n/runtime";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { AUTH_LABELS, CAPABILITY_LABELS, categoryLabel, INTEGRATION_CATEGORIES, INTEGRATIONS, type IntegrationDefinition, type IntegrationStatus } from "../config/integrations";
import { supabase } from "../integrations/supabase/client";
import { useCurrentProject } from "../lib/ninja-data";
import { Link } from "@tanstack/react-router";
import { canStartLogin, type ConnectSetup } from "../services/connect-setup";
import { linkParts } from "../lib/link-parts";
import { ErrorDetailsBox } from "../components/ui/ErrorDetailsBox";
import type { ErrorInput } from "../services/error-details";
import { buildTodoList, secretInventory, type TodoItem } from "../services/project-secrets";
import { CARD_PROVIDER } from "../services/inbound-webhooks";
import { WebhookPanel } from "../components/integrations/WebhookPanel";
import { ConnectionCatalogPanel } from "../components/integrations/ConnectionCatalogPanel";
import { ExaControlPanel } from "../components/integrations/ExaControlPanel";
import { PUBLISHED_ORIGIN } from "../services/inbound-webhooks";
import { connectionMethod } from "../services/connection-method";
import { ConnectionMethodGuide } from "../components/integrations/ConnectionMethodGuide";

type ReadinessItem = IntegrationDefinition & {
  checkedAt: string;
  source: string;
  reason?: string;
  lastError?: string;
  syncStatus?: string;
  lastSyncAt?: string;
  scopes?: readonly string[];
  connectionId?: string;
  providerAccountId?: string;
  accountName?: string;
  setup?: ConnectSetup;
};

type AuditLog = {
  id: string;
  connection_id: string | null;
  provider_id: string;
  action: string;
  outcome: "success" | "failure" | "blocked";
  safe_metadata: Record<string, unknown> | null;
  created_at: string;
};

export const Route = createFileRoute("/integrations")({
  head: () => ({ meta: [
    { title: "Conexões | NINJA PROMAX" },
    { name: "description", content: "Contas conectadas e autorizações verificadas do NINJA PROMAX." },
    { property: "og:title", content: "Conexões | NINJA PROMAX" },
    { property: "og:description", content: "Gerencie contas, autorizações e o estado real das conexões." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: IntegrationsPage,
});

const statusLabel: Record<IntegrationStatus, string> = {
  connected: "CONECTADO",
  configured: "CONFIGURADO",
  not_connected: "NÃO CONECTADO",
  error: "ERRO",
  soon: "EM BREVE",
};

const statusClass: Record<IntegrationStatus, string> = {
  connected: "text-emerald-300 border-emerald-400/20 bg-emerald-500/10",
  configured: "text-red-300 border-red-400/20 bg-red-500/10",
  not_connected: "text-red-300 border-red-400/20 bg-red-500/10",
  error: "text-amber-300 border-amber-400/20 bg-amber-500/10",
  soon: "text-slate-400 border-white/10 bg-white/[.03]",
};

function IntegrationsPage() {
  const project = useCurrentProject();
  const projectId = project.data?.projectId;
  const [connecting, setConnecting] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [category, setCategory] = useState("all");
  const [readiness, setReadiness] = useState<ReadinessItem[]>([]);
  const [audit, setAudit] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [auditLoading, setAuditLoading] = useState(false);
  const [googleTarget, setGoogleTarget] = useState("");
  const [googleAdsTarget, setGoogleAdsTarget] = useState("");
  const [metaAdsTarget, setMetaAdsTarget] = useState("");
  const [tiktokAdsTarget, setTiktokAdsTarget] = useState("");
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [failure, setFailure] = useState<ErrorInput | null>(null);
  const [presentSecretNames, setPresentSecretNames] = useState<string[] | null>(null);

  const refreshReadiness = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    setFailure(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) { setFailure({ action: "verificar as integrações", serverCode: "authentication_required", error: "Entre na sua conta para conectar." }); return; }
      const response = await fetch("/api/integrations/readiness?projectId=" + encodeURIComponent(projectId), {
        credentials: "include",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        setFailure({ action: "verificar as integrações", status: response.status, ...(body.error ? { serverCode: body.error, error: body.error } : {}) });
        return;
      }
      const payload = (await response.json()) as { integrations?: ReadinessItem[]; presentSecretNames?: string[] };
      setReadiness(payload.integrations ?? []);
      setPresentSecretNames(payload.presentSecretNames ?? []);
    } catch (cause) {
      setFailure({ action: "verificar as integrações", error: cause });
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  const refreshAudit = useCallback(async (providerId?: string) => {
    if (!projectId) return;
    setAuditLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) return;
      const response = await fetch("/api/integrations/audit?projectId=" + encodeURIComponent(projectId), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) return;
      const payload = (await response.json()) as { logs?: AuditLog[] };
      setAudit(providerId ? (payload.logs ?? []).filter((item) => item.provider_id === providerId) : (payload.logs ?? []));
    } finally {
      setAuditLoading(false);
    }
  }, [projectId]);

  useEffect(() => { void refreshReadiness(); }, [refreshReadiness]);
  useEffect(() => { if (projectId) void refreshAudit(); }, [projectId, refreshAudit]);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauth = params.get("oauth");
    const code = params.get("code");
    if (oauth === "success") setError("Autorização recebida. Confira abaixo o estado verificado da conta.");
    if (oauth === "cancelled") setError("Autorização cancelada na plataforma. Nenhuma conexão foi alterada.");
    if (oauth === "error") {
      setError(code === "provider_not_configured"
        ? "Esta plataforma ainda não está configurada no servidor."
        : code === "forbidden"
          ? "Seu usuário não tem permissão para gerenciar integrações deste projeto."
          : "A autorização não pôde ser concluída. Verifique a configuração da plataforma.");
    }
    if (oauth && projectId) void refreshReadiness();
  }, [projectId, refreshReadiness]);


  const effective = useMemo(
    // The server readiness payload only carries status fields; keep the registry's
    // category/description/requirements so cards and filters never read undefined.
    () => INTEGRATIONS.map((integration): ReadinessItem => {
      const live = readiness.find((item) => item.id === integration.id);
      return live ? { ...integration, ...live } : { ...integration, checkedAt: "", source: "registry" };
    }),
    [readiness],
  );
  const visible = useMemo(
    () => category === "all" ? effective : effective.filter((integration) => integration.category === category),
    [category, effective],
  );
  const connected = effective.filter((integration) => integration.status === "connected").length;
  const configured = effective.filter((integration) => integration.status === "configured").length;
  const selectedItem = selected ? effective.find((item) => item.id === selected) : undefined;

  const syncGoogle = async () => {
    if (!projectId || !selectedItem?.connectionId || !googleTarget.trim()) return;
    setSyncLoading(true);
    setSyncMessage(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("Sessão autenticada necessária.");
      const body = selectedItem.id === "google-analytics"
        ? { provider: "google-analytics" as const, connectionId: selectedItem.connectionId, projectId, propertyId: googleTarget.trim(), days: 7 }
        : { provider: "search-console" as const, connectionId: selectedItem.connectionId, projectId, siteUrl: googleTarget.trim(), days: 7 };
      const response = await fetch("/api/integrations/google/sync", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json().catch(() => ({})) as { error?: string; message?: string; rows?: unknown[] };
      if (!response.ok) throw new Error(payload.message ?? payload.error ?? "Sincronização falhou.");
      setSyncMessage(`OBSERVADO: ${payload.rows?.length ?? 0} linhas retornadas pela plataforma.`);
      await refreshReadiness();
      await refreshAudit(selectedItem.id);
    } catch (cause) {
      setSyncMessage(cause instanceof Error ? cause.message : "Sincronização falhou.");
    } finally {
      setSyncLoading(false);
    }
  };

  const syncMetaAds = async () => {
    if (!projectId || !selectedItem?.connectionId || !metaAdsTarget.trim()) return;
    setSyncLoading(true); setSyncMessage(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("Sessão autenticada necessária.");
      const response = await fetch("/api/integrations/google/sync", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ provider: "meta-ads", connectionId: selectedItem.connectionId, projectId, adAccountId: metaAdsTarget.trim(), days: 7 }),
      });
      const payload = await response.json().catch(() => ({})) as { error?: string; message?: string; rows?: unknown[] };
      if (!response.ok) throw new Error(payload.message ?? payload.error ?? "Sincronização Meta falhou.");
      setSyncMessage(`OBSERVADO: ${payload.rows?.length ?? 0} campanhas retornadas pelo Meta Ads.`);
      await refreshReadiness(); await refreshAudit(selectedItem.id);
    } catch (cause) {
      setSyncMessage(cause instanceof Error ? cause.message : "Sincronização Meta falhou.");
    } finally { setSyncLoading(false); }
  };

  const syncTikTokAds = async () => {
    if (!projectId || !selectedItem?.connectionId || !tiktokAdsTarget.trim()) return;
    setSyncLoading(true); setSyncMessage(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("Sessão autenticada necessária.");
      const response = await fetch("/api/integrations/google/sync", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: "tiktok-ads",
          connectionId: selectedItem.connectionId,
          projectId,
          advertiserId: tiktokAdsTarget.trim(),
          days: 7,
        }),
      });
      const payload = await response.json().catch(() => ({})) as { error?: string; message?: string; rows?: unknown[] };
      if (!response.ok) throw new Error(payload.message ?? payload.error ?? "Sincronização TikTok falhou.");
      setSyncMessage(`OBSERVADO: ${payload.rows?.length ?? 0} linhas retornadas pelo TikTok Ads.`);
      await refreshReadiness(); await refreshAudit(selectedItem.id);
    } catch (cause) {
      setSyncMessage(cause instanceof Error ? cause.message : "Sincronização TikTok falhou.");
    } finally { setSyncLoading(false); }
  };

  const syncGoogleAds = async () => {
    if (!projectId || !selectedItem?.connectionId || !googleAdsTarget.trim()) return;
    setSyncLoading(true);
    setSyncMessage(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("Sessão autenticada necessária.");
      const response = await fetch("/api/integrations/google/sync", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: "google-ads",
          connectionId: selectedItem.connectionId,
          projectId,
          customerId: googleAdsTarget.trim(),
          days: 7,
        }),
      });
      const payload = await response.json().catch(() => ({})) as { error?: string; message?: string; rows?: unknown[] };
      if (!response.ok) throw new Error(payload.message ?? payload.error ?? "Sincronização falhou.");
      setSyncMessage(`OBSERVADO: ${payload.rows?.length ?? 0} campanhas retornadas pelo Google Ads.`);
      await refreshReadiness();
      await refreshAudit(selectedItem.id);
    } catch (cause) {
      setSyncMessage(cause instanceof Error ? cause.message : "Sincronização falhou.");
    } finally {
      setSyncLoading(false);
    }
  };

  const disconnect = async (connectionId: string) => {
    if (!projectId) return;
    setError(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("Sessão autenticada necessária.");
      const response = await fetch("/api/integrations/connections", {
        method: "DELETE",
        credentials: "include",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, connectionId }),
      });
      const payload = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Não foi possível desconectar.");
      setSelected(null);
      await refreshReadiness();
      await refreshAudit();
    } catch (cause) {
      setFailure({ action: "desconectar esta conta", error: cause });
    }
  };

  const connect = async (providerId: string) => {
    if (!projectId) {
      const text = project.isLoading ? "Carregando seu projeto… tente de novo em instantes." : "Nenhum projeto ativo. Conclua o cadastro inicial (onboarding) para conectar.";
      setError(text);
      toast.error(text);
      return;
    }
    if (connecting) return;
    setConnecting(providerId);
    setError(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("Sessão autenticada necessária.");
      const response = await fetch(`/api/integrations/oauth/start?projectId=${encodeURIComponent(projectId)}&provider=${encodeURIComponent(providerId)}&mode=json`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = (await response.json().catch(() => ({}))) as { authorizationUrl?: string; error?: string };
      if (!response.ok || !payload.authorizationUrl) {
        if (payload.error === "oauth_provider_not_configured") throw new Error("O login desta plataforma ainda não está configurado no servidor.");
        if (payload.error === "integration_management_forbidden") throw new Error("Seu usuário não tem permissão de Owner, Admin ou Manager neste projeto.");
        if (payload.error === "authentication_required" || payload.error === "invalid_session") throw new Error("Sessão expirada. Entre novamente para conectar.");
        throw new Error("Não foi possível iniciar a conexão com esta plataforma.");
      }
      window.location.assign(payload.authorizationUrl);
    } catch (cause) {
      const text = cause instanceof Error ? cause.message : "Falha ao iniciar a conexão.";
      setFailure({ action: "iniciar a conexão", error: cause });
      toast.error(text);
    } finally {
      setConnecting(null);
    }
  };

  return (
    <AppShell>
      <main className="ninja-system-init mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <PageHeader
          eyebrow="NINJA INTEGRAÇÕES"
          title="Conexões"
          description="Contas e serviços do seu projeto."
        />

        <section className="mt-6 grid gap-3 sm:grid-cols-3">
          <StatusCard label="Conectadas" value={connected} detail="Somente conexões validadas neste projeto." />
          <StatusCard label="Configuradas" value={configured} detail="Credenciais detectadas sem prova externa suficiente." />
          <StatusCard label="Catálogo" value={effective.length} detail="Plataformas cadastradas no sistema." />
          <div className="sm:col-span-3 flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-black/20 p-3">
            <button type="button" onClick={() => void refreshReadiness()} disabled={loading || !projectId} className="rounded-lg border border-red-400/30 px-3 py-2 text-xs text-red-100 disabled:opacity-50">{loading ? "Verificando…" : "Verificar agora"}</button>
            <span className="text-xs text-slate-500">{readiness[0]?.checkedAt ? `Última verificação: ${formatDateTimeLocalized(readiness[0].checkedAt)}` : "Aguardando verificação do projeto ativo."}</span>
            {error && <span className="text-xs text-amber-300">{error}</span>}
          </div>
          {failure ? <div className="sm:col-span-3"><ErrorDetailsBox input={failure} onRetry={() => void refreshReadiness()} compact /></div> : null}
        </section>

        <ExaControlPanel />

        <details className="mt-6 border-y border-border py-3">
          <summary className="cursor-pointer text-sm text-muted-foreground">Configurações avançadas</summary>
        {presentSecretNames ? (
          <OwnerTodoPanel
            projectId={projectId ?? ""}
            items={buildTodoList({
              presentNames: new Set(presentSecretNames),
              redirectRefused: effective.flatMap((item) => item.setup?.kind === "endereco_retorno" ? [{ integrationId: item.id, name: item.name, redirectUri: item.setup.redirectUri }] : []),
              connectedIds: new Set(effective.filter((item) => item.status === "connected").map((item) => item.id)),
            })}
          />
        ) : null}
        {presentSecretNames ? <SecretsPanel present={new Set(presentSecretNames)} /> : null}

        <section className="mt-6 rounded-2xl border border-red-400/20 bg-red-500/[.03] p-5">
          <p className="text-xs font-semibold tracking-[.18em] text-red-300">REGRA DE EVIDÊNCIA</p>
          <p className="mt-2 text-sm leading-6 text-slate-300">
            <strong className="text-white">CONECTADO</strong> exige autenticação válida e verificação real. <strong className="text-white">CONFIGURADO</strong> significa somente que há configuração detectada. Nenhum estado demonstrativo é promovido a conexão.
          </p>
        </section>

        </details>

        <div className="mt-6 flex flex-wrap gap-2">
          <FilterButton active={category === "all"} onClick={() => setCategory("all")}>Todas</FilterButton>
          {INTEGRATION_CATEGORIES.map((item) => (
            <FilterButton key={item.id} active={category === item.id} onClick={() => setCategory(item.id)}>{item.label}</FilterButton>
          ))}
        </div>

        <section className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((integration) => {
            const open = selected === integration.id;
            return <IntegrationCard key={integration.id} integration={integration} projectId={projectId} open={open} onToggle={() => { const next = open ? null : integration.id; setSelected(next); if (next) void refreshAudit(next); }} onConnect={connect} onDisconnect={disconnect} onTest={refreshReadiness} testing={loading} connecting={connecting} />;
          })}
        </section>

        {selectedItem && (
          <section className="mt-6 rounded-2xl border border-white/10 bg-black/25 p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs tracking-[.16em] text-slate-500">DETALHE OPERACIONAL · {selectedItem.name.toUpperCase()}</p>
                <h2 className="mt-1 text-lg font-semibold text-white">Saúde e histórico observado</h2>
              </div>
              <button type="button" onClick={() => void refreshAudit(selectedItem.id)} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">{auditLoading ? "Atualizando…" : "Atualizar auditoria"}</button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Info label="Estado" value={statusLabel[selectedItem.status]} />
              <Info label="Sincronização" value={selectedItem.syncStatus ?? "NÃO INICIADA"} />
              <Info label="Último sync" value={selectedItem.lastSyncAt ? formatDateTimeLocalized(selectedItem.lastSyncAt) : "—"} />
              <Info label="Origem" value={selectedItem.source === "integration-connections" ? "OBSERVADO" : selectedItem.source.toUpperCase()} />
            </div>
            {selectedItem.id === "meta-ads" && selectedItem.status === "connected" && selectedItem.connectionId && (
              <div className="mt-5 rounded-xl border border-red-400/15 bg-red-500/[.03] p-4">
                <p className="text-xs font-semibold tracking-[.14em] text-red-300">SINCRONIZAÇÃO REAL · SÓ LEITURA</p>
                <p className="mt-1 text-xs text-slate-500">Informe o ID da conta de anúncios Meta (com ou sem act_).</p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input value={metaAdsTarget} onChange={(event) => setMetaAdsTarget(event.target.value)} placeholder="Ex.: 123456789012345" className="min-h-10 flex-1 rounded-lg border border-white/10 bg-black/30 px-3 text-xs text-white outline-none focus:border-red-400/40" />
                  <button type="button" onClick={() => void syncMetaAds()} disabled={syncLoading || !metaAdsTarget.trim()} className="min-h-10 rounded-lg border border-red-400/30 px-4 text-xs text-red-100 disabled:opacity-50">{syncLoading ? "Sincronizando…" : "Sincronizar agora"}</button>
                </div>
                {syncMessage && <p className="mt-2 text-xs text-slate-400">{syncMessage}</p>}
              </div>
            )}

            {selectedItem.id === "tiktok-ads" && selectedItem.status === "connected" && selectedItem.connectionId && (
              <div className="mt-5 rounded-xl border border-red-400/15 bg-red-500/[.03] p-4">
                <p className="text-xs font-semibold tracking-[.14em] text-red-300">SINCRONIZAÇÃO REAL · SÓ LEITURA</p>
                <p className="mt-1 text-xs text-slate-500">Informe o Advertiser ID autorizado no TikTok for Business.</p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input value={tiktokAdsTarget} onChange={(event) => setTiktokAdsTarget(event.target.value)} placeholder="Ex.: 1234567890123456789" className="min-h-10 flex-1 rounded-lg border border-white/10 bg-black/30 px-3 text-xs text-white outline-none focus:border-red-400/40" />
                  <button type="button" onClick={() => void syncTikTokAds()} disabled={syncLoading || !tiktokAdsTarget.trim()} className="min-h-10 rounded-lg border border-red-400/30 px-4 text-xs text-red-100 disabled:opacity-50">{syncLoading ? "Sincronizando…" : "Sincronizar agora"}</button>
                </div>
                {syncMessage && <p className="mt-2 text-xs text-slate-400">{syncMessage}</p>}
              </div>
            )}

            {selectedItem.id === "google-ads" && selectedItem.status === "connected" && selectedItem.connectionId && (
              <div className="mt-5 rounded-xl border border-red-400/15 bg-red-500/[.03] p-4">
                <p className="text-xs font-semibold tracking-[.14em] text-red-300">SINCRONIZAÇÃO REAL · SÓ LEITURA</p>
                <p className="mt-1 text-xs text-slate-500">Informe o ID de cliente do Google Ads. Pode usar 123-456-7890 ou 1234567890.</p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input value={googleAdsTarget} onChange={(event) => setGoogleAdsTarget(event.target.value)} placeholder="Ex.: 123-456-7890" className="min-h-10 flex-1 rounded-lg border border-white/10 bg-black/30 px-3 text-xs text-white outline-none focus:border-red-400/40" />
                  <button type="button" onClick={() => void syncGoogleAds()} disabled={syncLoading || !googleAdsTarget.trim()} className="min-h-10 rounded-lg border border-red-400/30 px-4 text-xs text-red-100 disabled:opacity-50">{syncLoading ? "Sincronizando…" : "Sincronizar agora"}</button>
                </div>
                {syncMessage && <p className="mt-2 text-xs text-slate-400">{syncMessage}</p>}
              </div>
            )}
            {(selectedItem.id === "google-analytics" || selectedItem.id === "search-console") && selectedItem.status === "connected" && selectedItem.connectionId && (
              <div className="mt-5 rounded-xl border border-red-400/15 bg-red-500/[.03] p-4">
                <p className="text-xs font-semibold tracking-[.14em] text-red-300">SINCRONIZAÇÃO REAL · SÓ LEITURA</p>
                <p className="mt-1 text-xs text-slate-500">{selectedItem.id === "google-analytics" ? "Informe o Property ID do GA4." : "Informe a URL exata da propriedade verificada no Search Console."}</p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input value={googleTarget} onChange={(event) => setGoogleTarget(event.target.value)} placeholder={selectedItem.id === "google-analytics" ? "Ex.: 123456789" : "https://www.exemplo.com/"} className="min-h-10 flex-1 rounded-lg border border-white/10 bg-black/30 px-3 text-xs text-white outline-none focus:border-red-400/40" />
                  <button type="button" onClick={() => void syncGoogle()} disabled={syncLoading || !googleTarget.trim()} className="min-h-10 rounded-lg border border-red-400/30 px-4 text-xs text-red-100 disabled:opacity-50">{syncLoading ? "Sincronizando…" : "Sincronizar agora"}</button>
                </div>
                {syncMessage && <p className="mt-2 text-xs text-slate-400">{syncMessage}</p>}
              </div>
            )}
            {selectedItem.scopes?.length ? <div className="mt-4"><p className="text-xs text-slate-500">ESCOPOS CONCEDIDOS</p><div className="mt-2 flex flex-wrap gap-1.5">{selectedItem.scopes.map((scope) => <span key={scope} className="rounded-md border border-cyan-400/10 px-2 py-1 text-[10px] text-cyan-200">{scope}</span>)}</div></div> : null}
            <div className="mt-5">
              <p className="text-xs text-slate-500">AUDITORIA RECENTE</p>
              <div className="mt-2 space-y-2">
                {audit.length ? audit.slice(0, 8).map((entry) => (
                  <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/5 bg-black/20 px-3 py-2 text-xs">
                    <span className="text-slate-300">{entry.action}</span>
                    <span className={entry.outcome === "success" ? "text-emerald-300" : entry.outcome === "blocked" ? "text-amber-300" : "text-red-300"}>{entry.outcome === "success" ? "SUCESSO" : entry.outcome === "blocked" ? "BLOQUEADO" : "FALHA"}</span>
                    <span className="text-slate-600">{formatDateTimeLocalized(entry.created_at)}</span>
                  </div>
                )) : <p className="text-xs text-slate-600">Nenhum evento de auditoria registrado para esta plataforma.</p>}
              </div>
            </div>
          </section>
        )}

        <ConnectionCatalogPanel
          live={new Map(effective.map((item) => [item.id, item.status]))}
          setups={new Map(effective.flatMap((item) => item.setup ? [[item.id, item.setup] as const] : []))}
          connectableIds={new Set(effective.filter((item) => connectionMethod({ integration: item, setup: item.setup }).canAuthorize).map((item) => item.id))}
          onConnect={connect}
          connecting={connecting}
          onOpenCard={(id) => {
            setCategory("all");
            setSelected(id);
            void refreshAudit(id);
            window.setTimeout(() => document.getElementById(`card-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
          }}
        />


      </main>
    </AppShell>
  );
}

function IntegrationCard({ integration, projectId, open, onToggle, onConnect, onDisconnect, onTest, testing, connecting }: { connecting: string | null; integration: ReadinessItem; projectId: string | undefined; open: boolean; onToggle: () => void; onConnect: (providerId: string) => Promise<void>; onDisconnect: (connectionId: string) => Promise<void>; onTest: () => Promise<void>; testing: boolean }) {
  // The button only appears when the server confirmed the login can really start (keys present, flow built, return address accepted).
  const method = connectionMethod({ integration, setup: integration.setup });
  const loginWorks = method.canAuthorize;
  const webhookProvider = CARD_PROVIDER[integration.id];
  return (
    <article id={`card-${integration.id}`} className={"scroll-mt-24 rounded-2xl border bg-black/25 p-5 " + (open ? "border-red-400/30" : "border-white/10")}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs tracking-[.14em] text-slate-600">{categoryLabel(integration.category).toUpperCase()}</p>
          <h2 className="mt-1 font-semibold text-white">{integration.name}</h2>
        </div>
        <span className={"rounded-full border px-2 py-1 text-[10px] font-semibold tracking-wider " + statusClass[integration.status]}>{statusLabel[integration.status]}</span>
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-400">{integration.description}</p>
      <div className="mt-4 flex items-center justify-between gap-2">
        {loginWorks && integration.status !== "connected" ? (
          <Button onClick={() => void onConnect(integration.id)} disabled={connecting !== null || !projectId}>
            {connecting === integration.id ? <Loader2 className="animate-spin" /> : <Plug />}
            {connecting === integration.id ? "Abrindo…" : "Conectar"}
          </Button>
        ) : integration.status === "connected" ? <span className="text-xs text-muted-foreground">Conta verificada</span> : <Button variant="outline" onClick={onToggle} aria-expanded={open}><Settings2 />{open ? "Fechar preparo" : "Configurar"}</Button>}
        <Button variant="ghost" size="icon" onClick={onToggle} aria-label={`Detalhes de ${integration.name}`} aria-expanded={open} title="Detalhes e configurações"><Settings2 /></Button>
      </div>
      {open && (
        <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-3">
          <ConnectionMethodGuide integration={integration} setup={integration.setup} />
          {integration.setup && method.kind !== "approval" ? <SetupNote setup={integration.setup} /> : null}
          {webhookProvider ? <WebhookPanel projectId={projectId} provider={webhookProvider} /> : null}
          <div className="my-3 flex flex-wrap gap-2">
            {loginWorks && integration.status === "connected" ? <Button variant="outline" size="sm" disabled={connecting !== null} onClick={() => void onConnect(integration.id)}>Reautorizar</Button> : null}
            {integration.status !== "soon" ? <Button variant="outline" size="sm" onClick={() => void onTest()} disabled={testing}>{testing ? "Verificando…" : "Verificar"}</Button> : null}
            {integration.connectionId && integration.status === "connected" ? <Button variant="outline" size="sm" onClick={() => { const id = integration.connectionId; if (id && window.confirm(`Desconectar ${integration.name}?`)) void onDisconnect(id); }}>Desconectar</Button> : null}
          </div>
          <div className="mb-3 flex flex-wrap gap-2 text-xs text-muted-foreground">{integration.capabilities.map((capability) => <span key={capability}>{CAPABILITY_LABELS[capability] ?? capability}</span>)}</div>
          <p className="text-[10px] font-semibold tracking-[.15em] text-slate-500">COMO CONECTA · {(AUTH_LABELS[integration.auth] ?? integration.auth).toUpperCase()}</p>
          <ul className="mt-3 space-y-2 text-xs text-slate-400">{integration.requirements.map((item) => <li key={item}>• {item}</li>)}</ul>
          {integration.auth === "oauth" && integration.status !== "soon" && integration.setup?.kind !== "plataforma" && method.kind !== "approval" && method.kind !== "planned" ? <ReturnAddresses /> : null}
          {integration.reason && <p className="mt-3 text-xs text-amber-300">{integration.reason}</p>}
          {integration.lastError && <div className="mt-3 rounded-lg border border-amber-400/15 bg-amber-500/[.04] p-2.5"><p className="text-[10px] font-semibold tracking-[.12em] text-amber-300">ÚLTIMO ERRO DE SYNC</p><p className="mt-1 text-xs leading-5 text-slate-400">{integration.lastError}</p></div>}
        </div>
      )}
    </article>
  );
}

/** NP-INT-098: the exact return addresses (published and preview) to register in the provider's developer app. */
function ReturnAddresses() {
  const [copied, setCopied] = useState<string | null>(null);
  const [here, setHere] = useState<string | null>(null);
  useEffect(() => { setHere(window.location.origin); }, []);
  const path = "/api/integrations/oauth/callback";
  const rows = [{ label: "Site publicado", url: `${PUBLISHED_ORIGIN}${path}` }];
  if (here && here !== PUBLISHED_ORIGIN) rows.push({ label: "Esta janela (visualização)", url: `${here}${path}` });
  return (
    <div className="mt-3 rounded-lg border border-white/10 bg-black/30 p-2.5">
      <p className="text-[10px] font-semibold tracking-[.12em] text-slate-500">ENDEREÇOS DE RETORNO PARA CADASTRAR NO APP DO PROVEDOR</p>
      <ul className="mt-2 space-y-2">
        {rows.map((row) => (
          <li key={row.url} className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="text-slate-500">{row.label}:</span>
            <code className="break-all rounded border border-white/10 bg-black/40 px-2 py-0.5 text-slate-200">{row.url}</code>
            <button type="button" onClick={() => { void navigator.clipboard?.writeText(row.url).then(() => { setCopied(row.url); window.setTimeout(() => setCopied(null), 2000); }); }} className="rounded border border-white/15 px-2 py-0.5 text-slate-300">{copied === row.url ? "Copiado" : "Copiar"}</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SetupNote({ setup }: { setup: ConnectSetup }) {
  const [copied, setCopied] = useState(false);
  if (setup.kind === "pronto" || setup.kind === "nao_se_aplica") return null;
  if (setup.kind === "plataforma") {
    return (
      <div className="mt-4 rounded-xl border border-emerald-400/15 bg-emerald-500/[.04] p-3 text-xs leading-5 text-slate-300">
        <p className="font-semibold text-emerald-300">{setup.verified === "verificado" ? "Já ligado pela plataforma" : setup.verified === "falhou" ? "Conexão da plataforma recusada" : "Conexão da plataforma sem resposta agora"}</p>
        <p className="mt-1">{setup.verified === "falhou" ? "Quem criou a conexão precisa reconectá-la nas conexões da Lovable." : "Não precisa conectar de novo aqui. Já está em uso em:"}</p>
        {setup.verified !== "falhou" ? <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1">{setup.usedIn.map((u) => <li key={u.to}><Link {...linkParts(u.to)} className="text-emerald-200 underline">{u.label}</Link></li>)}</ul> : null}
      </div>
    );
  }
  const title = setup.kind === "faltam_chaves" ? "Falta configurar antes de conectar" : setup.kind === "endereco_retorno" ? "O Google está recusando o login" : "Conexão por login ainda não existe";
  return (
    <div className="mt-4 rounded-xl border border-amber-400/20 bg-amber-500/[.04] p-3 text-xs leading-5 text-slate-300" role="note">
      <p className="font-semibold text-amber-300">{title}</p>
      {setup.kind === "faltam_chaves" ? <p className="mt-1">O botão aparece quando estas chaves do aplicativo do provedor forem salvas no servidor: <span className="font-mono text-amber-100">{setup.keys.join(", ")}</span>.</p> : null}
      {setup.kind === "endereco_retorno" ? (
        <>
          <p className="mt-1">No Google Cloud, abra Credenciais → seu cliente OAuth → "URIs de redirecionamento autorizados" e adicione este endereço:</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="break-all rounded border border-white/10 bg-black/40 px-2 py-1 text-[11px] text-amber-100">{setup.redirectUri}</code>
            <button type="button" onClick={() => { void navigator.clipboard?.writeText(setup.redirectUri).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 2000); }); }} className="rounded border border-amber-400/30 px-2 py-1 text-[11px] text-amber-100">{copied ? "Copiado" : "Copiar"}</button>
          </div>
          <p className="mt-1 text-slate-500">Depois de salvar, clique em "Verificar agora". O Google pode levar alguns minutos para aceitar.</p>
        </>
      ) : null}
      {setup.kind === "sem_fluxo" ? <p className="mt-1">Esta plataforma ainda não tem conexão por login construída aqui. Nenhuma conexão é simulada.</p> : null}
    </div>
  );
}

/** "O que falta eu fazer": one ordered list of what only the owner can do, with a "feito" box kept on this device. */
function OwnerTodoPanel({ projectId, items }: { projectId: string; items: TodoItem[] }) {
  const storageKey = `ninja:todo-done:${projectId}`;
  const [done, setDone] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  useEffect(() => {
    try { setDone(new Set(JSON.parse(window.localStorage.getItem(storageKey) ?? "[]") as string[])); } catch { setDone(new Set()); }
  }, [storageKey]);
  const toggle = (id: string) => {
    setDone((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id); else next.add(id);
      try { window.localStorage.setItem(storageKey, JSON.stringify([...next])); } catch { /* storage full or blocked: keep in memory */ }
      return next;
    });
  };
  const copy = (item: TodoItem) => {
    if (!item.copyText) return;
    void navigator.clipboard?.writeText(item.copyText).then(() => { setCopiedId(item.id); window.setTimeout(() => setCopiedId(null), 2000); });
  };
  return (
    <section className="mt-6 rounded-2xl border border-amber-400/20 bg-amber-500/[.04] p-5" aria-labelledby="todo-title">
      <p className="text-xs font-semibold tracking-[.18em] text-amber-300">O QUE FALTA EU FAZER</p>
      <h2 id="todo-title" className="mt-1 text-lg font-semibold text-white">{items.length ? `${items.length} ${items.length === 1 ? "passo depende" : "passos dependem"} de você` : "Nada depende de você agora"}</h2>
      <p className="mt-1 text-xs leading-5 text-slate-400">O que é isso? São as coisas que só você pode fazer (criar o app no site da empresa, colar chaves, cadastrar endereço). Em ordem: primeiro o que é grátis e sem aprovação. A lista se atualiza sozinha quando você clica em "Verificar agora".</p>
      {items.length ? (
        <ol className="mt-4 space-y-3">
          {items.map((item, index) => {
            const isDone = done.has(item.id);
            return (
              <li key={item.id} className={"rounded-xl border border-white/10 bg-black/25 p-4 " + (isDone ? "opacity-60" : "")}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <p className="text-sm font-medium text-white">{index + 1}. {item.title}</p>
                  <label className="flex min-h-10 cursor-pointer items-center gap-2 text-xs text-slate-300"><input type="checkbox" checked={isDone} onChange={() => toggle(item.id)} className="h-4 w-4 accent-red-500" />Feito</label>
                </div>
                <ul className="mt-2 space-y-1 text-xs leading-5 text-slate-400">{item.steps.map((step) => <li key={step}>• {step}</li>)}</ul>
                <div className="mt-3 flex flex-wrap gap-2">
                  {item.url ? <a href={item.url} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center rounded-lg border border-red-400/30 px-3 text-xs text-red-100 transition hover:bg-red-500/10">Abrir site oficial</a> : null}
                  {item.storageUrl ? <a href={item.storageUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center rounded-lg border border-emerald-400/30 px-3 text-xs text-emerald-100 transition hover:bg-emerald-500/10">Abrir painel Vercel</a> : null}
                  {item.copyText ? <button type="button" onClick={() => copy(item)} className="min-h-10 rounded-lg border border-white/10 px-3 text-xs text-slate-300 transition hover:bg-white/5">{copiedId === item.id ? "Copiado" : item.id.startsWith("redirect:") ? "Copiar endereço" : "Copiar nomes das chaves"}</button> : null}
                </div>
                {item.copyText && item.id.startsWith("redirect:") ? <code className="mt-2 block break-all rounded border border-white/10 bg-black/40 px-2 py-1 text-[11px] text-amber-100">{item.copyText}</code> : null}
              </li>
            );
          })}
        </ol>
      ) : null}
    </section>
  );
}

/** "Segredos do projeto": which secret NAMES each integration needs and whether they exist. Values are never shown. */
function SecretsPanel({ present }: { present: ReadonlySet<string> }) {
  const rows = secretInventory(present);
  return (
    <section className="mt-6 rounded-2xl border border-white/10 bg-black/25 p-5" aria-labelledby="secrets-title">
      <p className="text-xs font-semibold tracking-[.18em] text-slate-500">SEGREDOS DO PROJETO</p>
      <h2 id="secrets-title" className="mt-1 text-lg font-semibold text-white">Chaves guardadas no servidor</h2>
      <p className="mt-1 text-xs leading-5 text-slate-400">O que é isso? A lista das chaves que cada conexão precisa. Aqui aparece só o nome e se ela já existe — nunca o valor. Google Ads e Search Console não precisam de chave: já funcionam pela conexão da plataforma.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map(({ requirement, secrets, complete }) => (
          <article key={requirement.integrationId} className="rounded-xl border border-white/10 bg-black/20 p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-white">{requirement.integrationName}</p>
              <span className={"rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wider " + (complete ? statusClass.connected : statusClass.error)}>{complete ? "COMPLETO" : "FALTA CHAVE"}</span>
            </div>
            <ul className="mt-2 space-y-1">
              {secrets.map((secret) => (
                <li key={secret.name} className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="break-all font-mono text-slate-400">{secret.name}</span>
                  <span className={secret.present ? "text-emerald-300" : "text-amber-300"}>{secret.present ? "Sim" : "Não"}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}

function StatusCard({ label, value, detail }: { label: string; value: number; detail: string }) {
  return <article className="rounded-2xl border border-white/10 bg-black/25 p-5"><p className="text-xs tracking-[.14em] text-slate-500">{label}</p><p className="mt-2 text-3xl font-semibold text-white">{value}</p><p className="mt-1 text-xs text-slate-600">{detail}</p></article>;
}

function Info({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg border border-white/5 bg-black/20 p-3"><p className="text-[10px] tracking-[.12em] text-slate-600">{label}</p><p className="mt-1 text-xs text-slate-300">{value}</p></div>;
}

function FilterButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return <button type="button" onClick={onClick} className={active ? "rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs text-red-100" : "rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs text-slate-500"}>{children}</button>;
}
