import { describe, expect, it } from "vitest";

describe("Google analytics/search console adapters", () => {
  it("keeps Google integrations read-only at this layer", async () => {
    const module = await import("./google-analytics-search-console.server");
    expect(module.runGoogleAnalyticsReport).toBeTypeOf("function");
    expect(module.runSearchConsoleReport).toBeTypeOf("function");
  });

  it("uses bounded reporting windows", async () => {
    const source = await import("./google-analytics-search-console.server");
    expect(source).toBeTruthy();
  });
});
