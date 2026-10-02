import { createMetaAdsProvider, DEFAULT_META_GRAPH_API_VERSION } from "./meta-ads-provider.server";
import { createGoogleAdsProvider } from "./google-ads-provider.server";
import { createTikTokAdsProvider, createTikTokAdsRuntimeProvider } from "./tiktok-ads-provider.server";

export type AdsChannel = "meta" | "google" | "tiktok";

function env(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

function optionalEnv(name: string) {
  return process.env[name]?.trim() || "";
}

export function createConfiguredAdsProviders() {
  const providers = [];
  if (process.env.NINJA_META_ACCESS_TOKEN && process.env.NINJA_META_AD_ACCOUNT_ID) {
    providers.push(createMetaAdsProvider({
      accessToken: env("NINJA_META_ACCESS_TOKEN"),
      adAccountId: env("NINJA_META_AD_ACCOUNT_ID"),
      graphApiVersion: optionalEnv("NINJA_META_GRAPH_API_VERSION") || DEFAULT_META_GRAPH_API_VERSION,
    }));
  }
  if (process.env.NINJA_GOOGLE_ADS_DEVELOPER_TOKEN && process.env.NINJA_GOOGLE_ADS_CUSTOMER_ID && process.env.NINJA_GOOGLE_ADS_ACCESS_TOKEN) {
    providers.push(createGoogleAdsProvider({
      developerToken: env("NINJA_GOOGLE_ADS_DEVELOPER_TOKEN"),
      customerId: env("NINJA_GOOGLE_ADS_CUSTOMER_ID"),
      accessToken: env("NINJA_GOOGLE_ADS_ACCESS_TOKEN"),
      loginCustomerId: optionalEnv("NINJA_GOOGLE_ADS_LOGIN_CUSTOMER_ID") || "",
      apiVersion: optionalEnv("NINJA_GOOGLE_ADS_API_VERSION") || "v25",
    }));
  }
  if (process.env.NINJA_TIKTOK_ACCESS_TOKEN && process.env.NINJA_TIKTOK_ADVERTISER_ID) {
    providers.push(createTikTokAdsProvider({
      accessToken: env("NINJA_TIKTOK_ACCESS_TOKEN"),
      advertiserId: env("NINJA_TIKTOK_ADVERTISER_ID"),
      apiVersion: optionalEnv("NINJA_TIKTOK_API_VERSION") || "v1.3",
    }));
  }
  return providers;
}

export function providerEnvStatus() {
  return {
    meta: Boolean(process.env.NINJA_META_ACCESS_TOKEN && process.env.NINJA_META_AD_ACCOUNT_ID),
    google: Boolean(process.env.NINJA_GOOGLE_ADS_DEVELOPER_TOKEN && process.env.NINJA_GOOGLE_ADS_CUSTOMER_ID && process.env.NINJA_GOOGLE_ADS_ACCESS_TOKEN),
    tiktok: Boolean(process.env.NINJA_TIKTOK_ACCESS_TOKEN && process.env.NINJA_TIKTOK_ADVERTISER_ID),
  };
}

type CampaignCreateInput = {
  channel: AdsChannel;
  projectId: string;
  name: string;
  dailyBudgetCents: number;
  objective?: string;
  landingPageUrl?: string;
  keywords?: string[];
  headlines?: string[];
  descriptions?: string[];
};

type CommandResult = { channel: AdsChannel; providerCampaignId: string; raw: unknown };

async function requestJson<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const payload = (await response.json()) as T & { error?: { message?: string }; code?: number; message?: string };
  if (!response.ok || (typeof payload.code === "number" && payload.code !== 0)) {
    throw new Error(payload.error?.message ?? payload.message ?? `Ads provider request failed (${response.status})`);
  }
  return payload;
}

