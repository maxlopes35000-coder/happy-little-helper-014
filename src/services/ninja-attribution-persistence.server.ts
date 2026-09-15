import { allocateRevenue, type AttributionModel, type TrackingTouchpoint } from "./ninja-attribution-engine";

type AttributionPersistInput = {
  projectId: string;
  orderId: string;
  revenueCents: number;
  currency: string;
  touchpoints: TrackingTouchpoint[];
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

function requireNonEmpty(value: string, field: string): string {
  const normalized = value.trim();
  if (!normalized) throw new Error(`${field} is required`);
  return normalized;
}

function supabaseEnv(): { url: string; key: string } {
  const url = process.env["SUPABASE_URL"]?.replace(/\/$/, "");
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!url || !key) throw new Error("Supabase server credentials are not configured");
  return { url, key };
}

async function db<T>(path: string, init?: RequestInit): Promise<T> {
  const { url, key } = supabaseEnv();
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) throw new Error(`Supabase attribution error ${response.status}: ${await response.text()}`);
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/**
 * Persists auditable attribution results after the deterministic engine has
 * allocated the complete order revenue. Existing rows for the same order/model
 * are replaced atomically at the database statement level via upsert semantics.
 */
export async function persistOrderAttribution(input: AttributionPersistInput): Promise<AttributionPersistRow[]> {
  const projectId = requireNonEmpty(input.projectId, "projectId");
  const orderId = requireNonEmpty(input.orderId, "orderId");
  const currency = requireNonEmpty(input.currency, "currency").toUpperCase();
  if (!Number.isInteger(input.revenueCents) || input.revenueCents < 0) {
    throw new Error("revenueCents must be a non-negative integer");
  }
  if (!input.touchpoints.length) throw new Error("at least one attribution touchpoint is required");

  const models = input.models?.length ? [...new Set(input.models)] : ALL_MODELS;
  const rows: AttributionPersistRow[] = [];
  const allocationOptions =
    input.timeDecayHalfLifeHours === undefined
      ? undefined
      : { halfLifeHours: input.timeDecayHalfLifeHours };

  for (const model of models) {
    const allocation = allocateRevenue(input.touchpoints, model, input.revenueCents, allocationOptions);
    for (const item of allocation) {
      if (item.revenueCents === 0 && item.creditBps === 0) continue;
      rows.push({
        project_id: projectId,
        order_id: orderId,
        model,
        touchpoint_id: item.id,
        credit_bps: item.creditBps,
        revenue_cents: item.revenueCents,
        currency,
      });
    }
  }

  if (!rows.length) return [];

  await db("attribution_results", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify(rows),
  });

  return rows;
}

/** Converts canonical persisted tracking rows into attribution touchpoints. */
export function trackingRowsToTouchpoints(rows: Array<{
  id: string;
  event_name: string;
  created_at: string;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  utm_term?: string | null;
  utm_content?: string | null;
  properties?: Record<string, unknown> | null;
}>): TrackingTouchpoint[] {
  return rows
    .filter((row) => row.event_name !== "purchase" && row.event_name !== "refund")
    .map((row) => ({
      id: row.id,
      occurredAt: row.created_at,
      source: row.utm_source ?? null,
      medium: row.utm_medium ?? null,
      campaign: row.utm_campaign ?? null,
      term: row.utm_term ?? null,
      content: row.utm_content ?? null,
      clickId: typeof row.properties?.click_id === "string" ? row.properties.click_id : null,
    }));
}
