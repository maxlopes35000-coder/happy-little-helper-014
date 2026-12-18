import { createClient } from "npm:@supabase/supabase-js@2";
import {
  buildContent,
  buildPages,
  scheduleItems,
  sitemapXml,
  type Offer,
} from "./copy.ts";

type SupabaseAdmin = ReturnType<typeof createClient>;
type Payload = Record<string, unknown>;

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
  "access-control-allow-methods": "POST, GET, OPTIONS",
};

function json(status: number, body: unknown): Response {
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

function offerOf(row: unknown): Offer {
  if (!row || typeof row !== "object") throw new Error("offer_invalid");
  const value = row as Record<string, unknown>;
  return {
    product: row.product,
    audience: row.audience,
    pain: row.pain,
    outcome: row.outcome,
    price: row.price,
    link: row.link,
    proof: row.proof,
    niche: row.niche,
  };
}

function randomCode(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

async function hashIp(ip: string): Promise<string> {
  const data = new TextEncoder().encode(`ninja:${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .slice(0, 8)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json(500, { ok: false, error: "supabase_env_missing" });

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  /* ---------------------------------------------------- redirect público */
  if (req.method === "GET") {
    const code = new URL(req.url).searchParams.get("r");
    if (!code) return json(400, { ok: false, error: "code_required" });

    const forwarded = req.headers.get("x-forwarded-for") ?? "";
    const ipHash = await hashIp(forwarded.split(",")[0]?.trim() || "unknown");

    const { data, error } = await admin.rpc("organic_register_click", {
      p_code: code,
      p_ip_hash: ipHash,
      p_user_agent: req.headers.get("user-agent") ?? "",
      p_referer: req.headers.get("referer") ?? "",
    });
    if (error) return json(500, { ok: false, error: error.message });

    const target = Array.isArray(data) && data[0]?.offer_url;
    if (!target) return json(404, { ok: false, error: "code_not_found" });

    const dest = new URL(target);
    dest.searchParams.set("ref", code);
    dest.searchParams.set("utm_source", "indicacao");
    dest.searchParams.set("utm_medium", "referral");
    return new Response(null, {
      status: 302,
      headers: { ...CORS, location: dest.toString() },
    });
  }

  try {
    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (!jwt) return json(401, { ok: false, error: "unauthorized" });
    const { data: authData, error: authError } = await admin.auth.getUser(jwt);
    if (authError || !authData?.user) return json(401, { ok: false, error: "unauthorized" });

    const userId = authData.user.id;
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? "");
    const payload = (body?.payload ?? {}) as Payload;

    const result = await handle(admin, userId, action, payload, req);
    return json(200, { ok: true, data: result });
  } catch (error) {
    return json(200, { ok: false, error: messageOf(error) });
  }
});

async function handle(
  admin: SupabaseAdmin,
  userId: string,
  action: string,
  payload: Payload,
  req: Request,
): Promise<unknown> {
  switch (action) {
    case "save_offer":
      return saveOffer(admin, userId, payload);
    case "build_pages":
      return buildPagesAction(admin, userId, payload);
    case "build_content":
      return buildContentAction(admin, userId, payload);
    case "schedule":
      return scheduleAction(admin, userId, payload);
    case "build_all":
      return buildAll(admin, userId, payload);
    case "sitemap":
      return sitemapAction(admin, userId, payload);
    case "ping_indexnow":
      return pingIndexNow(payload);
    case "create_referral":
      return createReferral(admin, userId, payload, req);
    case "referral_stats":
      return referralStats(admin, userId);
    default:
      throw new Error(`unknown_action:${action}`);
  }
}

async function getOffer(admin: SupabaseAdmin, userId: string, offerId: string) {
  const { data, error } = await admin
    .from("organic_offers")
    .select("*")
    .eq("id", offerId)
    .eq("user_id", userId)
    .single();
  if (error) throw error;
  return data;
}

async function saveOffer(admin: SupabaseAdmin, userId: string, payload: Payload) {
  const row = {
    user_id: userId,
    product: String(payload.product ?? "").trim(),
    audience: String(payload.audience ?? "").trim(),
    pain: String(payload.pain ?? "").trim(),
    outcome: String(payload.outcome ?? "").trim(),
    price: payload.price ? String(payload.price).trim() : null,
    link: String(payload.link ?? "").trim(),
    proof: payload.proof ? String(payload.proof).trim() : null,
    niche: payload.niche ? String(payload.niche).trim() : null,
  };
  if (!row.product || !row.audience || !row.pain || !row.outcome) {
    throw new Error("offer_fields_required");
  }
  if (!/^https:\/\//.test(row.link)) throw new Error("offer_link_must_be_https");

  const { data, error } = await admin
    .from("organic_offers")
    .insert(row)
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

async function buildPagesAction(admin: SupabaseAdmin, userId: string, payload: Payload) {
  const offerId = String(payload.offer_id ?? "");
  const offer = offerOf(await getOffer(admin, userId, offerId));
  const pages = buildPages(offer);

  const rows = pages.map((page) => ({
    user_id: userId,
    offer_id: offerId,
    ...page,
  }));

  const { error } = await admin
    .from("organic_pages")
    .upsert(rows, { onConflict: "offer_id,slug" });
  if (error) throw error;
  return { pages: rows.length, slugs: pages.map((p) => p.slug) };
}

async function buildContentAction(admin: SupabaseAdmin, userId: string, payload: Payload) {
  const offerId = String(payload.offer_id ?? "");
  const offer = offerOf(await getOffer(admin, userId, offerId));
  const items = buildContent(offer);

  const del = await admin
    .from("organic_content")
    .delete()
    .eq("offer_id", offerId)
    .eq("user_id", userId);
  if (del.error) throw del.error;

  const rows = items.map((item) => ({
    user_id: userId,
    offer_id: offerId,
    ...item,
    status: "idea",
  }));
  const { error } = await admin.from("organic_content").insert(rows);
  if (error) throw error;
  return { items: rows.length };
}

async function scheduleAction(admin: SupabaseAdmin, userId: string, payload: Payload) {
  const offerId = String(payload.offer_id ?? "");
  const startISO = String(payload.start ?? new Date().toISOString());
  const perDay = Math.min(Math.max(Number(payload.per_day ?? 2), 1), 5);

  const { data, error } = await admin
    .from("organic_content")
    .select("*")
    .eq("offer_id", offerId)
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (error) throw error;

  const items = (data ?? []).map((row) => ({
    platform: row.platform,
    angle: row.angle,
    hook: row.hook,
    script: row.script,
    caption: row.caption,
    hashtags: row.hashtags ?? [],
    cta: row.cta,
  }));

  const scheduled = scheduleItems(items, startISO, perDay);

  for (let i = 0; i < scheduled.length; i++) {
    const row = data[i];
    const { error: updateError } = await admin
      .from("organic_content")
      .update({ scheduled_for: scheduled[i].scheduled_for, status: "scheduled" })
      .eq("id", row.id)
      .eq("user_id", userId);
    if (updateError) throw updateError;
  }

  return { scheduled: scheduled.length };
}

async function buildAll(admin: SupabaseAdmin, userId: string, payload: Payload) {
  const pages = await buildPagesAction(admin, userId, payload);
  const content = await buildContentAction(admin, userId, payload);
  const schedule = await scheduleAction(admin, userId, {
    ...payload,
    start: payload.start ?? new Date().toISOString(),
  });
  return { ...pages, ...content, ...schedule };
}

async function sitemapAction(admin: SupabaseAdmin, userId: string, payload: Payload) {
  const offerId = String(payload.offer_id ?? "");
  const host = String(payload.host ?? "").trim();
  if (!host) throw new Error("host_required");

  const { data, error } = await admin
    .from("organic_pages")
    .select("slug")
    .eq("offer_id", offerId)
    .eq("user_id", userId);
  if (error) throw error;

  const xml = sitemapXml(host, (data ?? []).map((row) => row.slug));
  return { xml };
}

async function pingIndexNow(payload: Payload) {
  const host = String(payload.host ?? "").replace(/^https?:\/\//, "").replace(/\/$/, "");
  const key = String(payload.key ?? "");
  const urls = (payload.urls ?? []) as string[];
  if (!host || !key || !urls.length) throw new Error("host_key_urls_required");

  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host,
      key,
      keyLocation: `https://${host}/${key}.txt`,
      urlList: urls.slice(0, 10000),
    }),
  });

  return { status: res.status, ok: res.ok };
}

