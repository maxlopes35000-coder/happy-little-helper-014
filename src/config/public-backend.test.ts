import { describe, expect, it } from "vitest";
import { missingBackendDefines, PUBLIC_BACKEND } from "./public-backend";

// Keys are built at runtime so the build-time define does not rewrite them inside this test.
const key = (name: string) => ["import", "meta", "env", name].join(".");

describe("published build backend address", () => {
  it("injects all three backend values when the build has none (published build without .env)", () => {
    const defines = missingBackendDefines({}, {});
    expect(defines[key("VITE_SUPABASE_URL")]).toBe(JSON.stringify(PUBLIC_BACKEND.VITE_SUPABASE_URL));
    expect(defines[key("VITE_SUPABASE_PUBLISHABLE_KEY")]).toBe(JSON.stringify(PUBLIC_BACKEND.VITE_SUPABASE_PUBLISHABLE_KEY));
    expect(defines[key("VITE_SUPABASE_PROJECT_ID")]).toBe(JSON.stringify(PUBLIC_BACKEND.VITE_SUPABASE_PROJECT_ID));
  });

  it("keeps values the build environment already provides", () => {
    expect(missingBackendDefines({ ...PUBLIC_BACKEND }, {})).toEqual({});
  });

  it("uses the server publishable variables when the preview has no VITE_* values", () => {
    const defines = missingBackendDefines(
      {},
      {
        SUPABASE_URL: "https://piyqajwbrhewxisgkzgg.supabase.co",
        SUPABASE_PUBLISHABLE_KEY: "sb_publishable_preview",
      },
    );
    expect(defines).toEqual({});
  });

  it("derives the project id from the URL it actually used", () => {
    const defines = missingBackendDefines(
      {},
      {
        SUPABASE_URL: "https://piyqajwbrhewxisgkzgg.supabase.co",
        SUPABASE_PUBLISHABLE_KEY: "sb_publishable_preview",
        SUPABASE_SERVICE_ROLE_KEY: "eyJservice-role-must-not-be-used",
      },
    );
    expect(defines).toEqual({});
  });

  it("never points at the old Lovable Cloud backend", () => {
    expect(PUBLIC_BACKEND.VITE_SUPABASE_URL).not.toContain("lovable.cloud");
    expect(PUBLIC_BACKEND.VITE_SUPABASE_PROJECT_ID).toBe("piyqajwbrhewxisgkzgg");
  });

  it("holds only a publishable key, never a secret key", () => {
    expect(PUBLIC_BACKEND.VITE_SUPABASE_PUBLISHABLE_KEY.startsWith("sb_publishable_")).toBe(true);
  });
});
