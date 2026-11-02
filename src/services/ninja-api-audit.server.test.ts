import { beforeEach, describe, expect, it, vi } from "vitest";
import { writeNinjaApiAudit } from "./ninja-api-audit.server";

describe("NINJA API audit", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role";
  });

  it("writes the minimum auditable request envelope", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 201 }));
    await writeNinjaApiAudit({ projectId: "project-1", apiKeyId: "key-1", requestId: "req-1", method: "GET", resource: "metrics", status: 200, occurredAt: "2026-09-15T12:00:00.000Z" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0];
    expect((init?.headers as Record<string, string>)["apikey"]).toBe("test-service-role");
    expect((init?.headers as Record<string, string>)["Authorization"]).toBeUndefined();
    expect(JSON.parse(String(init?.body))).toMatchObject({ project_id: "project-1", api_key_id: "key-1", request_id: "req-1", method: "GET", resource: "metrics", response_status: 200, occurred_at: "2026-09-15T12:00:00.000Z" });
  });

  it("fails loudly when the audit sink rejects the write", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("no", { status: 500 }));
    await expect(writeNinjaApiAudit({ projectId: "p", apiKeyId: "k", requestId: "r", method: "POST", resource: "events", status: 201 })).rejects.toThrow("NINJA API audit write failed: 500");
  });
});
