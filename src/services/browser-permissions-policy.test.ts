import { expect, it } from "vitest";
import { BROWSER_PERMISSIONS_POLICY } from "./browser-permissions-policy";
it("allows real same-origin microphone while denying unrelated camera/location", () => {
  expect(BROWSER_PERMISSIONS_POLICY).toBe("camera=(), microphone=(self), geolocation=()");
});