export async function createRemoteCampaign(input: CampaignCreateInput): Promise<CommandResult> {
  if (!Number.isInteger(input.dailyBudgetCents) || input.dailyBudgetCents <= 0) throw new Error("daily_budget_invalid");

  if (input.channel === "meta") {
    const accountId = env("NINJA_META_AD_ACCOUNT_ID").replace(/^act_/, "");
    const version = optionalEnv("NINJA_META_GRAPH_API_VERSION") || DEFAULT_META_GRAPH_API_VERSION;
    const token = env("NINJA_META_ACCESS_TOKEN");
    const payload = await requestJson<{ id?: string }>(`https://graph.facebook.com/${version}/act_${accountId}/campaigns`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: input.name,
        objective: input.objective || "OUTCOME_SALES",
        status: "PAUSED",
        special_ad_categories: [],
        daily_budget: input.dailyBudgetCents,
        access_token: token,
      }),
    });
    if (!payload.id) throw new Error("meta_campaign_id_missing");
    return { channel: "meta", providerCampaignId: payload.id, raw: payload };
  }

  if (input.channel === "tiktok") {
    const provider = createTikTokAdsRuntimeProvider({
      accessToken: env("NINJA_TIKTOK_ACCESS_TOKEN"),
      advertiserId: env("NINJA_TIKTOK_ADVERTISER_ID"),
      apiVersion: optionalEnv("NINJA_TIKTOK_API_VERSION") || "v1.3",
    });
    const result = await provider.createCampaign({
      advertiserId: env("NINJA_TIKTOK_ADVERTISER_ID"),
      campaignName: input.name,
      objective: (input.objective || "TRAFFIC").toUpperCase(),
      dailyBudgetCents: input.dailyBudgetCents,
      status: "PAUSED",
      sourceLabel: "OBSERVADO",
    });
    return { channel: "tiktok", providerCampaignId: result.id, raw: result };
  }

  const customerId = env("NINJA_GOOGLE_ADS_CUSTOMER_ID").replace(/-/g, "");
  const apiVersion = optionalEnv("NINJA_GOOGLE_ADS_API_VERSION") || "v25";
  const headers: Record<string, string> = {
    Authorization: `Bearer ${env("NINJA_GOOGLE_ADS_ACCESS_TOKEN")}`,
    "developer-token": env("NINJA_GOOGLE_ADS_DEVELOPER_TOKEN"),
    "Content-Type": "application/json",
  };
  if (process.env.NINJA_GOOGLE_ADS_LOGIN_CUSTOMER_ID) headers["login-customer-id"] = process.env.NINJA_GOOGLE_ADS_LOGIN_CUSTOMER_ID.replace(/-/g, "");

  const landingPageUrl = input.landingPageUrl?.trim() ?? "";
  if (!landingPageUrl) throw new Error("google_landing_page_required");

  let parsedLandingPage: URL;
  try {
    parsedLandingPage = new URL(landingPageUrl);
  } catch {
    throw new Error("google_landing_page_invalid");
  }
  if (!["http:", "https:"].includes(parsedLandingPage.protocol)) throw new Error("google_landing_page_invalid");

  const keywords = input.keywords?.map((keyword) => keyword.trim()).filter(Boolean) ?? [];
  if (!keywords.length) throw new Error("google_keywords_required");
  if (keywords.some((keyword) => keyword.length > 80)) throw new Error("google_keyword_too_long");

  const headlines = (input.headlines?.map((headline) => headline.trim()).filter(Boolean) ?? []).slice(0, 15);
  const descriptions = (input.descriptions?.map((description) => description.trim()).filter(Boolean) ?? []).slice(0, 4);
  if (headlines.length < 3) throw new Error("google_headlines_required");
  if (descriptions.length < 2) throw new Error("google_descriptions_required");
  if (headlines.some((headline) => headline.length > 30)) throw new Error("google_headline_too_long");
  if (descriptions.some((description) => description.length > 90)) throw new Error("google_description_too_long");

  const budgetTemp = "customers/-1/campaignBudgets/1";
  const campaignTemp = "customers/-1/campaigns/1";
  const adGroupTemp = "customers/-1/adGroups/1";
  const adTemp = "customers/-1/ads/1";
  const criterionTemps = keywords.map((_, index) => `customers/-1/adGroupCriteria/${index + 1}`);

  const operations: unknown[] = [
    {
      create: {
        resourceName: budgetTemp,
        name: `NINJA ${input.name} budget`,
        deliveryMethod: "STANDARD",
        amountMicros: input.dailyBudgetCents * 10000,
        explicitlyShared: false,
      },
    },
    {
      create: {
        resourceName: campaignTemp,
        name: input.name,
        advertisingChannelType: "SEARCH",
        status: "PAUSED",
        manualCpc: { enhancedCpcEnabled: false },
        campaignBudget: budgetTemp,
        containsEuPoliticalAdvertising: "DOES_NOT_CONTAIN_EU_POLITICAL_ADVERTISING",
        networkSettings: {
          targetGoogleSearch: true,
          targetSearchNetwork: true,
          targetContentNetwork: false,
          targetPartnerSearchNetwork: false,
        },
      },
    },
    {
      create: {
        resourceName: adGroupTemp,
        name: `${input.name} — Grupo 1`,
        campaign: campaignTemp,
        status: "PAUSED",
        type: "SEARCH_STANDARD",
        cpcBidMicros: Math.max(100000, Math.min(input.dailyBudgetCents * 100, 10000000)),
      },
    },
    {
      create: {
        resourceName: adTemp,
        adGroup: adGroupTemp,
        status: "PAUSED",
        ad: {
          finalUrls: [parsedLandingPage.toString()],
          responsiveSearchAd: {
            headlines: headlines.map((text) => ({ text })),
            descriptions: descriptions.map((text) => ({ text })),
            path1: "ninja",
            path2: "pro",
          },
        },
      },
    },
  ];

  keywords.forEach((text, index) => {
    operations.push({
      create: {
        resourceName: criterionTemps[index],
        adGroup: adGroupTemp,
        status: "PAUSED",
        // Correspondência de frase limita dispersão inicial e preserva intenção.
        // A expansão para correspondência ampla deve ser uma decisão posterior,
        // baseada em termos de pesquisa e métricas observadas.
        keyword: { text, matchType: "PHRASE" },
        negative: false,
      },
    });
  });

  const response = await requestJson<{ results?: Array<{ resourceName?: string }> }>(
    `https://googleads.googleapis.com/${apiVersion}/customers/${customerId}/googleAds:mutate`,
    { method: "POST", headers, body: JSON.stringify({ mutateOperations: operations }) },
  );
  const campaignResource = response.results?.find((item) => item.resourceName?.includes("/campaigns/"))?.resourceName;
  const providerCampaignId = campaignResource?.split("/").pop();
  if (!providerCampaignId) throw new Error("google_campaign_id_missing");
  return { channel: "google", providerCampaignId, raw: response };
}

