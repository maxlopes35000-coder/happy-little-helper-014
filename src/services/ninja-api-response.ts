export const ninjaApiVersion = "v1" as const;

export type NinjaApiErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "NOT_IMPLEMENTED"
  | "INTERNAL_ERROR";

export type NinjaApiError = {
  code: NinjaApiErrorCode;
  message: string;
  requestId: string;
  details?: Record<string, unknown>;
};

export type NinjaApiMeta = {
  requestId: string;
  version: typeof ninjaApiVersion;
  observedAt: string;
};

export type NinjaApiSuccess<T> = {
  data: T;
  requestId: string;
  meta: NinjaApiMeta;
};

export type NinjaApiEnvelope<T> = NinjaApiSuccess<T> | { error: NinjaApiError; requestId: string; meta: NinjaApiMeta };

function metaFor(requestId: string, observedAt = new Date().toISOString()): NinjaApiMeta {
  return { requestId, version: ninjaApiVersion, observedAt };
}

export function ok<T>(data: T, requestId: string, observedAt = new Date().toISOString()): NinjaApiSuccess<T> {
  return { data, requestId, meta: metaFor(requestId, observedAt) };
}

export function fail(
  code: NinjaApiErrorCode,
  message: string,
  requestId: string,
  details?: Record<string, unknown>,
  observedAt = new Date().toISOString(),
): { error: NinjaApiError; requestId: string; meta: NinjaApiMeta } {
  return {
    error: { code, message, requestId, ...(details ? { details } : {}) },
    requestId,
    meta: metaFor(requestId, observedAt),
  };
}

export function statusForError(code: NinjaApiErrorCode): number {
  const statuses: Record<NinjaApiErrorCode, number> = {
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    CONFLICT: 409,
    RATE_LIMITED: 429,
    NOT_IMPLEMENTED: 501,
    INTERNAL_ERROR: 500,
  };
  return statuses[code];
}
