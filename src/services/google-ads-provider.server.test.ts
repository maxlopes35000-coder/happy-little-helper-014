import { afterEach, describe, expect, it, vi } from "vitest";
import { createGoogleAdsProvider } from "./google-ads-provider.server";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("google ads provider", () => {
  it("maps Search campaign metrics and conversion value to normalized snapshots", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify([
          {
            results: [
              {
                campaign: { id: "123" },
                segments: { date: "2026-09-29" },
                metrics: {
                  costMicros: "1234567",
                  impressions: "1000",
                  clicks: "25",
                  conversions: 5,
                  conversionsValue: 87.65,
                },
              },
            ],
          },
        ]),
        { status: 200 },
      ),
    );
    globalThis.fetch = fetchMock;

    const provider = createGoogleAdsProvider({
      developerToken: "dev-token",
      customerId: "123-456-7890",
      accessToken: "access-token",
      apiVersion: "v25",
    });

    const result = await provider.syncCampaignMetrics(new Date("2026-09-29T00:00:00.000Z"));

    expect(result).toEqual([
      {
        campaignId: "123",
        providerCampaignId: "123",
        channel: "google",
        observedAt: "2026-09-29T23:59:59.000Z",
        spendCents: 123,
        impressions: 1000,
        clicks: 25,
        conversions: 5,
        source: "google-ads-api",
        revenueCents: 8765,
      },
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("https://googleads.googleapis.com/v25/customers/1234567890/googleAds:searchStream");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toMatchObject({
      query: expect.stringContaining("metrics.conversions_value"),
    });
  });

  it("normalizes login customer ids and reports authorization failure without claiming connection", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: { message: "Unauthorized" } }), { status: 401 }),
    );
    globalThis.fetch = fetchMock;

    const provider = createGoogleAdsProvider({
      developerToken: "dev-token",
      customerId: "123-456-7890",
      accessToken: "bad-token",
      loginCustomerId: "999-888-7777",
      apiVersion: "v25",
    });

    const readiness = await provider.readiness();

    expect(readiness).toEqual({
      channel: "google",
      configured: true,
      connected: false,
      lastError: "Unauthorized",
    });

    const [, init] = fetchMock.mock.calls[0] ?? [];
    expect((init?.headers as Record<string, string>)["login-customer-id"]).toBe("9998887777");
  });

  it("fails closed on provider HTTP errors during metric sync", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: { message: "Quota exceeded" } }), { status: 429 }),
    );

    const provider = createGoogleAdsProvider({
      developerToken: "dev-token",
      customerId: "123",
      accessToken: "access-token",
      apiVersion: "v25",
    });

    await expect(provider.syncCampaignMetrics(new Date("2026-09-29T00:00:00.000Z"))).rejects.toThrow("Quota exceeded");
  });
});
