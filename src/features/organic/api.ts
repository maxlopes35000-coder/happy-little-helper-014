import { supabase } from "@/integrations/supabase/client";
import {
  organicDb,
  type OrganicContentRow,
  type OrganicOfferRow,
  type OrganicPageRow,
  type OrganicReferralRow,
} from "./db";

export type Offer = OrganicOfferRow;
export type Page = Pick<
  OrganicPageRow,
  "id" | "page_type" | "slug" | "title" | "meta_description" | "h1" | "body_md" | "faq" | "keywords" | "status"
>;
export type ContentItem = Pick<
  OrganicContentRow,
  "id" | "platform" | "angle" | "hook" | "script" | "caption" | "hashtags" | "cta" | "scheduled_for" | "status"
>;
export type Referral = Pick<
  OrganicReferralRow,
  "id" | "code" | "label" | "offer_url" | "clicks" | "conversions" | "reward_cents"
>;

type Envelope<T> = { ok: boolean; data?: T; error?: string };

export async function callOrganic<T = unknown>(
  action: string,
  payload: Record<string, unknown> = {},
): Promise<T> {
  const { data, error } = await supabase.functions.invoke("organic-engine", {
    body: { action, payload },
  });
  if (error) throw new Error(error.message || "Falha de rede");
  const envelope = data as Envelope<T> | null;
  if (!envelope?.ok) throw new Error(envelope?.error ?? "Falha na operação");
  return envelope.data as T;
}

export async function saveOffer(input: {
  product: string;
  audience: string;
  pain: string;
  outcome: string;
  price?: string | undefined;
  link: string;
  proof?: string | undefined;
  niche?: string | undefined;
}) {
  return callOrganic<Offer>("save_offer", input);
}

export async function buildAll(offerId: string, start?: string) {
  return callOrganic<{ pages: number; items: number; scheduled: number }>("build_all", {
    offer_id: offerId,
    start,
  });
}

export async function getSitemap(offerId: string, host: string) {
  return callOrganic<{ xml: string }>("sitemap", { offer_id: offerId, host });
}

export async function pingIndexNow(host: string, key: string, urls: string[]) {
  return callOrganic<{ ok: boolean; status: number }>("ping_indexnow", { host, key, urls });
}

export async function createReferral(offerId: string, label: string, rewardCents = 0) {
  return callOrganic<{ code: string; link: string }>("create_referral", {
    offer_id: offerId,
    label,
    reward_cents: rewardCents,
  });
}

export async function listOffers(): Promise<Offer[]> {
  const { data, error } = await organicDb
    .from("organic_offers")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Offer[];
}

export async function listPages(offerId: string): Promise<Page[]> {
  const { data, error } = await organicDb
    .from("organic_pages")
    .select("id,page_type,slug,title,meta_description,h1,body_md,faq,keywords,status")
    .eq("offer_id", offerId)
    .order("page_type");
  if (error) throw error;
  return (data ?? []) as Page[];
}

export async function listContent(offerId: string): Promise<ContentItem[]> {
  const { data, error } = await organicDb
    .from("organic_content")
    .select("id,platform,angle,hook,script,caption,hashtags,cta,scheduled_for,status")
    .eq("offer_id", offerId)
    .order("scheduled_for", { ascending: true, nullsFirst: true });
  if (error) throw error;
  return (data ?? []) as ContentItem[];
}

export async function referralStats(): Promise<{
  referrals: Referral[];
  total_clicks: number;
  total_conversions: number;
}> {
  return callOrganic("referral_stats");
}
