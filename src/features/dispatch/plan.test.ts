import { describe, expect, it } from "vitest";
import { dispatchBudget, nextBatchSize, shouldContinue } from "./plan";

describe("dispatch budget", () => {
  it("sends at most the campaign cap", () => {
    expect(dispatchBudget(500, 200)).toBe(200);
  });

  it("never exceeds the queued amount", () => {
    expect(dispatchBudget(40, 200)).toBe(40);
  });

  it("treats invalid or negative numbers as zero", () => {
    expect(dispatchBudget(Number.NaN, 200)).toBe(0);
    expect(dispatchBudget(-5, -1)).toBe(0);
    expect(dispatchBudget(10, Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe("next batch size", () => {
  it("uses the default batch when there is room", () => {
    expect(nextBatchSize(0, 200)).toBe(25);
  });

  it("shrinks to the remaining budget on the last batch", () => {
    expect(nextBatchSize(190, 200)).toBe(10);
  });

  it("returns zero when the budget is spent", () => {
    expect(nextBatchSize(200, 200)).toBe(0);
  });
});

describe("loop control", () => {
  it("continues while there is budget and the last batch did work", () => {
    expect(shouldContinue(25, 200, 25)).toBe(true);
  });

  it("stops when the last batch processed nothing", () => {
    expect(shouldContinue(25, 200, 0)).toBe(false);
  });

  it("stops when the budget is spent", () => {
    expect(shouldContinue(200, 200, 25)).toBe(false);
  });
});
