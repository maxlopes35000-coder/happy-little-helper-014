const DEFAULT_MAX_BODY_BYTES = 256 * 1024;

export type RequestSecurityConfig = {
  maxBodyBytes?: number;
  allowedOrigins?: string[];
};

export function requestBodyWithinLimit(body: string, maxBodyBytes = DEFAULT_MAX_BODY_BYTES): boolean {
  if (!Number.isInteger(maxBodyBytes) || maxBodyBytes <= 0) return false;
  return new TextEncoder().encode(body).byteLength <= maxBodyBytes;
}

export function originAllowed(origin: string | null, allowedOrigins: string[] = []): boolean {
  if (!origin) return true;
  if (!allowedOrigins.length) return false;
  return allowedOrigins.some((allowed) => allowed.trim() === origin.trim());
}

export function securityConfigFromEnv(env: Record<string, string | undefined> = process.env): RequestSecurityConfig {
  const configured = Number(env.NINJA_MAX_BODY_BYTES ?? DEFAULT_MAX_BODY_BYTES);
  const maxBodyBytes = Number.isInteger(configured) && configured > 0 ? configured : DEFAULT_MAX_BODY_BYTES;
  const allowedOrigins = (env.NINJA_ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  return { maxBodyBytes, allowedOrigins };
}
