type JsonRecord = Record<string, unknown>;
type Model = "first_click" | "last_click" | "linear" | "position_based" | "time_decay";
type EventRow = {
  id: string;
  event_id: string | null;
  event_name: string;
  created_at: string;
  visitor_id: string | null;
  session_id: string | null;
  source: string | null;
  click_id: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_term: string | null;
  utm_content: string | null;
  properties: JsonRecord | null;
};
type OrderContext = {
  id: string;
  project_id: string;
  amount_cents: number;
  currency: string;
  visitor_id: string | null;
  session_id: string | null;
};

type Touchpoint = EventRow & { touchpointId: string };
const MODELS: Model[] = ["first_click", "last_click", "linear", "position_based", "time_decay"];
const ATTRIBUTABLE = "page_view,landing_view,button_click,lead,checkout_start,subscription";

function normalizeEvent(name: string): string {
  const value = name.trim().toLowerCase().replace(/[\s-]+/g, "_");
  const aliases: Record<string, string> = { view: "page_view", pageview: "page_view", checkout_started: "checkout_start" };
  return aliases[value] ?? value;
}

function clickId(event: EventRow): string | null {
  if (event.click_id?.trim()) return event.click_id.trim();
  const value = event.properties?.click_id ?? event.properties?.clickId;
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function credits(items: Touchpoint[], model: Model): Array<{ touchpoint: Touchpoint; credit: number }> {
  const sorted = [...items].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  if (!sorted.length) return [];
  if (model === "first_click") return sorted.map((touchpoint, i) => ({ touchpoint, credit: i === 0 ? 1 : 0 }));
  if (model === "last_click") return sorted.map((touchpoint, i) => ({ touchpoint, credit: i === sorted.length - 1 ? 1 : 0 }));
  if (model === "linear") return sorted.map((touchpoint) => ({ touchpoint, credit: 1 / sorted.length }));
  if (model === "position_based") {
    if (sorted.length === 1) return [{ touchpoint: sorted[0], credit: 1 }];
    const middle = sorted.length - 2;
    return sorted.map((touchpoint, i) => ({ touchpoint, credit: i === 0 || i === sorted.length - 1 ? 0.4 : 0.2 / middle }));
  }
  const last = Date.parse(sorted[sorted.length - 1].created_at);
  const weighted = sorted.map((touchpoint) => ({ touchpoint, weight: Math.pow(0.5, Math.max(0, last - Date.parse(touchpoint.created_at)) / (168 * 60 * 60 * 1000)) }));
  const total = weighted.reduce((sum, row) => sum + row.weight, 0);
  return weighted.map(({ touchpoint, weight }) => ({ touchpoint, credit: weight / total }));
}

async function db(baseUrl: string, serviceKey: string, path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set("apikey", serviceKey);
  headers.set("authorization", `Bearer ${serviceKey}`);
  headers.set("content-type", "application/json");
  const response = await fetch(`${baseUrl}/rest/v1/${path}`, { ...init, headers });
  const text = await response.text();
  if (!response.ok) throw new Error(`supabase_${response.status}:${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

export async function reconcileAttribution(baseUrl: string, serviceKey: string, order: OrderContext): Promise<{ models: number; touchpoints: number; rows: number }> {
  if (!order.visitor_id) return { models: 0, touchpoints: 0, rows: 0 };
  const sessionFilter = order.session_id ? `&session_id=eq.${encodeURIComponent(order.session_id)}` : "";
  const events = await db(baseUrl, serviceKey, `tracking_events?project_id=eq.${encodeURIComponent(order.project_id)}&visitor_id=eq.${encodeURIComponent(order.visitor_id)}${sessionFilter}&event_name=in.(${ATTRIBUTABLE})&select=id,event_id,event_name,created_at,visitor_id,session_id,source,click_id,utm_source,utm_medium,utm_campaign,utm_term,utm_content,properties&order=created_at.asc&limit=500`);
  const sourceEvents = (Array.isArray(events) ? events : []) as EventRow[];
  const seen = new Set<string>();
  const candidates = sourceEvents.filter((event) => {
    const key = event.event_id?.trim() || event.id;
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return normalizeEvent(event.event_name) !== "purchase" && normalizeEvent(event.event_name) !== "refund";
  });
  if (!candidates.length) return { models: 0, touchpoints: 0, rows: 0 };

  const touchpointPayload = candidates.map((event) => ({
    project_id: order.project_id,
    order_id: order.id,
    visitor_id: order.visitor_id!,
    session_id: event.session_id,
    event_id: event.event_id ?? event.id,
    event_name: normalizeEvent(event.event_name),
    occurred_at: event.created_at,
    source: event.source ?? event.utm_source,
    medium: event.utm_medium,
    campaign: event.utm_campaign,
    term: event.utm_term,
    content: event.utm_content,
    click_id: clickId(event),
    value_cents: null,
    currency: order.currency,
    metadata: event.properties ?? {},
  }));
  await db(baseUrl, serviceKey, "attribution_touchpoints", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
    body: JSON.stringify(touchpointPayload),
  });
  const persisted = await db(baseUrl, serviceKey, `attribution_touchpoints?project_id=eq.${encodeURIComponent(order.project_id)}&order_id=eq.${encodeURIComponent(order.id)}&select=id,event_id,event_name,occurred_at,visitor_id,session_id,source,medium,campaign,term,content,click_id&order=occurred_at.asc`);
  const touchpoints = (Array.isArray(persisted) ? persisted : []).map((row) => ({
    ...row,
    touchpointId: String((row as JsonRecord).id),
    id: String((row as JsonRecord).id),
    event_id: (row as JsonRecord).event_id ? String((row as JsonRecord).event_id) : null,
    event_name: String((row as JsonRecord).event_name),
    created_at: String((row as JsonRecord).occurred_at),
    visitor_id: String((row as JsonRecord).visitor_id),
    session_id: (row as JsonRecord).session_id ? String((row as JsonRecord).session_id) : null,
    source: (row as JsonRecord).source ? String((row as JsonRecord).source) : null,
    click_id: (row as JsonRecord).click_id ? String((row as JsonRecord).click_id) : null,
    utm_source: null, utm_medium: null, utm_campaign: null, utm_term: null, utm_content: null, properties: null,
  })) as Touchpoint[];
  if (!touchpoints.length) return { models: 0, touchpoints: 0, rows: 0 };

  const resultRows: Array<{ project_id: string; order_id: string; model: Model; touchpoint_id: string; credit_bps: number; revenue_cents: number; currency: string }> = [];
  for (const model of MODELS) {
    const modelCredits = credits(touchpoints, model);
    const allocations = modelCredits.map((entry) => ({ ...entry, revenueCents: Math.floor(order.amount_cents * entry.credit), creditBps: Math.floor(entry.credit * 10_000) }));
    const assignedCents = allocations.reduce((sum, row) => sum + row.revenueCents, 0);
    const assignedBps = allocations.reduce((sum, row) => sum + row.creditBps, 0);
    const last = allocations[allocations.length - 1];
    if (last) {
      last.revenueCents += order.amount_cents - assignedCents;
      last.creditBps += 10_000 - assignedBps;
    }
    for (const row of allocations) {
      if (row.creditBps === 0 && row.revenueCents === 0) continue;
      resultRows.push({ project_id: order.project_id, order_id: order.id, model, touchpoint_id: row.touchpoint.touchpointId, credit_bps: row.creditBps, revenue_cents: row.revenueCents, currency: order.currency });
    }
  }
  if (resultRows.length) await db(baseUrl, serviceKey, "attribution_results", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(resultRows) });
  return { models: MODELS.length, touchpoints: touchpoints.length, rows: resultRows.length };
}
