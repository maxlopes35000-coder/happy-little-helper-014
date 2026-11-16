import { describe, expect, it } from "vitest";
import { EMBLEMAS, emblemaDe, ancoraLinha } from "./emblemas";
describe("emblemas D5", () => {
  it("8 seções, formas diferentes, visão sem emblema", () => {
    const f = Object.values(EMBLEMAS).map((e) => e.forma);
    expect(f).toHaveLength(8); expect(new Set(f).size).toBe(8); expect(emblemaDe("visao")).toBeNull(); expect(emblemaDe("radar")).toBe("radar");
  });
  it("linha liga o centro ao lado interno do painel", () => {
    expect(ancoraLinha({ left: 20, top: 100, width: 300, height: 200 }, { width: 1000, height: 800 })).toEqual({ x1: 500, y1: 400, x2: 320, y2: 284 });
    expect(ancoraLinha({ left: 680, top: 300, width: 300, height: 200 }, { width: 1000, height: 800 }).x2).toBe(680);
  });
});
