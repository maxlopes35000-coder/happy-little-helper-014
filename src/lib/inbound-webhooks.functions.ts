import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { hmacHex, testPayload, validateProviderSecret, webhookPath, type InboundProvider } from "@/services/inbound-webhooks";

type Fail = { status: "forbidden" | "invalid" | "not_found" | "error"; message: string };

function randomSecret(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * Creates an inbound webhook URL for the project. For Kiwify/Hotmart the person pastes the token the
 * platform shows; for the generic webhook the server generates one and returns it ONCE.
 */
export const createInboundWebhook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({
    projectId: z.string().uuid(),
    provider: z.enum(["generic", "kiwify", "hotmart", "zypher"]),
    label: z.string().trim().min(1).max(80),
    providerSecret: z.string().max(500).optional(),
  }).parse(d))
  .handler(async ({ data, context }): Promise<{ status: "ok"; endpointId: string; path: string; secretOnce?: string } | Fail> => {
    const { data: canWrite } = await context.supabase.rpc("can_write_project", { _project: data.projectId });
    if (canWrite !== true) return { status: "forbidden", message: "Seu papel neste projeto só permite ver." };
    const provider = data.provider as InboundProvider;
    const problem = validateProviderSecret(provider, data.providerSecret ?? "");
    if (problem) return { status: "invalid", message: problem };
    const secret = provider === "generic" ? randomSecret() : (data.providerSecret ?? "").trim();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: endpoint, error } = await supabaseAdmin.from("inbound_webhook_endpoints")
      .insert({ project_id: data.projectId, provider, label: data.label, created_by: context.userId, secret_hint: `…${secret.slice(-4)}` })
      .select("id").single();
    if (error || !endpoint) return { status: "error", message: "Não foi possível criar a URL agora." };
    const { error: secretError } = await supabaseAdmin.from("inbound_webhook_secrets").insert({ endpoint_id: endpoint.id, secret });
    if (secretError) {
      await supabaseAdmin.from("inbound_webhook_endpoints").delete().eq("id", endpoint.id);
      return { status: "error", message: "Não foi possível guardar o código de verificação." };
    }
    await supabaseAdmin.from("ninja_security_audit").insert({ actor_user_id: context.userId, project_id: data.projectId, action: "inbound_webhook.created", target_type: "inbound_webhook", target_id: endpoint.id, metadata: { provider } as never } as never);
    return { status: "ok", endpointId: endpoint.id, path: webhookPath(endpoint.id), ...(provider === "generic" ? { secretOnce: secret } : {}) };
  });

/** Sends a correctly signed test delivery through the same checks the public URL uses. */
export const sendInboundTestEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ endpointId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ status: "ok"; eventId?: string | undefined; deduplicated?: boolean | undefined } | Fail> => {
    const { data: endpoint } = await context.supabase.from("inbound_webhook_endpoints").select("id, project_id, provider, active").eq("id", data.endpointId).maybeSingle();
    if (!endpoint) return { status: "not_found", message: "URL não encontrada neste projeto." };
    const { data: canWrite } = await context.supabase.rpc("can_write_project", { _project: endpoint.project_id });
    if (canWrite !== true) return { status: "forbidden", message: "Seu papel neste projeto só permite ver." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: secretRow } = await supabaseAdmin.from("inbound_webhook_secrets").select("secret").eq("endpoint_id", endpoint.id).maybeSingle();
    if (!secretRow?.secret) return { status: "error", message: "O código de verificação desta URL não foi encontrado." };
    const provider = endpoint.provider as InboundProvider;
    const raw = JSON.stringify(testPayload(provider, crypto.randomUUID().slice(0, 8)));
    const url = new URL(`https://ninja.internal${webhookPath(endpoint.id)}`);
    const headers = new Headers({ "content-type": "application/json" });
    if (provider === "kiwify") url.searchParams.set("signature", await hmacHex("SHA-1", secretRow.secret, raw));
    if (provider === "hotmart") headers.set("x-hotmart-hottok", secretRow.secret);
    if (provider === "zypher") { const ts = String(Math.floor(Date.now() / 1000)); headers.set("x-webhook-timestamp", ts); headers.set("x-webhook-signature-v2", await hmacHex("SHA-256", secretRow.secret, `${ts}.${raw}`)); }
    if (provider === "generic") { url.searchParams.set("token", secretRow.secret); headers.set("x-ninja-signature", `sha256=${await hmacHex("SHA-256", secretRow.secret, raw)}`); }
    const { processInbound } = await import("@/lib/inbound-webhook.server");
    const outcome = await processInbound(endpoint.id, { raw, url: url.toString(), headers }, { isTest: true });
    if (outcome.status !== 200) return { status: "error", message: `O teste foi recusado: ${"error" in outcome.body ? outcome.body.error : outcome.status}` };
    return { status: "ok", eventId: outcome.body.eventId, deduplicated: outcome.body.deduplicated };
  });

export const disableInboundWebhook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ endpointId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ status: "ok" } | Fail> => {
    const { data: endpoint } = await context.supabase.from("inbound_webhook_endpoints").select("id, project_id").eq("id", data.endpointId).maybeSingle();
    if (!endpoint) return { status: "not_found", message: "URL não encontrada neste projeto." };
    const { data: canWrite } = await context.supabase.rpc("can_write_project", { _project: endpoint.project_id });
    if (canWrite !== true) return { status: "forbidden", message: "Seu papel neste projeto só permite ver." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("inbound_webhook_endpoints").update({ active: false, disabled_at: new Date().toISOString() }).eq("id", endpoint.id);
    if (error) return { status: "error", message: "Não foi possível desativar agora." };
    await supabaseAdmin.from("ninja_security_audit").insert({ actor_user_id: context.userId, project_id: endpoint.project_id, action: "inbound_webhook.disabled", target_type: "inbound_webhook", target_id: endpoint.id, metadata: {} as never } as never);
    return { status: "ok" };
  });
