import { createClient } from "npm:@supabase/supabase-js@2";
import type { Channel, Envelope, MessageRow, TargetInput } from "./types.ts";
import {
  createGoogleCampaign,
  createMetaCampaign,
  sendEmail,
  sendTelegram,
  sendWhatsApp,
} from "./providers.ts";

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
  "access-control-allow-methods": "POST, OPTIONS",
};

type SupabaseAdmin = ReturnType<typeof createClient>;

type Payload = Record<string, unknown>;

const PER_MESSAGE: Channel[] = ["whatsapp", "telegram", "email"];
const MANUAL: Channel[] = ["whatsapp_group", "facebook_group"];
const ADS: Channel[] = ["meta_ads", "google_ads"];

function reply(status: number, body: Envelope): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "content-type": "application/json" },
  });
}

function messageOf(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  return String(error);
}

function render(template: string, vars: Record<string, unknown>): string {
  return template.replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (_, key: string) => {
    const value = vars[key];
    return value === undefined || value === null ? "" : String(value);
  });
}

function shareLink(channel: Channel, body: string, url: string): string {
  if (channel === "whatsapp_group") {
    return `https://wa.me/?text=${encodeURIComponent(body)}`;
  }
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) throw new Error("supabase_env_missing");

    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (!jwt) return reply(401, { ok: false, error: "unauthorized" });

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: authData, error: authError } = await admin.auth.getUser(jwt);
    if (authError || !authData?.user) {
      return reply(401, { ok: false, error: "unauthorized" });
    }
    const userId = authData.user.id;

    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? "");
    const payload = (body?.payload ?? {}) as Payload;

    const data = await handle(admin, userId, action, payload);
    return reply(200, { ok: true, data });
  } catch (error) {
    return reply(200, { ok: false, error: messageOf(error) });
  }
});

async function handle(
  admin: ReturnType<typeof createClient>,
  userId: string,
  action: string,
  payload: Payload,
): Promise<unknown> {
  switch (action) {
    case "save_account":
      return saveAccount(admin, userId, payload);
    case "create_campaign":
      return createCampaign(admin, userId, payload);
    case "list_campaigns":
      return listCampaigns(admin, userId);
    case "add_targets":
      return addTargets(admin, userId, payload);
    case "enqueue":
      return enqueue(admin, userId, payload);
    case "run":
      return run(admin, userId, payload);
    case "launch_ads":
      return launchAds(admin, userId, payload);
    case "reset_failed":
      return resetFailed(admin, userId, payload);
    case "status":
      return status(admin, userId, payload);
    default:
      throw new Error(`unknown_action:${action}`);
  }
}

/* ------------------------------------------------------------------ */

async function saveAccount(admin: SupabaseAdmin, userId: string, payload: Payload) {
  const channel = payload.channel as Channel;
  if (!channel) throw new Error("channel_required");
  const label = String(payload.label ?? "default");
  const config = (payload.config ?? {}) as Record<string, unknown>;

  const { data, error } = await admin
    .from("dispatch_accounts")
    .upsert(
      { user_id: userId, channel, label, config, status: "ready" },
      { onConflict: "user_id,channel,label" },
    )
    .select("id,channel,label,status")
    .single();
  if (error) throw error;
  return data;
}

