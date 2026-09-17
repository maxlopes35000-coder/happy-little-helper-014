import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./ninja-api-keys.server", () => ({
  authenticateNinjaApiKey: vi.fn(async () => ({ id: "key-1", projectId: "project-1", scopes: ["events:write", "metrics:read"], revokedAt: null, expiresAt: null })),
}));
vi.mock("./ninja-api-audit.server", () => ({ writeNinjaApiAudit: vi.fn(async () => undefined) }));

import { handleNinjaPublicApi } from "./ninja-public-api.server";
import { authenticateNinjaApiKey } from "./ninja-api-keys.server";
import { writeNinjaApiAudit } from "./ninja-api-audit.server";

describe("NINJA Public API V1 endpoint", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role";
    process.env.NINJA_ALLOWED_ORIGINS = "";
  });

  it("accepts a canonical observed event and persists it", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("ninja_api_idempotency")) return new Response("[]", { status: 200 });
      if (url.includes("tracking_events")) return new Response(JSON.stringify([{ event_id: "evt-1" }]), { status: 201 });
      return new Response("[]", { status: 200 });
    });
    const response = await handleNinjaPublicApi(new Request("https://ninja.test/api/v1/events", { method: "POST", headers: { authorization: "Bearer ninja_live_test", "content-type": "application/json", "idempotency-key": "event-1" }, body: JSON.stringify({ projectId: "project-1", eventId: "evt-1", eventName: "purchase", occurredAt: "2026-09-15T12:00:00.000Z", visitorId: "visitor-1", sessionId: "session-1", valueCents: 1000, currency: "BRL", metadata: { source: "test" } }) }), "events");
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.data).toMatchObject({ accepted: true, eventId: "evt-1", evidence: "OBSERVED" });
    expect(fetchMock).toHaveBeenCalled();
    expect(authenticateNinjaApiKey).toHaveBeenCalledWith("ninja_live_test", "events:write");
    expect(writeNinjaApiAudit).toHaveBeenCalled();
  });

  it("rejects malformed JSON before touching persistence", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("[]", { status: 200 }));
    const response = await handleNinjaPublicApi(new Request("https://ninja.test/api/v1/events", { method: "POST", headers: { authorization: "Bearer ninja_live_test", "content-type": "application/json" }, body: "{broken" }), "events");
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("BAD_REQUEST");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects an unsupported currency at the API boundary", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("[]", { status: 200 }));
    const response = await handleNinjaPublicApi(new Request("https://ninja.test/api/v1/events", { method: "POST", headers: { authorization: "Bearer ninja_live_test", "content-type": "application/json" }, body: JSON.stringify({ projectId: "project-1", eventId: "evt-2", eventName: "purchase", occurredAt: "2026-09-15T12:00:00.000Z", visitorId: "visitor-1", sessionId: "session-1", valueCents: 1000, currency: "JPY" }) }), "events");
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("BAD_REQUEST");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns 401 without a bearer credential", async () => {
    const response = await handleNinjaPublicApi(new Request("https://ninja.test/api/v1/metrics", { method: "GET" }), "metrics");
    expect(response.status).toBe(401);
    expect((await response.json()).error.code).toBe("UNAUTHORIZED");
  });

  it("returns CORS preflight without requiring credentials", async () => {
    const response = await handleNinjaPublicApi(new Request("https://ninja.test/api/v1/metrics", { method: "OPTIONS" }), "metrics");
    expect(response.status).toBe(204);
    expect(response.headers.get("allow")).toContain("GET");
  });
});
