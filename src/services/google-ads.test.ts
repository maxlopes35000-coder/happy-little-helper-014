import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const { token, mark } = vi.hoisted(() => ({ token: vi.fn(), mark: vi.fn() }));
vi.mock("./integration-accounts.server", () => ({ getStoredAccessToken: token, markIntegrationSyncResult: mark }));
import { listGoogleAdsAccessibleCustomers, runGoogleAdsCampaignReport } from "./google-ads.server";
const identity = { connectionId: "connection", projectId: "project", userId: "user" };
const json = (value: unknown) => new Response(JSON.stringify(value));
describe("official Google Ads read adapter", () => {
  beforeEach(() => { vi.clearAllMocks(); token.mockResolvedValue("test-only-token"); vi.stubEnv("GOOGLE_ADS_DEVELOPER_TOKEN", "test-only-developer"); });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
  it("refuses calls without developer token", async () => {
    vi.stubEnv("GOOGLE_ADS_DEVELOPER_TOKEN", ""); const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    await expect(listGoogleAdsAccessibleCustomers(identity)).rejects.toThrow("google_ads_developer_token_missing");
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("sends required official headers and returns only valid customer identities", async () => {
    const fetcher = vi.fn().mockResolvedValue(json({ resourceNames: ["customers/1234567890", "customers/123", "bad"] })); vi.stubGlobal("fetch", fetcher);
    expect(await listGoogleAdsAccessibleCustomers(identity)).toMatchObject({ customers: ["1234567890"] });
    const headers = new Headers(fetcher.mock.calls[0]?.[1]?.headers);
    expect(headers.get("developer-token")).toBe("test-only-developer");
    expect(token).toHaveBeenCalledWith("connection", "project", "user", "google-ads");
  });
  it("verifies account before report; arbitrary 13-day windows use BETWEEN and expose pagination", async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(json({ results: [{ customer: { id: "1234567890", currencyCode: "BRL", timeZone: "America/Sao_Paulo" } }] })).mockResolvedValueOnce(json({ results: [{ campaign: { id: "1" }, metrics: { costMicros: "2500000", clicks: "0" } }], nextPageToken: "next" })); vi.stubGlobal("fetch", fetcher);
    const result = await runGoogleAdsCampaignReport({ ...identity, customerId: "123-456-7890", days: 13, pageToken: "current" });
    expect(result).toMatchObject({ days: 13, currency: "BRL", rows: [{ cost: 2.5, clicks: 0, impressions: null }], pagination: { nextPageToken: "next", complete: false } });
    const body = JSON.parse(String(fetcher.mock.calls[1]?.[1]?.body));
    expect(body.query).toContain("segments.date BETWEEN"); expect(body.query).not.toContain("LAST_13_DAYS"); expect(body.pageToken).toBe("current");
  });
  it("rejects identity mismatch without querying campaigns", async () => {
    const fetcher = vi.fn().mockResolvedValue(json({ results: [{ customer: { id: "9999999999" } }] })); vi.stubGlobal("fetch", fetcher);
    await expect(runGoogleAdsCampaignReport({ ...identity, customerId: "1234567890" })).rejects.toThrow("google_ads_account_identity_unverified");
    expect(fetcher).toHaveBeenCalledTimes(1); expect(mark).not.toHaveBeenCalled();
  });
});
