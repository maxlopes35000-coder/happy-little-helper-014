import { eventKey, summarize, verifyInbound, type InboundProvider, type InboundRequest } from "@/services/inbound-webhooks";

export type InboundOutcome =
  | { status: 200; body: { ok: true; deduplicated?: boolean; eventId?: string } }
  | { status: 400 | 401 | 404 | 410 | 413 | 500; body: { error: string } };

/**
 * Shared by the public URL and the "Receber evento de teste" button, so the test exercises the exact
 * same checks: endpoint active → signature/token → JSON → dedupe by event identity → write → reread.
 */
export async function processInbound(endpointId: string, req: InboundRequest, opts: { isTest?: boolean } = {}): Promise<InboundOutcome> {
  if (!/^[0-9a-f-]{36}$/i.test(endpointId)) return { status: 404, body: { error: "endpoint_not_found" } };
  if (req.raw.length > 512_000) return { status: 413, body: { error: "payload_too_large" } };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: endpoint } = await supabaseAdmin.from("inbound_webhook_endpoints").select("id, provider, active").eq("id", endpointId).maybeSingle();
  if (!endpoint) return { status: 404, body: { error: "endpoint_not_found" } };
  if (!endpoint.active) return { status: 410, body: { error: "endpoint_disabled" } };
  const { data: secretRow } = await supabaseAdmin.from("inbound_webhook_secrets").select("secret").eq("endpoint_id", endpointId).maybeSingle();
  if (!secretRow?.secret) return { status: 500, body: { error: "endpoint_secret_missing" } };

  const provider = endpoint.provider as InboundProvider;
  const verdict = await verifyInbound(provider, secretRow.secret, req);
  if (!verdict.ok) return { status: 401, body: { error: verdict.reason } };

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(req.raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { status: 400, body: { error: "json_object_required" } };
    body = parsed as Record<string, unknown>;
  } catch {
    return { status: 400, body: { error: "invalid_json" } };
  }

  const key = await eventKey(provider, body, req.raw, req.headers);
  const summary = summarize(provider, body);
  const { data: saved, error } = await supabaseAdmin.from("inbound_webhook_events")
    .insert({ endpoint_id: endpointId, project_id: "00000000-0000-0000-0000-000000000000", provider, event_key: key, event_type: summary.event_type ?? null, is_test: opts.isTest === true, signed: verdict.signed, summary: summary as never })
    .select("id").single();
  if (error) {
    if (/duplicate|unique/i.test(error.message)) return { status: 200, body: { ok: true, deduplicated: true } };
    console.error("[inbound-webhook] persist failed", error.message);
    return { status: 500, body: { error: "persist_failed" } };
  }
  // Success only after the row reads back.
  const { data: reread } = await supabaseAdmin.from("inbound_webhook_events").select("id").eq("id", saved.id).maybeSingle();
  if (!reread) return { status: 500, body: { error: "persist_unconfirmed" } };
  await supabaseAdmin.from("inbound_webhook_endpoints").update({ last_event_at: new Date().toISOString() }).eq("id", endpointId);
  return { status: 200, body: { ok: true, eventId: saved.id } };
}
