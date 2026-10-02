import { createConfiguredAdsProviders } from "@/services/ads-command-runtime.server";
import { checkCampaignProviderReadiness } from "@/services/campaign-data-provider";
import { paymentProviderReadiness } from "@/services/payment-runtime.server";
import { INTEGRATIONS, type IntegrationStatus } from "@/config/integrations";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type IntegrationReadiness = {
  id: string;
  name: string;
  status: IntegrationStatus;
  checkedAt: string;
  auth: string;
  capabilities: readonly string[];
  source: string;
  reason?: string | undefined;
  lastError?: string | undefined;
  syncStatus?: string | undefined;
  lastSyncAt?: string | undefined;
  scopes?: readonly string[] | undefined;
  connectionId?: string | undefined;
  providerAccountId?: string | undefined;
  accountName?: string | undefined;
};

function safeReason(input: unknown): string | undefined {
  if (!(input instanceof Error)) return undefined;
  const message = input.message
    .replace(/bearer\s+[A-Za-z0-9._-]+/gi, "credencial")
    .replace(/access[_ -]?token[=: ]+[^\s,;]+/gi, "credencial")
    .replace(/secret[=: ]+[^\s,;]+/gi, "segredo");
  return message.slice(0, 240);
}

function envConfigured(names: string[]) {
  return names.every((name) => Boolean(process.env[name]?.trim()));
}

export async function getIntegrationReadiness(projectId?: string): Promise<IntegrationReadiness[]> {
  const checkedAt = new Date().toISOString();
  const results = new Map<string, IntegrationReadiness>();

  for (const item of INTEGRATIONS) {
    results.set(item.id, {
      id: item.id,
      name: item.name,
      status: item.status === "soon" ? "soon" : "not_connected",
      checkedAt,
      auth: item.auth,
      capabilities: item.capabilities,
      source: "registry",
    });
  }

  const ads = await checkCampaignProviderReadiness(createConfiguredAdsProviders());
  for (const result of ads) {
    const id = result.channel === "meta" ? "meta-ads" : result.channel === "google" ? "google-ads" : "tiktok-ads";
    results.set(id, {
      ...results.get(id)!,
      status: result.connected ? "connected" : result.configured ? "configured" : "not_connected",
      source: "ads-provider-readiness",
      reason: safeReason(result.lastError),
      lastError: safeReason(result.lastError),
    });
  }

  const payments = await paymentProviderReadiness();
  for (const result of payments) {
    const id = result.provider === "mercado_pago" ? "mercado-pago" : result.provider;
    const current = results.get(id);
    if (!current) continue;
    results.set(id, {
      ...current,
      status: result.verified ? "connected" : result.registered ? "error" : "not_connected",
      source: "payment-provider-readiness",
      reason: result.verified ? undefined : result.registered ? "Verificação do provider falhou." : "Credenciais do servidor não configuradas.",
    });
  }

  const staticCredentialChecks: Array<[string, string[]]> = [
    ["woocommerce", ["WOOCOMMERCE_URL", "WOOCOMMERCE_CONSUMER_KEY", "WOOCOMMERCE_CONSUMER_SECRET"]],
    ["hotmart", ["HOTMART_CLIENT_ID", "HOTMART_CLIENT_SECRET"]],
    ["kiwify", ["KIWIFY_API_KEY"]],
  ];
  for (const [id, names] of staticCredentialChecks) {
    const current = results.get(id);
    if (current && envConfigured(names)) {
      results.set(id, { ...current, status: "configured", source: "server-environment", reason: "Credenciais presentes; verificação externa ainda não implementada." });
    }
  }

  const connectionsResult = projectId
    ? await supabaseAdmin
      .from("integration_connections")
      .select("id,provider_id,provider_account_id,account_name,status,scopes,sync_status,last_sync_at,last_error,updated_at")
      .eq("project_id", projectId)
      .order("updated_at", { ascending: false })
    : { data: [], error: null };
  if (!connectionsResult.error) {
    const seenProviders = new Set<string>();
    for (const connection of connectionsResult.data ?? []) {
      const providerId = String(connection.provider_id);
      if (seenProviders.has(providerId)) continue;
      seenProviders.add(providerId);
      const id = providerId;
      const current = results.get(id);
      if (!current) continue;
      results.set(id, {
        ...current,
        status: connection.status === "connected" ? "connected" : connection.status === "expired" ? "error" : current.status,
        source: "integration-connections",
        reason: connection.last_error ? safeReason(new Error(String(connection.last_error))) : current.reason,
        lastError: connection.last_error ? safeReason(new Error(String(connection.last_error))) : current.lastError,
        syncStatus: connection.sync_status,
        connectionId: String(connection.id),
        providerAccountId: String(connection.provider_account_id ?? ""),
        accountName: typeof connection.account_name === "string" ? connection.account_name : undefined,
        lastSyncAt: connection.last_sync_at ?? undefined,
        scopes: Array.isArray(connection.scopes) ? connection.scopes : undefined,
      });
    }
  }

  return [...results.values()];
}
