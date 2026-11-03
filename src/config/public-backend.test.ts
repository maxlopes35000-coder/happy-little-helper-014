import { describe, expect, it } from "vitest";
import { missingBackendDefines, PUBLIC_BACKEND } from "./public-backend";

describe("published build backend address", () => {
  it("injects all three backend values when the build has none (published build without .env)", () => {
    const defines = missingBackendDefines({});
    expect(defines["import.meta.env.VITE_SUPABASE_URL"]).toBe(JSON.stringify(PUBLIC_BACKEND.VITE_SUPABASE_URL));
    expect(defines["import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY"]).toBe(JSON.stringify(PUBLIC_BACKEND.VITE_SUPABASE_PUBLISHABLE_KEY));
    expect(defines["import.meta.env.VITE_SUPABASE_PROJECT_ID"]).toBe(JSON.stringify(PUBLIC_BACKEND.VITE_SUPABASE_PROJECT_ID));
  });

  it("keeps values the build environment already provides", () => {
    expect(missingBackendDefines({ ...PUBLIC_BACKEND })).toEqual({});
  });

  it("never points at the old empty backend", () => {
    expect(PUBLIC_BACKEND.VITE_SUPABASE_URL).not.toContain("piyqajwbrhewxisgkzgg");
  });

  it("holds only a publishable key, never a secret key", () => {
    expect(PUBLIC_BACKEND.VITE_SUPABASE_PUBLISHABLE_KEY.startsWith("sb_publishable_")).toBe(true);
  });
});
