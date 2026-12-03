/**
 * A3 — browser-only loaders for the real-Earth globe. Everything here is loaded lazily: call these only when the
 * globe tab opens. Textures come from /public/texturas; borders from world-atlas (110m) + topojson-client.
 * A failed texture never breaks the globe: the component falls back to a painted Earth.
 */
import { GLOBE_TEXTURE_PATHS, buildPaisFeatures, type AtlasFeature, type PaisFeature } from "@/services/radar/globe-terra";
import type { CountryRef } from "@/services/radar/globe-points";
type AtlasTopology = Parameters<typeof import("topojson-client").feature>[0] & { objects: { countries: Parameters<typeof import("topojson-client").feature>[1] } };

export type TextureKey = keyof typeof GLOBE_TEXTURE_PATHS;
export type LoadedTextures = { dia: string | null; noite: string | null; agua: string | null; failed: TextureKey[] };

function loadImage(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(url);
    img.onerror = () => reject(new Error(`Falha ao carregar ${url}`));
    img.src = url;
  });
}

/** Loads the three images in parallel; each one may fail on its own. */
export async function loadGlobeTextures(paths: Record<TextureKey, string> = GLOBE_TEXTURE_PATHS): Promise<LoadedTextures> {
  const keys = Object.keys(paths) as TextureKey[];
  const results = await Promise.allSettled(keys.map((k) => loadImage(paths[k])));
  const out: LoadedTextures = { dia: null, noite: null, agua: null, failed: [] };
  results.forEach((r, i) => {
    const k = keys[i]!;
    if (r.status === "fulfilled") out[k] = r.value; else out.failed.push(k);
  });
  return out;
}

/** Country shapes joined with the platform countries (Portuguese names via radar_countries.iso_num). */
export async function loadPaisFeatures(countries: Array<CountryRef & { iso_num?: string | null }>): Promise<{ features: PaisFeature[]; unmatched: string[] }> {
  const [{ feature }, topoMod] = await Promise.all([import("topojson-client"), import("world-atlas/countries-110m.json")]);
  const topo = ((topoMod as { default?: unknown }).default ?? topoMod) as AtlasTopology;
  const fc = feature(topo, topo.objects.countries) as unknown as { features: AtlasFeature[] };
  return buildPaisFeatures(fc.features, countries);
}
