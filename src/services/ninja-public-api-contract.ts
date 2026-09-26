import { z } from "zod";

export const apiVersion = "v1" as const;

const supportedCurrencies = ["BRL", "USD", "EUR", "GBP", "CAD", "MXN"] as const;
const boundedString = z.string().max(512);

export const eventInputSchema = z.object({
  projectId: z.string().min(1).max(128),
  eventId: z.string().min(1).max(256),
  eventName: z.enum([
    "page_view", "landing_view", "button_click", "lead", "checkout_start",
    "purchase", "refund", "subscription", "download", "login",
    "lesson_started", "lesson_completed", "custom_event",
  ]),
  occurredAt: z.string().datetime({ offset: true }),
  visitorId: z.string().min(1).max(256),
  sessionId: z.string().min(1).max(256),
  clickId: z.string().min(1).max(256).optional(),
  conversionId: z.string().min(1).max(256).optional(),
  valueCents: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).optional(),
  currency: z.enum(supportedCurrencies).optional(),
  utm: z.record(boundedString).optional(),
  metadata: z.record(z.unknown()).optional(),
}).strict();

export type EventInput = z.infer<typeof eventInputSchema>;

export type ApiScope =
  | "events:write"
  | "metrics:read"
  | "orders:read"
  | "campaigns:read"
  | "attribution:read"
  | "products:read";

export type ApiErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "NOT_IMPLEMENTED"
  | "INTERNAL_ERROR";

export type ApiEnvelope<T> = {
  data?: T;
  error?: { code: ApiErrorCode; message: string; requestId: string };
  requestId: string;
  meta: { requestId: string; version: typeof apiVersion; observedAt: string };
};

export function ok<T>(data: T, requestId: string, observedAt = new Date().toISOString()): ApiEnvelope<T> {
  return { data, requestId, meta: { requestId, version: apiVersion, observedAt } };
}

export function fail(code: ApiErrorCode, message: string, requestId: string, observedAt = new Date().toISOString()): ApiEnvelope<never> {
  return { error: { code, message, requestId }, requestId, meta: { requestId, version: apiVersion, observedAt } };
}
