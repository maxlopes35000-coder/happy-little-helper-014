import { describe, expect, it } from "vitest";
import { scrollCamera, sectionEnv } from "./section-environments";
describe("section environments", () => {
  it("gives radar a grid and unknown sections the hangar", () => {
    expect(sectionEnv("radar").kind).toBe("grade");
    expect(sectionEnv("xyz").kind).toBe("hangar");
    expect(sectionEnv(undefined).kind).toBe("hangar");
  });
  it("camera moves with scroll and clamps", () => {
    expect(scrollCamera(0)).toEqual({ orbit: 0, height: 0.7, zoom: 1 });
    expect(scrollCamera(1).orbit).toBeCloseTo(0.6);
    expect(scrollCamera(5)).toEqual(scrollCamera(1));
    expect(scrollCamera(NaN)).toEqual(scrollCamera(0));
  });
});