export async function updateRemoteCampaignStatus(channel: AdsChannel, providerCampaignId: string, enabled: boolean) {
  if (channel === "meta") {
    const version = optionalEnv("NINJA_META_GRAPH_API_VERSION") || DEFAULT_META_GRAPH_API_VERSION;
    return requestJson<unknown>(`https://graph.facebook.com/${version}/${encodeURIComponent(providerCampaignId)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: enabled ? "ACTIVE" : "PAUSED", access_token: env("NINJA_META_ACCESS_TOKEN") }),
    });
  }

  if (channel === "tiktok") {
    return requestJson<unknown>(`https://business-api.tiktok.com/open_api/${optionalEnv("NINJA_TIKTOK_API_VERSION") || "v1.3"}/campaign/status/update/`, {
      method: "POST",
      headers: { "Access-Token": env("NINJA_TIKTOK_ACCESS_TOKEN"), "Content-Type": "application/json" },
      body: JSON.stringify({
        advertiser_id: env("NINJA_TIKTOK_ADVERTISER_ID"),
        campaign_ids: [providerCampaignId],
        operation_status: enabled ? "ENABLE" : "DISABLE",
      }),
    });
  }

  const customerId = env("NINJA_GOOGLE_ADS_CUSTOMER_ID").replace(/-/g, "");
  const apiVersion = optionalEnv("NINJA_GOOGLE_ADS_API_VERSION") || "v25";
  const headers: Record<string, string> = {
    Authorization: `Bearer ${env("NINJA_GOOGLE_ADS_ACCESS_TOKEN")}`,
    "developer-token": env("NINJA_GOOGLE_ADS_DEVELOPER_TOKEN"),
    "Content-Type": "application/json",
  };
  if (process.env.NINJA_GOOGLE_ADS_LOGIN_CUSTOMER_ID) {
    headers["login-customer-id"] = process.env.NINJA_GOOGLE_ADS_LOGIN_CUSTOMER_ID.replace(/-/g, "");
  }

  return requestJson<unknown>(
    `https://googleads.googleapis.com/${apiVersion}/customers/${customerId}/campaigns:mutate`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        operations: [{
          update: {
            resourceName: `customers/${customerId}/campaigns/${providerCampaignId}`,
            status: enabled ? "ENABLED" : "PAUSED",
          },
          updateMask: "status",
        }],
      }),
    },
  );
}

