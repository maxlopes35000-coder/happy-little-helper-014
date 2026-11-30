const CRON_SECRET_ENV_KEYS = [
  "LOVABLE_CRON_SECRET",
  "LOVABLE_CRON_SECRET_PREVIOUS",
  "CRON_SECRET",
  "NINJA_INTEGRATION_CRON_SECRET",
] as const;

async function sha256Bytes(value: string): Promise<Uint8Array> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return new Uint8Array(digest);
}

function constantTimeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return diff === 0;
}

/**
 * Authenticates scheduled HTTP jobs across Lovable Cloud (LOVABLE_CRON_SECRET),
 * Vercel Cron (CRON_SECRET), and generic schedulers (NINJA_INTEGRATION_CRON_SECRET).
 * Uses WebCrypto only so it works identically on Cloudflare Workers and Node/Vercel.
 */
export async function authenticateAnyCronRequest(
  request: Request,
  env: Record<string, string | undefined> = process.env,
): Promise<Response | null> {
  const configuredSecrets = CRON_SECRET_ENV_KEYS.map((key) => env[key]?.trim()).filter(
    (v): v is string => Boolean(v && v.length > 0),
  );

  if (configuredSecrets.length === 0) {
    return new Response("Server configuration error", { status: 500 });
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const bearerMatch = /^Bearer ([^\s,]+)$/.exec(authHeader);
  const token = bearerMatch?.[1] ?? request.headers.get("x-ninja-cron-secret")?.trim();

  if (!token) {
    return new Response("Unauthorized", { status: 401 });
  }

  const providedDigest = await sha256Bytes(token);
  let matched = false;
  for (const secret of configuredSecrets) {
    const expectedDigest = await sha256Bytes(secret);
    if (constantTimeEqualBytes(providedDigest, expectedDigest)) {
      matched = true;
    }
  }

  if (!matched) {
    return new Response("Unauthorized", { status: 401 });
  }

  return null;
}