/** Pure grouping + ranking of globe points by country (used by the capture desk; tested). */
import type { GlobePoint, LayerId } from "@/services/radar/globe-points";

export type CountryGroup = {
  iso2: string; name: string; points: GlobePoint[]; layers: Set<LayerId>; signals: number;
  bestScore: number | null; freshestMin: number | null; up: number; attention: number; demo: boolean;
};

const ageMin = (iso: string | null, now: Date) => (iso ? Math.max(0, (now.getTime() - new Date(iso).getTime()) / 60_000) : null);

/** Pure grouping + ranking (exported for tests). */
export function groupByCountry(points: GlobePoint[], now: Date): CountryGroup[] {
  const map = new Map<string, CountryGroup>();
  for (const p of points) {
    const g = map.get(p.iso2) ?? { iso2: p.iso2, name: p.name, points: [], layers: new Set<LayerId>(), signals: 0, bestScore: null, freshestMin: null, up: 0, attention: 0, demo: p.demo };
    g.points.push(p); g.layers.add(p.layer); g.signals += p.count || 1;
    if (p.maxScore != null) g.bestScore = Math.max(g.bestScore ?? 0, p.maxScore);
    const a = ageMin(p.lastCollectedAt, now); if (a != null) g.freshestMin = g.freshestMin == null ? a : Math.min(g.freshestMin, a);
    if (p.trend === "alta") g.up += 1;
    if (p.color === "ambar") g.attention += 1;
    map.set(p.iso2, g);
  }
  const rank = (g: CountryGroup) => (g.bestScore ?? 0) * 2 + g.up * 15 + g.layers.size * 8 + Math.min(g.signals, 50) + (g.freshestMin != null && g.freshestMin < 60 ? 20 : 0);
  return [...map.values()].sort((a, b) => rank(b) - rank(a) || a.name.localeCompare(b.name));
}
