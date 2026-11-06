import { describe, expect, it } from "vitest";
import { isPromaxPose, pickPose, POSE_EYES, POSE_MS, PROMAX_POSES } from "./promax-poses";

describe("PROMAX poses", () => {
  it("has the 17 reference poses besides the guard stance", () => {
    expect(PROMAX_POSES).toHaveLength(17);
    for (const p of PROMAX_POSES) {
      expect(POSE_EYES[p]).toBeDefined();
      expect(POSE_MS[p]).toBeGreaterThan(0);
    }
  });

  it("never repeats the previous pose", () => {
    for (let i = 0; i < 50; i++) expect(pickPose(i / 50, "acenar")).not.toBe("acenar");
  });

  it("clamps bad random input to a valid pose", () => {
    expect(isPromaxPose(pickPose(Number.NaN))).toBe(true);
    expect(isPromaxPose(pickPose(1))).toBe(true);
    expect(isPromaxPose("idle")).toBe(false);
  });
});