async function createReferral(admin: SupabaseAdmin, userId: string, payload: Payload, req: Request) {
  const offerId = String(payload.offer_id ?? "");
  const offer = await getOffer(admin, userId, offerId);
  const code = randomCode();

  const { error } = await admin.from("organic_referrals").insert({
    user_id: userId,
    offer_id: offerId,
    code,
    label: payload.label ? String(payload.label) : null,
    offer_url: offer.link,
    reward_cents: Number(payload.reward_cents ?? 0),
  });
  if (error) throw error;

  const origin = new URL(req.url).origin;
  return { code, link: `${origin}/functions/v1/organic-engine?r=${code}` };
}

async function referralStats(admin: SupabaseAdmin, userId: string) {
  const { data, error } = await admin
    .from("organic_referrals")
    .select("id,code,label,offer_url,clicks,conversions,reward_cents,created_at")
    .eq("user_id", userId)
    .order("clicks", { ascending: false });
  if (error) throw error;

  const totalClicks = (data ?? []).reduce((sum: number, row) => sum + (row.clicks ?? 0), 0);
  const totalConversions = (data ?? []).reduce(
    (sum: number, row) => sum + (row.conversions ?? 0),
    0,
  );
  return { referrals: data ?? [], total_clicks: totalClicks, total_conversions: totalConversions };
}