export async function updateRemoteCampaignBudget(channel: AdsChannel, providerCampaignId: string, dailyBudgetCents: number) {
  if (!Number.isInteger(dailyBudgetCents) || dailyBudgetCents <= 0) throw new Error("daily_budget_invalid");

  if (channel === "meta") {
    const version = optionalEnv("NINJA_META_GRAPH_API_VERSION") || DEFAULT_META_GRAPH_API_VERSION;
    return requestJson<unknown>(`https://graph.facebook.com/${version}/${encodeURIComponent(providerCampaignId)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        daily_budget: dailyBudgetCents,
        access_token: env("NINJA_META_ACCESS_TOKEN"),
      }),
    });
  }

  if (channel === "tiktok") {
    return requestJson<unknown>(`https://business-api.tiktok.com/open_api/${optionalEnv("NINJA_TIKTOK_API_VERSION") || "v1.3"}/campaign/update/`, {
      method: "POST",
      headers: { "Access-Token": env("NINJA_TIKTOK_ACCESS_TOKEN"), "Content-Type": "application/json" },
      body: JSON.stringify({
        advertiser_id: env("NINJA_TIKTOK_ADVERTISER_ID"),
        campaign_id: providerCampaignId,
        budget: dailyBudgetCents / 100,
      }),
    });
  }

  const customerId = env("NINJA_GOOGLE_ADS_CUSTOMER_ID").replace(/-/g, "");
  const apiVersion = optionalEnv("NINJA_GOOGLE_ADS_API_VERSION") || "v25";
  const headers: Record<string, string> = {
    Authorization: `Bearer ${env("NINJA_GOOGLE_ADS_ACCESS_TOKEN")}`,
    "developer-token": env("NINJA_GOOGLE_ADS_DEVELOPER_TOKEN"),
    "Content-Type": "application/json",
  };
  if (process.env.NINJA_GOOGLE_ADS_LOGIN_CUSTOMER_ID) {
    headers["login-customer-id"] = process.env.NINJA_GOOGLE_ADS_LOGIN_CUSTOMER_ID.replace(/-/g, "");
  }

  const lookup = await requestJson<Array<{ results?: Array<{ campaign?: { campaignBudget?: string } }> }>>(
    `https://googleads.googleapis.com/${apiVersion}/customers/${customerId}/googleAds:searchStream`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        query: `SELECT campaign.campaign_budget FROM campaign WHERE campaign.id = ${providerCampaignId} LIMIT 1`,
      }),
    },
  );

  const budgetResource = lookup[0]?.results?.[0]?.campaign?.campaignBudget;
  if (!budgetResource) throw new Error("google_campaign_budget_resource_missing");

  return requestJson<unknown>(
    `https://googleads.googleapis.com/${apiVersion}/customers/${customerId}/campaignBudgets:mutate`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        operations: [{
          update: {
            resourceName: budgetResource,
            amountMicros: dailyBudgetCents * 10000,
          },
          updateMask: "amount_micros",
        }],
      }),
    },
  );
}
