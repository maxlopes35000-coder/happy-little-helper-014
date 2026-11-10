import { describe, expect, it } from "vitest";
import { firstFailure, micSteps } from "./mic-test";
const base = { supported: true, inIframe: false, secure: true, permission: "granted" as const, peakLevel: 0.3, bytes: 5000, transcript: "oi", transcribeError: null };
describe("micSteps", () => {
  it("iframe blocks the mic", () => { expect(firstFailure(micSteps({ ...base, inIframe: true }))?.id).toBe("local"); });
  it("silent mic is reported even if recording has bytes", () => { expect(firstFailure(micSteps({ ...base, peakLevel: 0.01 }))?.id).toBe("som"); });
  it("all good has no failure", () => { expect(firstFailure(micSteps(base))).toBeNull(); });
});
