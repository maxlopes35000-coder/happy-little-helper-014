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

export type NinjaApiSuccess<T> = {
  data: T;
  requestId: string;
};

export type NinjaApiEnvelope<T> = NinjaApiSuccess<T> | { error: NinjaApiError };

export function ok<T>(data: T, requestId: string): NinjaApiSuccess<T> {
  return { data, requestId };
}

export function fail(
  code: NinjaApiErrorCode,
  message: string,
  requestId: string,
  details?: Record<string, unknown>,
): { error: NinjaApiError } {
  return { error: { code, message, requestId, ...(details ? { details } : {}) } };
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
