import { describe, expect, it } from "vitest";
import { resolveGoogleOAuthMode } from "./auth-provider-mode";

describe("resolveGoogleOAuthMode", () => {
  it("keeps lovable mode for Lovable Cloud URLs", () => {
    expect(
      resolveGoogleOAuthMode({
        supabaseUrl: "https://c--87600a91-e101-4e0f-88e5-48641df5d25b-prod.lovable.cloud",
      }),
    ).toBe("lovable");
  });

  it("switches to native supabase OAuth for independent Supabase URLs", () => {
    expect(
      resolveGoogleOAuthMode({
        supabaseUrl: "https://piyqajwbrhewxisgkzgg.supabase.co",
      }),
    ).toBe("supabase");
  });

  it("respects explicit mode override", () => {
    expect(
      resolveGoogleOAuthMode({
        supabaseUrl: "https://c--prod.lovable.cloud",
        explicitMode: "supabase",
      }),
    ).toBe("supabase");
    expect(
      resolveGoogleOAuthMode({
        supabaseUrl: "https://piyqajwbrhewxisgkzgg.supabase.co",
        explicitMode: "lovable",
      }),
    ).toBe("lovable");
  });

  it("falls back to lovable when URL is missing or invalid", () => {
    expect(resolveGoogleOAuthMode({})).toBe("lovable");
    expect(resolveGoogleOAuthMode({ supabaseUrl: "not-a-url" })).toBe("lovable");
  });
});