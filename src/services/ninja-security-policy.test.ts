import { describe, expect, it } from "vitest";
import { ninjaSecurityPolicy, securityReady, type SecurityCheck } from "./ninja-security-policy";

describe("NINJA security readiness", () => {
  it("does not claim production readiness while required controls are unconfigured", () => {
    expect(securityReady()).toBe(false);
  });

  it("becomes ready only when every control is ready", () => {
    const checks: SecurityCheck[] = ninjaSecurityPolicy.map((check) => ({ ...check, status: "READY" }));
    expect(securityReady(checks)).toBe(true);
  });
});
