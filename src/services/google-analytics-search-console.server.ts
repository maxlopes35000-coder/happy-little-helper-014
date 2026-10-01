import { getStoredAccessToken, markIntegrationSyncResult } from "@/services/integration-accounts.server";

type GoogleReportRow = {
  dimensionValues?: Array<{ value?: string | null }>;
  metricValues?: Array<{ value?: string | null }>;
};

type SearchConsoleRow = {
  keys?: string[];
  clicks?: number;
  impressions?: number;
  ctr?: number;
  position?: number;
};

async function googleJson<T>(url: string, accessToken: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const payload = await response.json().catch(() => null) as T & { error?: { message?: string } };
  if (!response.ok) {
    const message = typeof payload?.error?.message === "string" ? payload.error.message : `google_api_${response.status}`;
    throw new Error(message.slice(0, 180));
  }
  return payload;
}

function dateRange(days: number) {
  const end = new Date();
  end.setUTCDate(end.getUTCDate() - 1);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - Math.max(1, Math.min(days, 90)) + 1);
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  };
}

export async function runGoogleAnalyticsReport(input: {
  connectionId: string;
  projectId: string;
  userId: string;
  propertyId: string;
  days?: number;
}) {
  const token = await getStoredAccessToken(input.connectionId, input.projectId, input.userId);
  const range = dateRange(input.days ?? 7);
  const payload = await googleJson<{ rows?: GoogleReportRow[] }>(
    `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(input.propertyId)}:runReport`,
    token,
    {
      method: "POST",
      body: JSON.stringify({
        dateRanges: [range],
        dimensions: [{ name: "date" }],
        metrics: [
          { name: "activeUsers" },
          { name: "sessions" },
          { name: "conversions" },
        ],
        limit: 90,
      }),
    },
  );

  await markIntegrationSyncResult({ connectionId: input.connectionId, ok: true });
  return {
    provider: "google-analytics",
    propertyId: input.propertyId,
    range,
    rows: (payload.rows ?? []).map((row) => ({
      date: row.dimensionValues?.[0]?.value ?? null,
      activeUsers: Number(row.metricValues?.[0]?.value ?? 0),
      sessions: Number(row.metricValues?.[1]?.value ?? 0),
      conversions: Number(row.metricValues?.[2]?.value ?? 0),
    })),
    source: "OBSERVADO",
  };
}

export async function runSearchConsoleReport(input: {
  connectionId: string;
  projectId: string;
  userId: string;
  siteUrl: string;
  days?: number;
}) {
  const token = await getStoredAccessToken(input.connectionId, input.projectId, input.userId);
  const range = dateRange(input.days ?? 7);
  const payload = await googleJson<{ rows?: SearchConsoleRow[] }>(
    `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(input.siteUrl)}/searchAnalytics/query`,
    token,
    {
      method: "POST",
      body: JSON.stringify({
        startDate: range.startDate,
        endDate: range.endDate,
        dimensions: ["query"],
        rowLimit: 100,
      }),
    },
  );

  await markIntegrationSyncResult({ connectionId: input.connectionId, ok: true });
  return {
    provider: "search-console",
    siteUrl: input.siteUrl,
    range,
    rows: (payload.rows ?? []).map((row) => ({
      query: row.keys?.[0] ?? null,
      clicks: Number(row.clicks ?? 0),
      impressions: Number(row.impressions ?? 0),
      ctr: Number(row.ctr ?? 0),
      position: Number(row.position ?? 0),
    })),
    source: "OBSERVADO",
  };
}
