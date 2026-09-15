import { describe, expect, it } from "vitest";
import { publicApiRoutes } from "./ninja-api-route-map";

describe("public API route map", () => {
  it("keeps v1 routes versioned and scoped", () => {
    expect(publicApiRoutes.events.path).toBe("/api/v1/events");
    expect(publicApiRoutes.events.scope).toBe("events:write");
    expect(publicApiRoutes.metrics.scope).toBe("metrics:read");
    expect(publicApiRoutes.attribution.scope).toBe("attribution:read");
  });
});
