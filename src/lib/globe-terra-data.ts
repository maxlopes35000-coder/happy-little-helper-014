/**
 * A3 — prepares the props of the future <GlobeTerraReal /> from data the Radar already loads
 * (radar_globe_points + offers through buildGlobePoints, pulses from Realtime-refreshed rows, running collections).
 * No new query for points: the globe keeps the same 20-minute cache and Realtime invalidation.
 */
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import type { CountryRef, GlobePoint } from "@/services/radar/globe-points";
import { pulsosFromKeys, toTerraPontos, type TerraArco, type TerraPonto } from "@/services/radar/globe-terra";
import { loadPaisFeatures } from "@/lib/globe-terra-assets";

export type GlobeTerraData = {
  pontos: TerraPonto[];
  arcos: TerraArco[];
  /** Why there are no arcs (shown on screen instead of a fake animation). */
  arcosMotivo: string | null;
  pulsos: string[];
  varrendo: boolean;
  demo: boolean;
};

export function useGlobeTerraData(input: { points: GlobePoint[]; pulseKeys: Set<string>; runningCollections: number; demo: boolean; now: Date }): GlobeTerraData {
  const { points, pulseKeys, runningCollections, demo, now } = input;
  return useMemo(() => {
    const pontos = toTerraPontos(points, now);
    return {
      pontos,
      // The checkout records the buyer country, but the business has no "base country" yet — no destination, no arc.
      arcos: [],
      arcosMotivo: demo ? "Modo Demonstração: sem arcos." : "Arcos de venda aparecem quando houver venda paga com país do comprador e o país-base do negócio estiver definido (planejado).",
      pulsos: demo ? [] : pulsosFromKeys(points, pulseKeys),
      varrendo: !demo && runningCollections > 0,
      demo,
    };
  }, [points, pulseKeys, runningCollections, demo, now]);
}

/** Country borders, loaded only when the globe tab asks for them (enabled=true). */
export function usePaisFeatures(countries: Array<CountryRef & { iso_num?: string | null }> | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ["radar", "pais-features", countries?.length ?? 0],
    enabled: enabled && Boolean(countries?.length),
    staleTime: Infinity, gcTime: 30 * 60_000,
    queryFn: () => loadPaisFeatures(countries ?? []),
  });
}
