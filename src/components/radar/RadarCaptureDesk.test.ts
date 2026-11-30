import { describe, it, expect } from "vitest";
import { groupByCountry } from "./RadarCaptureDesk";
const base = { lat: 0, lng: 0, size: 1, brightness: 1, label: "", cadenceMinutes: 60, sources: [], nextDate: null, demo: false } as const;
describe("groupByCountry", () => {
  it("agrupa por país e ranqueia pela nota real", () => {
    const now = new Date("2026-11-10T12:00:00Z");
    const g = groupByCountry([
      { ...base, key: "a", layer: "ofertas", iso2: "BR", name: "Brasil", color: "verde", count: 2, lastCollectedAt: "2026-11-10T11:50:00Z", trend: "alta", maxScore: 80 },
      { ...base, key: "b", layer: "datas", iso2: "BR", name: "Brasil", color: "ambar", count: 1, lastCollectedAt: null, trend: null, maxScore: null },
      { ...base, key: "c", layer: "ofertas", iso2: "US", name: "EUA", color: "prata", count: 1, lastCollectedAt: null, trend: null, maxScore: 10 },
    ] as Parameters<typeof groupByCountry>[0], now);
    expect(g.map((x) => x.iso2)).toEqual(["BR", "US"]);
    expect(g[0]!.signals).toBe(3);
    expect(Math.round(g[0]!.freshestMin!)).toBe(10);
    expect(g[1]!.freshestMin).toBeNull();
  });
});
