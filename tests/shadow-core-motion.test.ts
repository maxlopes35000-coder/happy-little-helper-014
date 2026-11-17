import { describe, expect, it } from "vitest";
import { advanceCoreAngle, coreMotion, coreScroll } from "../src/cenas/shadow-core-motion";
describe("Shadow Core presentation motion", () => {
  it("state changes never recalculate accumulated rotation or jump backwards", () => {
    const thinking = advanceCoreAngle(100, 0.05, "thinking");
    const idle = advanceCoreAngle(thinking, 0.05, "idle");
    expect(thinking).toBeCloseTo(100.0136);
    expect(idle).toBeCloseTo(100.0216);
    expect(advanceCoreAngle(idle, 0, "speaking")).toBe(idle);
  });
  it("scroll approaches the core without taking control of the page", () => {
    expect(coreScroll(500, 2000, 1000)).toBe(0.5);
    expect(coreScroll(10, 500, 1000)).toBe(0);
    expect(coreMotion(0, 1, "idle").cameraZ).toBe(8);
    expect(coreMotion(0, 0, "idle").cameraZ).toBe(10.8);
  });
  it("thinking accelerates independent rotation", () => {
    expect(coreMotion(10, 0, "thinking").ringAngle).toBeGreaterThan(coreMotion(10, 0, "idle").ringAngle);
  });
  it("listening pulses, idle moves and fragments separate", () => {
    expect(coreMotion(0, 0, "listening").energy).toBeGreaterThan(coreMotion(0, 0, "idle").energy);
    expect(coreMotion(10, 0, "idle").ringAngle).not.toBe(coreMotion(0, 0, "idle").ringAngle);
    expect(coreMotion(0, 1, "idle").separation).toBeGreaterThan(coreMotion(0, 0, "idle").separation);
  });
  it("Phantom is transient rather than permanently covering the screen", () => {
    expect(coreMotion(27, 0, "idle").phantom).toBe(1);
    expect(coreMotion(0, 0, "idle").phantom).toBe(0);
    expect(coreMotion(31, 0, "idle").phantom).toBe(0);
  });
});