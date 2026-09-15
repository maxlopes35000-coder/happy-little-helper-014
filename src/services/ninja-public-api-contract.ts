import { z } from "zod";

export const apiVersion = "v1" as const;

export const eventInputSchema = z.object({
  projectId: z.string().min(1),
  eventId: z.string().min(1),
  eventName: z.enum([
    "page_view", "landing_view", "button_click", "lead", "checkout_start",
    "purchase", "refund", "subscription", "download", "login",
    "lesson_started", "lesson_completed", "custom_event",
  ]),
  occurredAt: z.string().datetime(),
  visitorId: z.string().min(1).optional(),
  sessionId: z.string().min(1).optional(),
  clickId: z.string().min(1).optional(),
  conversionId: z.string().min(1).optional(),
  valueCents: z.number().int().nonnegative().optional(),
  currency: z.string().length(3).optional(),
  utm: z.record(z.string()).optional(),
  metadata: z.record(z.unknown()).optional(),
});

export type EventInput = z.infer<typeof eventInputSchema>;

export type ApiScope =
  | "events:write"
  | "metrics:read"
  | "orders:read"
  | "campaigns:read"
  | "attribution:read";

export type ApiErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

export type ApiEnvelope<T> = {
  data?: T;
  error?: { code: ApiErrorCode; message: string; requestId: string };
  meta: { requestId: string; version: typeof apiVersion; observedAt: string };
};

export function ok<T>(data: T, requestId: string, observedAt = new Date().toISOString()): ApiEnvelope<T> {
  return { data, meta: { requestId, version: apiVersion, observedAt } };
}

export function fail(code: ApiErrorCode, message: string, requestId: string, observedAt = new Date().toISOString()): ApiEnvelope<never> {
  return { error: { code, message, requestId }, meta: { requestId, version: apiVersion, observedAt } };
}
