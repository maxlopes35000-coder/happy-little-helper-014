import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { BROWSER_PERMISSIONS_POLICY } from "./services/browser-permissions-policy";

type ServerEntry = {
  fetch: (request: Request) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

function withSecurityHeaders(response: Response) {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  if (process.env.NODE_ENV === "production") headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  headers.set("Content-Security-Policy", "default-src 'self'; frame-src 'self' blob: https: chrome-extension:; base-uri 'self'; frame-ancestors 'none'; object-src 'none'; img-src 'self' data: blob: https:; media-src 'self' blob: data: https:; font-src 'self' data: https:; style-src 'self' 'unsafe-inline' https:; script-src 'self' 'unsafe-inline' 'unsafe-eval' https:; connect-src 'self' https: wss:; form-action 'self' https:;");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", BROWSER_PERMISSIONS_POLICY);
  // Keep OAuth/payment popup flows compatible while retaining cross-origin isolation semantics.
  headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return withSecurityHeaders(response);
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return withSecurityHeaders(response);

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return withSecurityHeaders(response);

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return withSecurityHeaders(new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  }));
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

type WorkerCronBindings = {
  CRON_SECRET?: unknown;
  NINJA_INTEGRATION_CRON_SECRET?: unknown;
  [key: string]: unknown;
};

type ScheduledControllerLike = {
  cron: string;
};

const SCHEDULED_ROUTE_BY_CRON: Record<string, string> = {
  "0 0 * * *": "/api/cron/ads-control",
  "0 3 * * *": "/api/organic-publication/worker",
};

function getCronSecret(
  env: WorkerCronBindings,
  route: string,
): string | undefined {
  const candidates = route === "/api/cron/ads-control"
    ? [
        env.CRON_SECRET,
        env.NINJA_INTEGRATION_CRON_SECRET,
        env.LOVABLE_CRON_SECRET,
        env.LOVABLE_CRON_SECRET_PREVIOUS,
      ]
    : [env.CRON_SECRET, env.NINJA_INTEGRATION_CRON_SECRET];

  return candidates.find(
    (value): value is string =>
      typeof value === "string" && value.trim().length > 0,
  )?.trim();
}

async function dispatchScheduledRoute(
  controller: ScheduledControllerLike,
  env: WorkerCronBindings,
  ctx: unknown,
): Promise<void> {
  const route = SCHEDULED_ROUTE_BY_CRON[controller.cron];
  if (!route) {
    throw new Error(`Unsupported NINJA PROMAX cron expression: ${controller.cron}`);
  }

  // Both existing routes accept one of these shared secrets. The organic
  // publication route intentionally does not accept LOVABLE_CRON_SECRET.
  const secret = getCronSecret(env, route);
  if (!secret) {
    throw new Error(
      "Missing CRON_SECRET or NINJA_INTEGRATION_CRON_SECRET Worker secret",
    );
  }

  const handler = await getServerEntry();
  const request = new Request(`https://ninja-promax.internal${route}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${secret}`,
      "content-type": "application/json",
      "x-ninja-scheduler": "cloudflare-workers",
    },
  });

  const response = await handler.fetch(request);
  if (!response.ok) {
    // Do not log response bodies: downstream errors can contain operational
    // details. The HTTP status is sufficient to fail the Cron Trigger visibly.
    throw new Error(`NINJA PROMAX scheduled route ${route} failed: HTTP ${response.status}`);
  }

  console.info(`[NinjaPromaxCron] ${route} completed with HTTP ${response.status}`);
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return withSecurityHeaders(new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      }));
    }
  },

  async scheduled(
    controller: ScheduledControllerLike,
    env: WorkerCronBindings,
    ctx: unknown,
  ) {
    await dispatchScheduledRoute(controller, env, ctx);
  },
};
