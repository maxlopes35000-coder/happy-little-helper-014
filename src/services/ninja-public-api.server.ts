import { createHash } from "node:crypto";
import { eventInputSchema } from "./ninja-public-api-contract";
import { fail, ok, statusForError, type NinjaApiErrorCode } from "./ninja-api-response";
import { authenticateNinjaApiKey } from "./ninja-api-keys.server";
import { validateTrackingEvent, normalizeNinjaCurrency, isNinjaEventName } from "./ninja-tracking-contract";

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const MAX_LIMIT = 250;

type Resource = "events" | "conversions" | "revenue" | "campaigns" | "metrics" | "creatives" | "attribution" | "products" | "orders";
type ApiKeyAuth = Awaited<ReturnType<typeof authenticateNinjaApiKey>>;

function requestId(request: Request): string {
  return request.headers.get("x-request-id")?.trim() || crypto.randomUUID();
}
function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}
function errorResponse(code: NinjaApiErrorCode, message: string, id: string, status = statusForError(code)): Response {
  return jsonResponse(fail(code, message, id), status);
}
function parseResource(splat: string): Resource | null {
  const resource = splat.split("/").filter(Boolean)[0] as Resource | undefined;
  return resource && ["events", "conversions", "revenue", "campaigns", "metrics", "creatives", "attribution", "products", "orders"].includes(resource) ? resource : null;
}
function parseLimit(url: URL): number {
  const value = Number(url.searchParams.get("limit") ?? "100");
  if (!Number.isInteger(value) || value < 1) return 100;
  return Math.min(value, MAX_LIMIT);
}
function projectFrom(url: URL): string | null {
  const projectId = url.searchParams.get("projectId")?.trim();
  return projectId || null;
}
function hashRequestBody(body: string): string {
  return createHash("sha256").update(body, "utf8").digest("hex");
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
    headers: { apikey: key, Authorization: `Bearer ${key}`, "content-type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!response.ok) throw new Error(`Supabase API error ${response.status}: ${await response.text()}`);
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
async function idempotentReplay(projectId: string, key: string, requestHash: string): Promise<Response | null> {
  const rows = await db<Array<{ request_hash: string; response_status: number; response_body: unknown }>>(`ninja_api_idempotency?select=request_hash,response_status,response_body&project_id=eq.${encodeURIComponent(projectId)}&idempotency_key=eq.${encodeURIComponent(key)}&limit=1`);
  const existing = rows[0];
  if (!existing) return null;
  if (existing.request_hash !== requestHash) return errorResponse("CONFLICT", "Idempotency-Key was already used with a different request body", crypto.randomUUID());
  return jsonResponse(existing.response_body, existing.response_status);
}
async function persistIdempotentResponse(projectId: string, key: string, requestHash: string, response: Response): Promise<void> {
  const body = await response.clone().json();
  await db("ninja_api_idempotency", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
    body: JSON.stringify({ project_id: projectId, idempotency_key: key, request_hash: requestHash, response_status: response.status, response_body: body }),
  });
}
async function authorize(request: Request, scope: Parameters<typeof authenticateNinjaApiKey>[1], projectId: string | null, id: string): Promise<ApiKeyAuth | Response> {
  const header = request.headers.get("authorization") ?? "";
  if (!header.startsWith("Bearer ")) return errorResponse("UNAUTHORIZED", "Bearer API key required", id);
  const key = header.slice(7).trim();
  if (!key) return errorResponse("UNAUTHORIZED", "Bearer API key required", id);
  const auth = await authenticateNinjaApiKey(key, scope);
  if (!auth) return errorResponse("UNAUTHORIZED", "Invalid, expired, revoked, or insufficient API key", id);
  if (projectId && projectId !== auth.projectId) return errorResponse("FORBIDDEN", "API key is not authorized for this project", id);
  return auth;
}

export async function handleNinjaPublicApi(request: Request, splat: string): Promise<Response> {
  const id = requestId(request);
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...JSON_HEADERS, allow: "GET,POST,OPTIONS" } });
  const resource = parseResource(splat);
  if (!resource) return errorResponse("NOT_FOUND", "Unknown NINJA V1 resource", id);
  const url = new URL(request.url);
  const projectId = projectFrom(url);

  try {
    if (resource === "events" || resource === "conversions") {
      if (request.method !== "POST") return errorResponse("BAD_REQUEST", "This resource only accepts POST", id, 405);
      const bodyText = await request.text();
      const clientIdempotencyKey = request.headers.get("idempotency-key")?.trim();
      let raw: unknown;
      try { raw = JSON.parse(bodyText) as unknown; } catch { return errorResponse("BAD_REQUEST", "Request body must be valid JSON", id); }
      const parsed = eventInputSchema.safeParse(raw);
      if (!parsed.success) return errorResponse("BAD_REQUEST", "Invalid event payload", id);
      const body = parsed.data;
      const eventName = body.eventName;
      if (!isNinjaEventName(eventName)) return errorResponse("BAD_REQUEST", "eventName is not canonical", id);
      const normalizedCurrency = normalizeNinjaCurrency(body.currency);
      const canonical = {
        projectId: body.projectId,
        eventId: body.eventId,
        event: eventName,
        visitorId: body.visitorId ?? "",
        sessionId: body.sessionId ?? "",
        clickId: body.clickId ?? null,
        conversionId: body.conversionId ?? null,
        occurredAt: body.occurredAt,
        valueCents: body.valueCents ?? null,
        currency: normalizedCurrency,
        utm: body.utm,
        metadata: body.metadata,
      };
      const validation = validateTrackingEvent(canonical);
      if (validation.length) return errorResponse("BAD_REQUEST", validation.join("; "), id);
      if (projectId && projectId !== body.projectId) return errorResponse("FORBIDDEN", "projectId mismatch", id);
      const auth = await authorize(request, "events:write", body.projectId, id);
      if (auth instanceof Response) return auth;
      if (clientIdempotencyKey) {
        const replay = await idempotentReplay(body.projectId, clientIdempotencyKey, hashRequestBody(bodyText));
        if (replay) return replay;
      }
      const insertRows = await db<Array<{ id: string; event_id: string | null; created_at: string }>>("tracking_events", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          project_id: body.projectId,
          event_id: body.eventId,
          event_name: eventName,
          created_at: body.occurredAt,
          visitor_id: body.visitorId,
          session_id: body.sessionId,
          value_cents: body.valueCents ?? null,
          properties: { ...(body.metadata ?? {}), click_id: body.clickId ?? null, conversion_id: body.conversionId ?? null, currency: normalizedCurrency },
          utm_source: body.utm?.source ?? null,
          utm_medium: body.utm?.medium ?? null,
          utm_campaign: body.utm?.campaign ?? null,
          utm_term: body.utm?.term ?? null,
          utm_content: body.utm?.content ?? null,
          data_kind: "OBSERVED",
        }),
      });
      const response = jsonResponse(ok({ accepted: true, eventId: insertRows[0]?.event_id ?? body.eventId, source: "tracking_events", evidence: "OBSERVED DATA" }, id), 201);
      if (clientIdempotencyKey) await persistIdempotentResponse(body.projectId, clientIdempotencyKey, hashRequestBody(bodyText), response);
      return response;
    }

    const scope = resource === "attribution" ? "attribution:read" : resource === "campaigns" ? "campaigns:read" : resource === "orders" ? "orders:read" : "metrics:read";
    const auth = await authorize(request, scope, projectId, id);
    if (auth instanceof Response) return auth;
    const effectiveProject = projectId ?? auth.projectId;
    const limit = parseLimit(url);
    if (resource === "creatives") return errorResponse("NOT_IMPLEMENTED", "Creative Library persistence is not yet exposed through V1", id, 501);
    if (resource === "products") {
      const rows = await db<unknown[]>(`products?select=id,name,type,status,price_cents,cost_cents,currency,description,created_at&project_id=eq.${encodeURIComponent(effectiveProject)}&order=created_at.desc&limit=${limit}`);
      return jsonResponse(ok(rows, id));
    }
    if (resource === "orders") {
      const rows = await db<unknown[]>(`orders?select=id,project_id,product_id,customer_id,campaign_id,amount_cents,fee_cents,currency,status,created_at,utm_source,utm_medium,utm_campaign,utm_term,utm_content&project_id=eq.${encodeURIComponent(effectiveProject)}&order=created_at.desc&limit=${limit}`);
      return jsonResponse(ok(rows, id));
    }
    if (resource === "campaigns") {
      const rows = await db<unknown[]>(`campaigns?select=id,name,channel,status,daily_budget_cents,spend_cents,impressions,clicks,conversions,created_at,data_kind&project_id=eq.${encodeURIComponent(effectiveProject)}&order=created_at.desc&limit=${limit}`);
      return jsonResponse(ok(rows, id));
    }
    if (resource === "attribution") {
      const rows = await db<unknown[]>(`attribution_results?select=id,order_id,model,touchpoint_id,credit_bps,revenue_cents,currency,created_at&project_id=eq.${encodeURIComponent(effectiveProject)}&order=created_at.desc&limit=${limit}`);
      return jsonResponse(ok(rows, id));
    }
    if (resource === "revenue") {
      const rows = await db<Array<{ amount_cents: number; fee_cents: number; status: string; currency: string }>>(`orders?select=amount_cents,fee_cents,status,currency&project_id=eq.${encodeURIComponent(effectiveProject)}&limit=10000`);
      const paid = rows.filter((row) => ["paid", "approved", "succeeded", "completed"].includes(row.status));
      return jsonResponse(ok({ revenueCents: paid.reduce((sum, row) => sum + row.amount_cents, 0), feesCents: paid.reduce((sum, row) => sum + row.fee_cents, 0), paidOrders: paid.length, source: "orders", evidence: "OBSERVED DATA" }, id));
    }
    if (resource === "metrics") {
      const [orders, campaigns] = await Promise.all([
        db<Array<{ amount_cents: number; fee_cents: number; status: string }>>(`orders?select=amount_cents,fee_cents,status&project_id=eq.${encodeURIComponent(effectiveProject)}&limit=10000`),
        db<Array<{ spend_cents: number; impressions: number; clicks: number; conversions: number }>>(`campaigns?select=spend_cents,impressions,clicks,conversions&project_id=eq.${encodeURIComponent(effectiveProject)}&limit=10000`),
      ]);
      const paid = orders.filter((row) => ["paid", "approved", "succeeded", "completed"].includes(row.status));
      const revenueCents = paid.reduce((sum, row) => sum + row.amount_cents, 0);
      const spendCents = campaigns.reduce((sum, row) => sum + row.spend_cents, 0);
      const conversions = campaigns.reduce((sum, row) => sum + row.conversions, 0);
      return jsonResponse(ok({ revenueCents, feesCents: paid.reduce((sum, row) => sum + row.fee_cents, 0), spendCents, impressions: campaigns.reduce((sum, row) => sum + row.impressions, 0), clicks: campaigns.reduce((sum, row) => sum + row.clicks, 0), conversions, roas: spendCents > 0 ? revenueCents / spendCents : null, source: "orders + campaigns", evidence: "OBSERVED DATA" }, id));
    }
    return errorResponse("NOT_FOUND", "NINJA V1 resource not found", id);
  } catch (error) {
    console.error(`[NINJA API ${id}]`, error);
    return errorResponse("INTERNAL_ERROR", "Unexpected API failure", id);
  }
}
