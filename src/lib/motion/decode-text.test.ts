import { describe, expect, it } from "vitest";
import { decodeFrame } from "./decode-text";
describe("decodeFrame", () => {
  it("ends on the exact real text", () => { expect(decodeFrame("Visão Geral", 1, 3)).toBe("Visão Geral"); });
  it("keeps length and spaces while scrambling", () => {
    const f = decodeFrame("Radar Global", 0, 1);
    expect(f).toHaveLength(12); expect(f[5]).toBe(" "); expect(f).not.toBe("Radar Global");
  });
  it("bad progress shows the real text", () => { expect(decodeFrame("Oi", NaN, 0)).toBe("Oi"); });
});
