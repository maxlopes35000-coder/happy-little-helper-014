/**
 * Connected accounts + sync log rules (pure, no I/O).
 * - Access validity is read only from stored expiry dates; with no date we say "sem data", never "válido".
 * - Sync log rows are shown as they were recorded; a failed read of a source is "não verificado".
 */

export type ConnectionRow = {
  id: string;
  provider_id: string;
  account_name: string | null;
  provider_account_id: string | null;
  status: string;
  scopes: string[] | null;
  access_token_expires_at: string | null;
  refresh_token_expires_at: string | null;
  last_verified_at: string | null;
  last_sync_at: string | null;
  sync_status: string | null;
  last_error: string | null;
  created_at: string;
};

export type AccessState = "expirado" | "vence_logo" | "valido" | "sem_data" | "renovavel";
export const ACCESS_LABEL: Record<AccessState, string> = {
  expirado: "Acesso expirado",
  vence_logo: "Vence em breve",
  valido: "Acesso válido",
  sem_data: "Sem data de validade",
  renovavel: "Renova sozinho",
};

export const SOON_DAYS = 7;
const DAY = 86400000;

/** Access token expired but a still-valid refresh token exists → the app renews it by itself. */
export function accessState(c: Pick<ConnectionRow, "access_token_expires_at" | "refresh_token_expires_at" | "status">, now = Date.now()): AccessState {
  if (c.status === "revoked" || c.status === "expired") return "expirado";
  const access = c.access_token_expires_at ? Date.parse(c.access_token_expires_at) : NaN;
  const refresh = c.refresh_token_expires_at ? Date.parse(c.refresh_token_expires_at) : NaN;
  const effective = Number.isFinite(refresh) ? refresh : access;
  if (!Number.isFinite(effective)) return "sem_data";
  if (effective <= now) return "expirado";
  if (effective - now <= SOON_DAYS * DAY) return "vence_logo";
  if (Number.isFinite(access) && access <= now && Number.isFinite(refresh)) return "renovavel";
  return "valido";
}

export function daysLeft(iso: string | null, now = Date.now()): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? Math.ceil((t - now) / DAY) : null;
}

export const PROVIDER_LABEL: Record<string, string> = {
  google: "Google", google_ads: "Google Ads", google_search_console: "Google Search Console", google_merchant: "Google Merchant Center",
  youtube: "YouTube", meta: "Meta", meta_ads: "Meta Ads", facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok",
  stripe: "Stripe", mercado_pago: "Mercado Pago", mercado_livre: "Mercado Livre",
};
export const providerLabel = (id: string) => PROVIDER_LABEL[id] ?? id.replace(/_/g, " ");

export type SyncOutcome = "sucesso" | "parcial" | "erro" | "outro";
export const OUTCOME_LABEL: Record<SyncOutcome, string> = { sucesso: "Deu certo", parcial: "Parcial", erro: "Deu erro", outro: "Outro" };

export function normalizeOutcome(raw: string | null | undefined): SyncOutcome {
  const s = (raw ?? "").toLowerCase();
  if (["sucesso", "success", "ok", "succeeded", "completed"].includes(s)) return "sucesso";
  if (["parcial", "partial"].includes(s)) return "parcial";
  if (["erro", "error", "failed", "failure", "falha"].includes(s)) return "erro";
  return "outro";
}

export type SyncLogEntry = {
  id: string;
  origin: "radar" | "conta";
  source: string;
  action: string;
  outcome: SyncOutcome;
  at: string;
  finishedAt: string | null;
  rows: number | null;
  detail: string | null;
  trigger: string | null;
};

export type RadarCollectionRow = { id: string; status: string; started_at: string; finished_at: string | null; rows_written: number | null; error: string | null; trigger: string | null; radar_sources: { name: string } | null };
export type IntegrationAuditRow = { id: string; provider_id: string; action: string; outcome: string; created_at: string; safe_metadata: Record<string, unknown> | null };

export const TRIGGER_LABEL: Record<string, string> = { manual: "Você pediu", agendada: "Automática", scheduled: "Automática", cron: "Automática" };

export function mergeSyncLog(radar: RadarCollectionRow[], audit: IntegrationAuditRow[]): SyncLogEntry[] {
  const a: SyncLogEntry[] = radar.map((r) => ({
    id: `r-${r.id}`, origin: "radar", source: r.radar_sources?.name ?? "Fonte do Radar", action: "Coleta de dados públicos",
    outcome: normalizeOutcome(r.status), at: r.started_at, finishedAt: r.finished_at, rows: r.rows_written, detail: r.error, trigger: r.trigger,
  }));
  const b: SyncLogEntry[] = audit.map((r) => ({
    id: `a-${r.id}`, origin: "conta", source: providerLabel(r.provider_id), action: r.action.replace(/_/g, " "),
    outcome: normalizeOutcome(r.outcome), at: r.created_at, finishedAt: null, rows: null,
    detail: typeof r.safe_metadata?.message === "string" ? (r.safe_metadata.message as string) : null, trigger: null,
  }));
  return [...a, ...b].sort((x, y) => y.at.localeCompare(x.at));
}

export function summarizeSync(entries: SyncLogEntry[], sinceMs: number): Record<SyncOutcome, number> & { total: number } {
  const out = { sucesso: 0, parcial: 0, erro: 0, outro: 0, total: 0 };
  for (const e of entries) {
    if (Date.parse(e.at) < sinceMs) continue;
    out[e.outcome]++;
    out.total++;
  }
  return out;
}

export function durationLabel(start: string, end: string | null): string | null {
  if (!end) return null;
  const ms = Date.parse(end) - Date.parse(start);
  if (!Number.isFinite(ms) || ms < 0) return null;
  if (ms < 1000) return "menos de 1 s";
  if (ms < 60000) return `${Math.round(ms / 1000)} s`;
  return `${Math.round(ms / 60000)} min`;
}
