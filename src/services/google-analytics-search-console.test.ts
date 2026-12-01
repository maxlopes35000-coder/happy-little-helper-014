import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const { token, mark } = vi.hoisted(() => ({ token: vi.fn(), mark: vi.fn() }));
vi.mock("./integration-accounts.server", () => ({ getStoredAccessToken: token, markIntegrationSyncResult: mark }));
import { runGoogleAnalyticsReport, runSearchConsoleReport } from "./google-analytics-search-console.server";
let sequence = 0;
const input = () => ({ connectionId: `connection-${++sequence}`, projectId: "project", userId: "user" });
const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status });
const properties = { accountSummaries: [{ propertySummaries: [{ property: "properties/123", displayName: "Site" }] }] };
describe("official first-party adapters", () => {
  beforeEach(() => { vi.clearAllMocks(); token.mockResolvedValue("test-only-token"); });
  afterEach(() => vi.unstubAllGlobals());
  it("requires exact verified Search Console membership before querying", async () => {
    const fetcher = vi.fn().mockResolvedValue(json({ siteEntry: [{ siteUrl: "https://owned.example/", permissionLevel: "siteOwner" }] }));
    vi.stubGlobal("fetch", fetcher);
    const result = await runSearchConsoleReport({ ...input(), siteUrl: "https://other.example/" });
    expect(result.status).toBe("no_verified_property");
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(mark).not.toHaveBeenCalled();
  });
  it("requires selection with multiple covering properties", async () => {
    const fetcher = vi.fn().mockResolvedValue(json({ siteEntry: [{ siteUrl: "https://owned.example/", permissionLevel: "siteOwner" }, { siteUrl: "sc-domain:owned.example", permissionLevel: "siteFullUser" }] }));
    vi.stubGlobal("fetch", fetcher);
    expect((await runSearchConsoleReport({ ...input(), targetUrl: "https://owned.example/" })).status).toBe("selection_required");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("queries only official API, uses final data, preserves missing metrics and cursor", async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(json({ siteEntry: [{ siteUrl: "https://owned.example/", permissionLevel: "siteOwner" }] })).mockResolvedValueOnce(json({ rows: Array.from({ length: 100 }, () => ({ keys: ["term"], clicks: 0 })) }));
    vi.stubGlobal("fetch", fetcher);
    const result = await runSearchConsoleReport({ ...input(), siteUrl: "https://owned.example/", startRow: 100 });
    expect(result).toMatchObject({ status: "ok", pagination: { nextStartRow: 200 } });
    if (!("rows" in result)) throw new Error("Expected report rows");
    expect(result.rows[0]).toMatchObject({ clicks: 0, impressions: null, position: null });
    const call = fetcher.mock.calls[1];
    expect(String(call?.[0])).toContain("https://searchconsole.googleapis.com/");
    expect(JSON.parse(String(call?.[1]?.body))).toMatchObject({ startRow: 100, dataState: "final", rowLimit: 100 });
    expect(token).toHaveBeenCalledWith(expect.any(String), "project", "user", "search-console");
  });
  it("discovers GA4 properties across all bounded pages before reporting", async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(json({ ...properties, nextPageToken: "second" })).mockResolvedValueOnce(json({ accountSummaries: [{ propertySummaries: [{ property: "properties/456" }] }] })).mockResolvedValueOnce(json({ rows: [{ dimensionValues: [{ value: "20261130" }], metricValues: [{ value: "12" }, { value: "20" }, { value: "3" }] }], rowCount: 1 }));
    vi.stubGlobal("fetch", fetcher);
    const result = await runGoogleAnalyticsReport({ ...input(), propertyId: "456" });
    expect(result).toMatchObject({ status: "ok", propertyId: "456", rows: [{ activeUsers: 12, sessions: 20, conversions: 3 }] });
    expect(String(fetcher.mock.calls[1]?.[0])).toContain("pageToken=second");
    expect(String(fetcher.mock.calls[2]?.[0])).toContain("analyticsdata.googleapis.com/v1beta/properties/456:runReport");
  });
  it("rejects a GA4 property not returned by Admin API", async () => {
    const fetcher = vi.fn().mockResolvedValue(json(properties)); vi.stubGlobal("fetch", fetcher);
    await expect(runGoogleAnalyticsReport({ ...input(), propertyId: "999" })).rejects.toThrow("google_property_not_accessible");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("rejects cycling property pages", async () => {
    const fetcher = vi.fn().mockImplementation(async () => json({ ...properties, nextPageToken: "same" })); vi.stubGlobal("fetch", fetcher);
    await expect(runGoogleAnalyticsReport({ ...input(), propertyId: "123" })).rejects.toThrow("google_property_pagination_cycle");
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("revalidates connection and property before a cache hit", async () => {
    const fetcher = vi.fn().mockImplementation(async (url: string) => json(url.includes("accountSummaries") ? properties : { rows: [] })); vi.stubGlobal("fetch", fetcher);
    const identity = input();
    await runGoogleAnalyticsReport({ ...identity, propertyId: "123" });
    await runGoogleAnalyticsReport({ ...identity, propertyId: "123" });
    expect(token).toHaveBeenCalledTimes(2);
    expect(fetcher).toHaveBeenCalledTimes(3);
  });
  it("never queries Google after authorization fails", async () => {
    token.mockRejectedValue(new Error("integration_provider_mismatch")); const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    await expect(runGoogleAnalyticsReport({ ...input(), propertyId: "123" })).rejects.toThrow("integration_provider_mismatch");
    expect(fetcher).not.toHaveBeenCalled();
  });
});
