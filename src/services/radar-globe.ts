/**
 * Radar globe helpers (pure). Positions are approximate country centroids used only to place a marker;
 * a country with an index but no known position is never dropped — it is listed and counted as "sem posição".
 */
import type { GeoDemandPoint } from "./global-intelligence/geo-demand-index";
import { heatBand, type HeatBand } from "./radar-overview";

export const HEAT_LABEL: Record<HeatBand, string> = { muito_quente: "Muito quente", quente: "Quente", morno: "Morno", frio: "Frio" };

/** Approximate geographic centroids [lat, lon]. */
export const CENTROIDS: Record<string, [number, number]> = {
  BR: [-10, -52], PT: [39.5, -8], US: [38, -97], CA: [56, -106], MX: [23, -102], ES: [40, -4], FR: [46, 2], DE: [51, 10],
  GB: [55, -3], AR: [-34, -64], CL: [-30, -71], CO: [4, -73], PE: [-10, -76], IT: [42.8, 12.8], NL: [52.1, 5.3], AU: [-25, 134],
  IN: [22, 79], JP: [36, 138], ZA: [-29, 24], NG: [9, 8], AO: [-12.5, 18.5], MZ: [-18, 35], IE: [53, -8], BE: [50.8, 4.5],
  UY: [-33, -56], PY: [-23, -58], BO: [-17, -65], EC: [-2, -78], VE: [7, -66], CR: [10, -84], PA: [9, -80], GT: [15.5, -90.3],
  DO: [19, -70.7], PR: [18.2, -66.5], CH: [46.8, 8.2], AT: [47.5, 14.5], PL: [52, 19], SE: [62, 15], NO: [62, 10], DK: [56, 10],
  FI: [64, 26], CZ: [49.8, 15.5], RO: [46, 25], GR: [39, 22], TR: [39, 35], IL: [31.5, 34.8], AE: [24, 54], SA: [24, 45],
  EG: [27, 30], MA: [32, -6], KE: [0, 38], GH: [8, -1.2], CV: [16, -24], CN: [35, 105], KR: [36.5, 128], ID: [-2, 118],
  PH: [12, 122], TH: [15, 101], VN: [16, 107], MY: [4, 102], SG: [1.35, 103.8], NZ: [-41, 174], RU: [60, 100], UA: [49, 32],
};

export function hasPosition(countryCode: string): boolean {
  return Boolean(CENTROIDS[countryCode.toUpperCase()]);
}

export type GlobeCountry = GeoDemandPoint & { band: HeatBand; placed: boolean };

export type GlobeFilter = { band?: HeatBand | "todas"; source?: string | "todas" };

export function toGlobeCountries(points: GeoDemandPoint[]): GlobeCountry[] {
  return points
    .map((p) => ({ ...p, countryCode: p.countryCode.toUpperCase(), band: heatBand(p.intensity), placed: hasPosition(p.countryCode) }))
    .sort((a, b) => b.intensity - a.intensity || a.countryCode.localeCompare(b.countryCode));
}

export function filterGlobeCountries(list: GlobeCountry[], filter: GlobeFilter): GlobeCountry[] {
  return list.filter((c) =>
    (!filter.band || filter.band === "todas" || c.band === filter.band) &&
    (!filter.source || filter.source === "todas" || c.sources.includes(filter.source)),
  );
}

export function sourcesIn(list: GlobeCountry[]): string[] {
  return [...new Set(list.flatMap((c) => c.sources))].sort();
}

export function countUnplaced(list: GlobeCountry[]): number {
  return list.filter((c) => !c.placed).length;
}

let displayNames: Intl.DisplayNames | null | undefined;

/** Country name in Portuguese; falls back to the code itself when the runtime has no name for it. */
export function countryName(code: string): string {
  if (displayNames === undefined) {
    try { displayNames = new Intl.DisplayNames(["pt-BR"], { type: "region" }); } catch { displayNames = null; }
  }
  try { return displayNames?.of(code.toUpperCase()) ?? code.toUpperCase(); } catch { return code.toUpperCase(); }
}