async function createCampaign(admin: SupabaseAdmin, userId: string, payload: Payload) {
  const row = {
    user_id: userId,
    name: String(payload.name ?? "").trim(),
    product_name: payload.product_name ? String(payload.product_name) : null,
    offer_url: String(payload.offer_url ?? "").trim(),
    message_body: String(payload.message_body ?? "").trim(),
    image_url: payload.image_url ? String(payload.image_url).trim() : null,
    daily_cap: Number(payload.daily_cap ?? 200),
  };
  if (row.name.length < 2) throw new Error("name_required");
  if (!/^https:\/\//.test(row.offer_url)) throw new Error("offer_url_must_be_https");
  if (!row.message_body) throw new Error("message_required");

  const { data, error } = await admin
    .from("dispatch_campaigns")
    .insert(row)
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

async function listCampaigns(admin: SupabaseAdmin, userId: string) {
  const { data, error } = await admin
    .from("dispatch_campaigns")
    .select("id, name, product_name, offer_url, message_body, image_url, status, daily_cap, updated_at")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  return data ?? [];
}

async function addTargets(admin: SupabaseAdmin, userId: string, payload: Payload) {
  const campaignId = String(payload.campaign_id ?? "");
  const targets = (payload.targets ?? []) as TargetInput[];
  if (!campaignId) throw new Error("campaign_required");
  if (!targets.length) throw new Error("targets_required");

  const rows = targets.map((t) => ({
    user_id: userId,
    campaign_id: campaignId,
    channel: t.channel,
    address: String(t.address).trim(),
    display_name: t.display_name ?? null,
    consent: Boolean(t.consent),
    vars: t.vars ?? {},
  }));

  const { error } = await admin
    .from("dispatch_targets")
    .upsert(rows, {
      onConflict: "campaign_id,channel,address",
      ignoreDuplicates: true,
    });
  if (error) throw error;
  return { inserted: rows.length };
}

async function enqueue(admin: SupabaseAdmin, userId: string, payload: Payload) {
  const campaignId = String(payload.campaign_id ?? "");
  if (!campaignId) throw new Error("campaign_required");

  const { data: campaign, error: campaignError } = await admin
    .from("dispatch_campaigns")
    .select("*")
    .eq("id", campaignId)
    .eq("user_id", userId)
    .single();
  if (campaignError) throw campaignError;

  const { data: targets, error: targetError } = await admin
    .from("dispatch_targets")
    .select("*")
    .eq("campaign_id", campaignId)
    .eq("user_id", userId);
  if (targetError) throw targetError;

  const wanted = new Set<Channel>(
    (Array.isArray(payload.channels) && payload.channels.length ? payload.channels : (targets ?? []).map((t) => t.channel)) as Channel[],
  );

  const rows: Record<string, unknown>[] = [];
  let skipped = 0;
  let manual = 0;

  for (const t of targets ?? []) {
    const channel = t.channel as Channel;
    if (!wanted.has(channel)) continue;
    if (ADS.includes(channel)) continue;

    const vars = {
      nome: t.display_name ?? "",
      produto: campaign.product_name ?? campaign.name,
      link: campaign.offer_url,
      ...(t.vars ?? {}),
    };
    const rendered = render(campaign.message_body, vars);

    if (MANUAL.includes(channel)) {
      manual++;
      rows.push({
        user_id: userId,
        campaign_id: campaignId,
        target_id: t.id,
        channel,
        address: t.address,
        rendered_body: rendered.includes(campaign.offer_url)
          ? rendered
          : `${rendered}\n\n${campaign.offer_url}`,
        status: "manual",
      });
      continue;
    }

    if (channel === "whatsapp" && !t.consent) {
      skipped++;
      rows.push({
        user_id: userId,
        campaign_id: campaignId,
        target_id: t.id,
        channel,
        address: t.address,
        rendered_body: rendered,
        status: "skipped",
        error: "sem_consentimento",
      });
      continue;
    }

    rows.push({
      user_id: userId,
      campaign_id: campaignId,
      target_id: t.id,
      channel,
      address: t.address,
      rendered_body: rendered,
      status: "queued",
      scheduled_for: new Date().toISOString(),
    });
  }

  for (let i = 0; i < rows.length; i += 500) {
    const chunk = rows.slice(i, i + 500);
    const { error } = await admin.from("dispatch_messages").insert(chunk);
    if (error) throw error;
  }

  await admin.from("dispatch_events").insert({
    user_id: userId,
    campaign_id: campaignId,
    kind: "enqueue",
    detail: { queued: rows.length - skipped - manual, skipped, manual },
  });

  return {
    queued: rows.length - skipped - manual,
    skipped,
    manual,
    manual_links: rows
      .filter((r) => r.status === "manual")
      .map((r) => ({
        channel: r.channel,
        url: shareLink(r.channel as Channel, String(r.rendered_body), campaign.offer_url),
      })),
  };
}

async function accountFor(admin: SupabaseAdmin, userId: string, channel: Channel) {
  const ready = await admin
    .from("dispatch_accounts")
    .select("*")
    .eq("user_id", userId)
    .eq("channel", channel)
    .eq("status", "ready")
    .limit(1)
    .maybeSingle();
  if (ready.error) throw ready.error;
  if (ready.data) return ready.data;

  const any = await admin
    .from("dispatch_accounts")
    .select("*")
    .eq("user_id", userId)
    .eq("channel", channel)
    .limit(1)
    .maybeSingle();
  if (any.error) throw any.error;
  return any.data;
}

async function sendOne(
  admin: SupabaseAdmin,
  userId: string,
  row: MessageRow,
): Promise<{ ok: boolean; providerId?: string; error?: string }> {
  const account = await accountFor(admin, userId, row.channel);
  if (!account) return { ok: false, error: `conta_${row.channel}_nao_configurada` };
  const cfg = account.config ?? {};

  try {
    if (row.channel === "whatsapp") {
      return await sendWhatsApp(cfg, row.address, row.rendered_body);
    }
    if (row.channel === "telegram") {
      return await sendTelegram(cfg, row.address, row.rendered_body);
    }
    if (row.channel === "email") {
      return await sendEmail(cfg, row.address, row.rendered_body);
    }
    return { ok: false, error: `canal_sem_envio_direto:${row.channel}` };
  } catch (error) {
    return { ok: false, error: messageOf(error) };
  }
}

function startOfUtcDay(): string {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
}

async function sentToday(
  admin: SupabaseAdmin,
  userId: string,
  campaignId: string | null,
): Promise<number> {
  let query = admin
    .from("dispatch_messages")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("status", "sent")
    .gte("sent_at", startOfUtcDay());
  if (campaignId) query = query.eq("campaign_id", campaignId);
  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
}

async function run(admin: SupabaseAdmin, userId: string, payload: Payload) {
  const limit = Math.min(Math.max(Number(payload.limit ?? 25), 1), 100);
  const campaignId = payload.campaign_id ? String(payload.campaign_id) : null;

  // O limite diário é do servidor: conta o que já saiu hoje (UTC) na campanha
  // e reduz o lote. O que passa do limite continua na fila para amanhã.
  let allowed = limit;
  let capped = false;
  if (campaignId) {
    const { data: campaign, error: campaignError } = await admin
      .from("dispatch_campaigns")
      .select("daily_cap")
      .eq("id", campaignId)
      .eq("user_id", userId)
      .single();
    if (campaignError) throw campaignError;
    const cap = Math.max(0, Number(campaign?.daily_cap ?? 0));
    if (cap > 0) {
      const used = await sentToday(admin, userId, campaignId);
      const room = Math.max(0, cap - used);
      capped = room < limit;
      allowed = Math.min(limit, room);
    }
  }

  if (allowed <= 0) {
    return {
      processed: 0,
      sent: 0,
      failed: 0,
      retried: 0,
      remaining: await pending(admin, userId),
      capped: true,
    };
  }

  const { data: batch, error } = await admin.rpc("claim_dispatch_batch", {
    p_user_id: userId,
    p_limit: allowed,
    p_campaign_id: campaignId,
  });
  if (error) throw error;

  const rows = (batch ?? []) as MessageRow[];
  let sent = 0;
  let failed = 0;
  let retried = 0;

  for (const row of rows) {
    const result = await sendOne(admin, userId, row);
    const now = new Date().toISOString();

    if (result.ok) {
      sent++;
      await admin
        .from("dispatch_messages")
        .update({
          status: "sent",
          sent_at: now,
          provider_message_id: result.providerId ?? null,
          error: null,
        })
        .eq("id", row.id);
    } else {
      failed++;
      const canRetry = row.attempts < row.max_attempts;
      if (canRetry) retried++;
      const backoffMs = Math.min(2 ** row.attempts * 30_000, 15 * 60_000);
      await admin
        .from("dispatch_messages")
        .update({
          status: canRetry ? "queued" : "failed",
          error: result.error ?? "erro_desconhecido",
          scheduled_for: canRetry
            ? new Date(Date.now() + backoffMs).toISOString()
            : undefined,
        })
        .eq("id", row.id);
    }

    await sleep(350);
  }

  return {
    processed: rows.length,
    sent,
    failed,
    retried,
    remaining: await pending(admin, userId),
    capped,
  };
}

async function pending(admin: SupabaseAdmin, userId: string): Promise<number> {
  const { count } = await admin
    .from("dispatch_messages")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("status", "queued");
  return count ?? 0;
}

async function launchAds(admin: SupabaseAdmin, userId: string, payload: Payload) {
  const campaignId = String(payload.campaign_id ?? "");
  const channel = payload.channel as Channel;
  if (!ADS.includes(channel)) throw new Error("ad_channel_required");

  const { data: campaign, error: campaignError } = await admin
    .from("dispatch_campaigns")
    .select("*")
    .eq("id", campaignId)
    .eq("user_id", userId)
    .single();
  if (campaignError) throw campaignError;

  const account = await accountFor(admin, userId, channel);
  if (!account) throw new Error(`conta_${channel}_nao_configurada`);
  const cfg = account.config ?? {};

  const result =
    channel === "meta_ads"
      ? await createMetaCampaign(cfg, campaign)
      : await createGoogleCampaign(cfg, campaign);

  await admin.from("dispatch_events").insert({
    user_id: userId,
    campaign_id: campaignId,
    channel,
    kind: "launch_ads",
    detail: { provider_id: result.providerId ?? null },
  });

  return result;
}

async function resetFailed(admin: SupabaseAdmin, userId: string, payload: Payload) {
  const campaignId = String(payload.campaign_id ?? "");
  const { error, count } = await admin
    .from("dispatch_messages")
    .update({ status: "queued", attempts: 0, error: null, scheduled_for: new Date().toISOString() }, { count: "exact" })
    .eq("user_id", userId)
    .eq("campaign_id", campaignId)
    .eq("status", "failed");
  if (error) throw error;
  return { requeued: count ?? 0 };
}

async function status(admin: SupabaseAdmin, userId: string, payload: Payload) {
  const campaignId = String(payload.campaign_id ?? "");
  const { data, error } = await admin
    .from("dispatch_messages")
    .select("status,channel")
    .eq("user_id", userId)
    .eq("campaign_id", campaignId);
  if (error) throw error;

  const byStatus: Record<string, number> = {};
  const byChannel: Record<string, Record<string, number>> = {};
  for (const row of data ?? []) {
    byStatus[row.status] = (byStatus[row.status] ?? 0) + 1;
    byChannel[row.channel] ??= {};
    byChannel[row.channel][row.status] = (byChannel[row.channel][row.status] ?? 0) + 1;
  }
  return { by_status: byStatus, by_channel: byChannel };
}
