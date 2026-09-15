import { describe, expect, it } from "vitest";
import { getReleaseSummary } from "./ninja-release-status";

describe("release status", () => {
  it("never reports production readiness while gates are blocked", () => {
    expect(getReleaseSummary().ready).toBe(false);
    expect(getReleaseSummary().blocked).toBeGreaterThan(0);
  });
});
