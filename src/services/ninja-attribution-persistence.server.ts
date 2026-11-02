import { allocateRevenue, type AttributionModel, type TrackingTouchpoint } from "./ninja-attribution-engine";
import { serviceRestHeaders } from "./supabase-rest-headers";

type AttributionPersistInput = {
  projectId: string;
  orderId: string;
  revenueCents: number;
  currency: string;
  touchpoints: TrackingTouchpoint[];
  visitorId: string;
  sessionId?: string | null;
  models?: AttributionModel[];
  timeDecayHalfLifeHours?: number;
};

type AttributionPersistRow = {
  project_id: string;
  order_id: string;
  model: AttributionModel;
  touchpoint_id: string;
  credit_bps: number;
  revenue_cents: number;
  currency: string;
};

const ALL_MODELS: AttributionModel[] = ["first_click", "last_click", "linear", "position_based", "time_decay"];
function requireNonEmpty(value: string, field: string): string { const normalized = value.trim(); if (!normalized) throw new Error(`${field} is required`); return normalized; }
function supabaseEnv(): { url: string; key: string } { const url = process.env["SUPABASE_URL"]?.replace(/\/$/, ""); const key = process.env["SUPABASE_SERVICE_ROLE_KEY"]; if (!url || !key) throw new Error("Supabase server credentials are not configured"); return { url, key }; }
async function db<T>(path: string, init?: RequestInit): Promise<T> { const { url, key } = supabaseEnv(); const response = await fetch(`${url}/rest/v1/${path}`, { ...init, headers: { ...serviceRestHeaders(key), "content-type": "application/json", ...(init?.headers ?? {}) } }); if (!response.ok) throw new Error(`Supabase attribution error ${response.status}: ${await response.text()}`); const text = await response.text(); return (text ? JSON.parse(text) : undefined) as T; }

/** Persists touchpoints first, then auditable revenue allocation rows using the database UUIDs. */
export async function persistOrderAttribution(input: AttributionPersistInput): Promise<AttributionPersistRow[]> {
  const projectId = requireNonEmpty(input.projectId, "projectId");
  const orderId = requireNonEmpty(input.orderId, "orderId");
  const visitorId = requireNonEmpty(input.visitorId, "visitorId");
  const currency = requireNonEmpty(input.currency, "currency").toUpperCase();
  if (!Number.isInteger(input.revenueCents) || input.revenueCents < 0) throw new Error("revenueCents must be a non-negative integer");
  if (!input.touchpoints.length) throw new Error("at least one attribution touchpoint is required");

  const touchpointPayload = input.touchpoints.map((item) => ({
    project_id: projectId, order_id: orderId, visitor_id: visitorId, session_id: input.sessionId ?? null,
    event_id: item.id, event_name: "attribution_touchpoint", occurred_at: new Date(item.occurredAt).toISOString(),
    source: item.source ?? null, medium: item.medium ?? null, campaign: item.campaign ?? null, term: item.term ?? null,
    content: item.content ?? null, click_id: item.clickId ?? null, value_cents: null, currency, metadata: {},
  }));
  await db("attribution_touchpoints", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" }, body: JSON.stringify(touchpointPayload) });

  const persisted = await db<Array<{ id: string; event_id: string | null }>>(
    `attribution_touchpoints?project_id=eq.${encodeURIComponent(projectId)}&order_id=eq.${encodeURIComponent(orderId)}&event_id=in.(${input.touchpoints.map((item) => encodeURIComponent(item.id)).join(",")})&select=id,event_id`,
  );
  const idByEvent = new Map((persisted ?? []).filter((row) => row.event_id).map((row) => [String(row.event_id), row.id]));
  const missing = input.touchpoints.find((item) => !idByEvent.has(item.id));
  if (missing) throw new Error(`attribution touchpoint was not persisted: ${missing.id}`);

  const models = input.models?.length ? [...new Set(input.models)] : ALL_MODELS;
  const rows: AttributionPersistRow[] = [];
  const allocationOptions = input.timeDecayHalfLifeHours === undefined ? undefined : { halfLifeHours: input.timeDecayHalfLifeHours };
  for (const model of models) {
    const allocation = allocateRevenue(input.touchpoints, model, input.revenueCents, allocationOptions);
    for (const item of allocation) {
      const touchpointId = idByEvent.get(item.id);
      if (!touchpointId) throw new Error(`attribution result touchpoint mapping missing: ${item.id}`);
      if (item.revenueCents === 0 && item.creditBps === 0) continue;
      rows.push({ project_id: projectId, order_id: orderId, model, touchpoint_id: touchpointId, credit_bps: item.creditBps, revenue_cents: item.revenueCents, currency });
    }
  }
  if (!rows.length) return [];
  await db("attribution_results", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(rows) });
  return rows;
}

export function trackingRowsToTouchpoints(rows: Array<{ id: string; event_name: string; created_at: string; utm_source?: string | null; utm_medium?: string | null; utm_campaign?: string | null; utm_term?: string | null; utm_content?: string | null; properties?: Record<string, unknown> | null }>): TrackingTouchpoint[] {
  return rows.filter((row) => row.event_name !== "purchase" && row.event_name !== "refund").map((row) => ({
    id: row.id, occurredAt: row.created_at, source: row.utm_source ?? null, medium: row.utm_medium ?? null,
    campaign: row.utm_campaign ?? null, term: row.utm_term ?? null, content: row.utm_content ?? null,
    clickId: typeof row.properties?.click_id === "string" ? row.properties.click_id : null,
  }));
}
