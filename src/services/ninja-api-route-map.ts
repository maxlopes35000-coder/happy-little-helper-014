import type { ApiScope } from "./ninja-public-api-contract";

export const publicApiRoutes = {
  events: { method: "POST", path: "/api/v1/events", scope: "events:write" as ApiScope },
  metrics: { method: "GET", path: "/api/v1/metrics", scope: "metrics:read" as ApiScope },
  orders: { method: "GET", path: "/api/v1/orders", scope: "orders:read" as ApiScope },
  campaigns: { method: "GET", path: "/api/v1/campaigns", scope: "campaigns:read" as ApiScope },
  attribution: { method: "GET", path: "/api/v1/attribution", scope: "attribution:read" as ApiScope },
} as const;

export type PublicApiResource = keyof typeof publicApiRoutes;
