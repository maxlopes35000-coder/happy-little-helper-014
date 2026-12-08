import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

/**
 * Tipos locais das tabelas da Central de Disparo.
 * O arquivo de tipos gerado (src/integrations/supabase/types.ts) ainda não inclui
 * as tabelas de `20261207090000_campaign_dispatch.sql`. Depois de aplicar a migration
 * no projeto, regenere os tipos oficiais:
 *   supabase gen types typescript --project-id piyqajwbrhewxisgkzgg > src/integrations/supabase/types.ts
 * Até lá, o cliente escopado abaixo mantém as leituras tipadas e sob RLS.
 */
export type DispatchCampaignRow = {
  id: string;
  user_id: string;
  name: string;
  product_name: string | null;
  offer_url: string;
  message_body: string;
  image_url: string | null;
  status: string;
  daily_cap: number;
  created_at: string;
  updated_at: string;
};

export type DispatchTargetRow = {
  id: string;
  user_id: string;
  campaign_id: string;
  channel: string;
  address: string;
  display_name: string | null;
  consent: boolean;
  vars: Record<string, unknown>;
  created_at: string;
};

export type DispatchAccountRow = {
  id: string;
  user_id: string;
  channel: string;
  label: string;
  config: Record<string, unknown>;
  status: string;
  last_error: string | null;
  last_checked_at: string | null;
  created_at: string;
  updated_at: string;
};

type Table<Row> = {
  Row: Row;
  Insert: Partial<Row>;
  Update: Partial<Row>;
  Relationships: [];
};

type DispatchSchema = {
  public: {
    Tables: {
      dispatch_campaigns: Table<DispatchCampaignRow>;
      dispatch_targets: Table<DispatchTargetRow>;
      dispatch_accounts: Table<DispatchAccountRow>;
    };
  };
};

export const dispatchDb = supabase as unknown as SupabaseClient<DispatchSchema>;
