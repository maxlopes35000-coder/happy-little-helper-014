import { supabase } from "@/integrations/supabase/client";
import { buildActivity, type ActivityInput } from "@/services/activity-feed";

export const ACTIVITY_LIMIT = 60;
const LIMIT = ACTIVITY_LIMIT;
type SourceKey = keyof ActivityInput;

/** Lê as fontes reais da linha do tempo (usado por /atividade e pela Visão Geral). */
export async function loadActivity(projectId: string, since: string) {
  const q = {
    orders: supabase.from("orders").select("id, status, amount_cents, currency, data_kind, created_at, paid_at").eq("project_id", projectId).or(`created_at.gte.${since},paid_at.gte.${since}`).order("created_at", { ascending: false }).limit(LIMIT),
    customers: supabase.from("customers").select("id, name, first_source, created_at").eq("project_id", projectId).gte("created_at", since).order("created_at", { ascending: false }).limit(LIMIT),
    campaigns: supabase.from("campaigns").select("id, name, channel, status, data_kind, created_at").eq("project_id", projectId).gte("created_at", since).order("created_at", { ascending: false }).limit(LIMIT),
    alerts: supabase.from("alerts").select("id, title, severity, resolved, created_at").eq("project_id", projectId).gte("created_at", since).order("created_at", { ascending: false }).limit(LIMIT),
    aiAudit: supabase.from("ninja_ai_audit").select("id, suggested_action, response_summary, applied, created_at").eq("project_id", projectId).eq("applied", true).gte("created_at", since).order("created_at", { ascending: false }).limit(LIMIT),
    creatorProjects: supabase.from("creator_projects").select("id, name, kind, created_at").eq("project_id", projectId).gte("created_at", since).order("created_at", { ascending: false }).limit(LIMIT),
    organic: supabase.from("fila_publicacao_organica").select("id, status_atual, via_utilizada, log_erro, ultima_atualizacao, created_at").eq("project_id", projectId).gte("created_at", since).order("created_at", { ascending: false }).limit(LIMIT),
    affiliate: supabase.from("affiliate_conversions").select("id, commission_cents, currency, status, paid_at, created_at").eq("project_id", projectId).gte("created_at", since).order("created_at", { ascending: false }).limit(LIMIT),
    integrations: supabase.from("integration_audit_logs").select("id, provider_id, action, outcome, created_at").eq("project_id", projectId).gte("created_at", since).order("created_at", { ascending: false }).limit(LIMIT),
    seoPages: supabase.from("seo_pages").select("id, title, slug, created_at").eq("project_id", projectId).gte("created_at", since).order("created_at", { ascending: false }).limit(LIMIT),
  };
  const keys = Object.keys(q) as SourceKey[];
  const results = await Promise.all(keys.map((k) => q[k]));
  const input: ActivityInput = {};
  const status: Array<{ key: SourceKey; ok: boolean; rows: number; capped: boolean }> = [];
  keys.forEach((k, i) => {
    const r = results[i]!;
    if (r.error) { status.push({ key: k, ok: false, rows: 0, capped: false }); return; }
    const rows = (r.data ?? []) as never;
    (input as Record<string, unknown>)[k] = rows;
    const n = (r.data ?? []).length;
    status.push({ key: k, ok: true, rows: n, capped: n >= LIMIT });
  });
  return { events: buildActivity(input, since), status };
}

