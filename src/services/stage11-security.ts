import type { ApiScope } from "./ninja-public-api-contract";

export const SECURITY_LIMITS = {
  maxBodyBytes: 1_048_576,
  maxHeaderValueBytes: 8_192,
  maxUrlLength: 4_096,
  maxApiKeyLength: 256,
} as const;

const SENSITIVE_KEY = /(password|secret|token|api[_-]?key|authorization|cookie|session|private[_-]?key|card|cvv|cvc|checkout[_-]?idempotency[_-]?key)/i;

export function isAllowedMutationOrigin(request: Request, allowedOrigins: readonly string[]): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const normalized = new URL(origin).origin;
    return allowedOrigins.includes(normalized);
  } catch {
    return false;
  }
}

export function isRequestWithinSecurityLimits(request: Request): boolean {
  if (request.url.length > SECURITY_LIMITS.maxUrlLength) return false;
  const contentLength = request.headers.get("content-length");
  if (!contentLength) return true;
  const bytes = Number(contentLength);
  return Number.isSafeInteger(bytes) && bytes >= 0 && bytes <= SECURITY_LIMITS.maxBodyBytes;
}

export function isSupportedApiScope(value: string): value is ApiScope {
  return ["events:write", "metrics:read", "orders:read", "campaigns:read", "attribution:read"].includes(value);
}

export function redactSensitive<T>(value: T): T {
  return redactValue(value, new WeakSet<object>()) as T;
}

function redactValue(value: unknown, seen: WeakSet<object>): unknown {
  if (value === null || typeof value !== "object") return value;
  if (seen.has(value)) return "[Circular]";
  seen.add(value);
  if (Array.isArray(value)) return value.map((item) => redactValue(item, seen));

  const output: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    output[key] = SENSITIVE_KEY.test(key) ? "[REDACTED]" : redactValue(child, seen);
  }
  return output;
}

export function sanitizePublicRecord<T extends Record<string, unknown>>(record: T, blockedKeys: readonly string[] = []): Partial<T> {
  const blocked = new Set(blockedKeys);
  return Object.fromEntries(
    Object.entries(record).filter(([key]) => !blocked.has(key) && !SENSITIVE_KEY.test(key)),
  ) as Partial<T>;
}

export function safeRequestId(value: string | null | undefined): string {
  const candidate = value?.trim() ?? "";
  if (!candidate || candidate.length > 128 || !/^[A-Za-z0-9._:-]+$/.test(candidate)) {
    return crypto.randomUUID();
  }
  return candidate;
}
