import { afterEach, describe, expect, it, vi } from "vitest";
import { completeGoogleDateRange, googleReadJson, observedNumber } from "./google-read-http.server";
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
describe("Google official read transport", () => {
  it("stops on 403 and does not expose provider body or token", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("sensitive-provider-body", { status: 403 })); vi.stubGlobal("fetch", fetcher);
    await expect(googleReadJson("https://searchconsole.googleapis.com/", "test-only-token")).rejects.toMatchObject({ status: 403, message: "google_read_http_403" });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("exposes 429 cooldown without retrying", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("", { status: 429, headers: { "Retry-After": "120" } })); vi.stubGlobal("fetch", fetcher);
    await expect(googleReadJson("https://searchconsole.googleapis.com/", "test-only-token")).rejects.toMatchObject({ status: 429, retryAfterSeconds: 120 });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("times out at 12 seconds", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn((_url, init: RequestInit) => new Promise((_resolve, reject) => { init.signal?.addEventListener("abort", () => reject(new Error("aborted"))); })));
    const result = googleReadJson("https://searchconsole.googleapis.com/", "test-only-token");
    const assertion = expect(result).rejects.toThrow("google_read_timeout");
    await vi.advanceTimersByTimeAsync(12_000); await assertion;
  });
  it("uses 13 complete days without an invented GAQL enum", () => {
    expect(completeGoogleDateRange(13, 30, new Date("2026-12-01T02:25:00Z"))).toEqual({ startDate: "2026-11-18", endDate: "2026-11-30" });
    expect(() => completeGoogleDateRange(NaN)).toThrow("google_report_days_invalid");
  });
  it("distinguishes missing or malformed metrics from observed zero", () => {
    expect(observedNumber(undefined)).toBeNull(); expect(observedNumber("invalid")).toBeNull(); expect(observedNumber(false)).toBeNull(); expect(observedNumber("0")).toBe(0);
  });
});