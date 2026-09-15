import { describe, expect, it } from "vitest";
import { ninjaSecurityPolicy, securityReady, type SecurityCheck } from "./ninja-security-policy";

describe("NINJA security readiness", () => {
  it("keeps production blocked while infrastructure controls require configuration", () => {
    expect(securityReady()).toBe(false);
    expect(ninjaSecurityPolicy.some((check) => check.status === "REQUIRES_CONFIGURATION")).toBe(true);
  });

  it("recognizes a fully verified control inventory", () => {
    const ready: SecurityCheck[] = ninjaSecurityPolicy.map((check) => ({ ...check, status: "READY" }));
    expect(securityReady(ready)).toBe(true);
  });

  it("contains explicit gates for browser-origin and abuse protections", () => {
    expect(ninjaSecurityPolicy.map((check) => check.id)).toEqual(expect.arrayContaining(["csrf", "payload-limits"]));
  });
});
