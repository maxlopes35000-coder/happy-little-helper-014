import { describe, expect, it } from "vitest";
import { googleSyncInput } from "./google-sync-input";
const identity = { connectionId: "00000000-0000-4000-8000-000000000001", projectId: "00000000-0000-4000-8000-000000000002" };
describe("Google sync validation", () => {
  it("accepts discovery without guessing a property", () => {
    expect(googleSyncInput.parse({ ...identity, provider: "google-analytics", discover: true })).toEqual({ ...identity, provider: "google-analytics", discover: true });
  });
  it("rejects arbitrary providers, noninteger windows and unbounded cursors", () => {
    expect(googleSyncInput.safeParse({ ...identity, provider: "unknown" }).success).toBe(false);
    expect(googleSyncInput.safeParse({ ...identity, provider: "google-ads", days: 2.5 }).success).toBe(false);
    expect(googleSyncInput.safeParse({ ...identity, provider: "search-console", startRow: 50_001 }).success).toBe(false);
  });
  it("rejects caller-supplied token and malformed project", () => {
    expect(googleSyncInput.safeParse({ ...identity, provider: "google-ads", accessToken: "not-accepted" }).success).toBe(false);
    expect(googleSyncInput.safeParse({ ...identity, provider: "google-ads", projectId: "other" }).success).toBe(false);
  });
});