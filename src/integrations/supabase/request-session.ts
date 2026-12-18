// Single session contract for server routes and server functions.
// Why: readiness used the service-role client to validate the user token while every other
// protected call used the publishable key + getClaims. A wrong/old service key (or a token from
// another project) produced "invalid_session" only on that screen. This module keeps ONE path:
// publishable key + getClaims, then a user-scoped client so RLS still decides what can be read.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";

export type SessionFailureCode =
  | "missing_token"
  | "malformed_token"
  | "expired_token"
  | "invalid_token"
  | "server_not_configured";

export type SessionFailure = {
  code: SessionFailureCode;
  status: 401 | 500;
  /** Safe to show: never contains the token or any secret. */
  message: string;
};

export type RequestSession = {
  userId: string;
  token: string;
  claims: Record<string, unknown>;
  /** User-scoped client (RLS applies). Never use it to bypass authorization. */
  client: SupabaseClient<Database>;
};

export type SessionResult = { ok: true; session: RequestSession } | { ok: false; failure: SessionFailure };

const MESSAGES: Record<SessionFailureCode, string> = {
  missing_token: "Entre na sua conta para continuar.",
  malformed_token: "A sessão enviada não é válida. Entre novamente.",
  expired_token: "Sua sessão expirou. Renove e tente de novo.",
  invalid_token: "A sessão não foi aceita. Entre novamente.",
  server_not_configured: "O servidor está sem a configuração do Supabase.",
};

function fail(code: SessionFailureCode): SessionResult {
  return {
    ok: false,
    failure: { code, status: code === "server_not_configured" ? 500 : 401, message: MESSAGES[code] },
  };
}

export function bearerToken(request: Request): string {
  const header = request.headers.get("authorization") ?? "";
  if (!header.toLowerCase().startsWith("bearer ")) return "";
  return header.slice(7).trim();
}

function decodePayload(token: string): Record<string, unknown> | null {
  const part = token.split(".")[1];
  if (!part) return null;
  try {
    const padded = part.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (part.length % 4)) % 4);
    const json =
      typeof atob === "function"
        ? atob(padded)
        : typeof Buffer !== "undefined"
          ? Buffer.from(padded, "base64").toString("utf8")
          : "";
    const parsed = JSON.parse(json) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** True when the JWT payload says the token is already past `exp`. Unreadable tokens are not "expired". */
export function jwtExpired(token: string, now = Date.now()): boolean {
  const exp = decodePayload(token)?.["exp"];
  return typeof exp === "number" && exp * 1000 <= now;
}

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

function createSupabaseFetch(supabaseKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );
    if (init?.headers) new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    // New Supabase API keys are opaque strings, not bearer JWTs.
    if (isNewSupabaseApiKey(supabaseKey) && headers.get("Authorization") === `Bearer ${supabaseKey}`) {
      headers.delete("Authorization");
    }
    headers.set("apikey", supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

export function createUserClient(url: string, publishableKey: string, token: string): SupabaseClient<Database> {
  return createClient<Database>(url, publishableKey, {
    global: {
      fetch: createSupabaseFetch(publishableKey),
      headers: { Authorization: `Bearer ${token}` },
    },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

type ResolveEnv = Record<string, string | undefined>;

/** Resolves the caller from the request, using the same contract as requireSupabaseAuth. */
export async function resolveRequestSession(
  request: Request,
  env: ResolveEnv = process.env,
): Promise<SessionResult> {
  const token = bearerToken(request);
  if (!token) return fail("missing_token");
  if (token.split(".").length !== 3) return fail("malformed_token");

  const url = env["SUPABASE_URL"]?.trim();
  const publishableKey = env["SUPABASE_PUBLISHABLE_KEY"]?.trim();
  if (!url || !publishableKey) return fail("server_not_configured");

  const client = createUserClient(url, publishableKey, token);
  const { data, error } = await client.auth.getClaims(token);
  if (error || !data?.claims?.["sub"]) {
    return fail(jwtExpired(token) ? "expired_token" : "invalid_token");
  }

  return {
    ok: true,
    session: {
      userId: String(data.claims["sub"]),
      token,
      claims: data.claims as Record<string, unknown>,
      client,
    },
  };
}
