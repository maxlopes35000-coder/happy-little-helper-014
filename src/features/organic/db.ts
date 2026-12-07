import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

/**
 * Tipos locais das tabelas do motor orgânico.
 * Depois de aplicar `20261207120000_organic_engine.sql`, regenere os tipos oficiais com:
 *   supabase gen types typescript --project-id piyqajwbrhewxisgkzgg > src/integrations/supabase/types.ts
 */
export type OrganicOfferRow = {
  id: string;
  user_id: string;
  product: string;
  audience: string;
  pain: string;
  outcome: string;
  price: string | null;
  link: string;
  proof: string | null;
  niche: string | null;
  created_at: string;
};

export type OrganicPageRow = {
  id: string;
  user_id: string;
  offer_id: string;
  page_type: string;
  slug: string;
  title: string;
  meta_description: string;
  h1: string;
  body_md: string;
  faq: Array<{ q: string; a: string }>;
  keywords: string[];
  schema: Record<string, unknown>;
  status: string;
  created_at: string;
};

export type OrganicContentRow = {
  id: string;
  user_id: string;
  offer_id: string;
  platform: string;
  angle: string;
  hook: string;
  script: string;
  caption: string;
  hashtags: string[];
  cta: string;
  scheduled_for: string | null;
  status: string;
  created_at: string;
};

export type OrganicReferralRow = {
  id: string;
  user_id: string;
  offer_id: string;
  code: string;
  label: string | null;
  offer_url: string;
  clicks: number;
  conversions: number;
  reward_cents: number;
  created_at: string;
};

type Table<Row> = {
  Row: Row;
  Insert: Partial<Row>;
  Update: Partial<Row>;
  Relationships: [];
};

type OrganicSchema = {
  public: {
    Tables: {
      organic_offers: Table<OrganicOfferRow>;
      organic_pages: Table<OrganicPageRow>;
      organic_content: Table<OrganicContentRow>;
      organic_referrals: Table<OrganicReferralRow>;
    };
  };
};

export const organicDb = supabase as unknown as SupabaseClient<OrganicSchema>;
