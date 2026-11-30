import { describe, expect, test } from "vitest";
import { evaluateBuildBudget } from "../../src/services/c16-performance-budget";

describe("C16 build performance budget", () => {
  test("measures compressed server and public payloads independently", () => {
    const result = evaluateBuildBudget([
      { path: ".output/server/index.mjs", bytes: 20_000_000, gzipBytes: 5_000_000 },
      { path: ".output/public/assets/index.js", bytes: 18_000_000, gzipBytes: 400_000 },
      { path: ".output/public/uploads/manual.pdf", bytes: 2_000_000, gzipBytes: 1_900_000 },
    ], { serverRoot: ".output/server", publicRoot: ".output/public" });

    expect(result.serverGzipBytes).toBe(5_000_000);
    expect(result.publicGzipBytes).toBe(2_300_000);
    expect(result.largestClientChunkGzipBytes).toBe(400_000);
    expect(result.violations).toEqual([]);
  });

  test("fails when one deployment target or a single client chunk exceeds its budget", () => {
    const result = evaluateBuildBudget([
      { path: ".output/server/index.mjs", bytes: 30_000_000, gzipBytes: 13_000_000 },
      { path: ".output/public/assets/large.js", bytes: 2_000_000, gzipBytes: 600_000 },
      { path: ".output/public/uploads/large.pdf", bytes: 20_000_000, gzipBytes: 13_000_000 },
    ], { serverRoot: ".output/server", publicRoot: ".output/public" });

    expect(result.violations).toContain("server gzip budget exceeded");
    expect(result.violations).toContain("public gzip budget exceeded");
    expect(result.violations).toContain("client JavaScript chunk gzip budget exceeded");
  });
});
