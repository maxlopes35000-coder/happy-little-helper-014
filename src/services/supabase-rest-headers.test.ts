import { describe, expect, it } from "vitest";
import { serviceRestHeaders } from "./supabase-rest-headers";

describe("serviceRestHeaders", () => {
  it("sends opaque keys only as apikey (never as Bearer)", () => {
    expect(serviceRestHeaders("sb_secret_abc")).toEqual({ apikey: "sb_secret_abc" });
  });
  it("keeps Bearer for legacy JWT keys", () => {
    expect(serviceRestHeaders("a.b.c")).toEqual({ apikey: "a.b.c", Authorization: "Bearer a.b.c" });
  });
});
