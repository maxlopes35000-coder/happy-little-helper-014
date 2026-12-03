/**
 * Ad Library references (B3). Pure helpers shared by the browser and the server.
 * Rule: we only keep links to the public Meta Ad Library and NINJA's structural reading
 * (triggers, offer, format). Third-party copy or files are never stored or reused.
 */
import { buildStructuredAdAnalysis } from "./meta-ad-library-intelligence";
import { classifyAdIntoCreativeFormat } from "./creative-offer-engine";

export const PUBLIC_AD_LIBRARY_BASE = "https://www.facebook.com/ads/library/";

export function publicAdLibraryUrl(libraryId: string): string {
  return `${PUBLIC_AD_LIBRARY_BASE}?id=${encodeURIComponent(libraryId)}`;
}

const ALLOWED_HOSTS = new Set(["facebook.com", "www.facebook.com", "m.facebook.com", "web.facebook.com"]);

/** Accepts a public Ad Library link (…/ads/library/?id=123) or a bare numeric ID. Anything else is rejected. */
export function parseAdLibraryReference(input: string): { libraryId: string; libraryUrl: string } | null {
  const value = input.trim();
  if (/^[0-9]{5,25}$/.test(value)) return { libraryId: value, libraryUrl: publicAdLibraryUrl(value) };
  let url: URL;
  try { url = new URL(value); } catch { return null; }
  if (url.protocol !== "https:" || !ALLOWED_HOSTS.has(url.hostname.toLowerCase())) return null;
  if (!url.pathname.replace(/\/+$/, "").endsWith("/ads/library")) return null;
  const id = url.searchParams.get("id") ?? "";
  if (!/^[0-9]{5,25}$/.test(id)) return null;
  return { libraryId: id, libraryUrl: publicAdLibraryUrl(id) };
}

export type ModelingStructure = {
  gatilhos: string[];
  formatoCriativo: string;
  estruturaOferta: string;
  entrega: string;
  formato20Id?: string;
  formato20Nome?: string;
};

/**
 * Reads the structure of an ad from text the user observed. The text is only analysed here,
 * in memory; only the resulting structure leaves this function.
 */
export function analyzeObservedAd(input: { observedText: string; format?: string; platforms?: string[] }): ModelingStructure {
  const analysis = buildStructuredAdAnalysis({
    creativeBodies: input.observedText.trim() ? [input.observedText] : [],
    captions: [],
    platforms: input.platforms ?? [],
  });
  const triggers = analysis.gatilhos.filter((g): g is string => typeof g === "string");
  const classified = classifyAdIntoCreativeFormat({
    observedText: input.observedText,
    ...(input.format ? { formatHint: input.format } : {}),
    triggers,
  });
  return {
    gatilhos: triggers,
    formatoCriativo: input.format?.trim() || analysis.formatoCriativo,
    estruturaOferta: analysis.estruturaOferta,
    entrega: analysis.entrega,
    formato20Id: classified.formatId,
    formato20Nome: classified.formatName,
  };
}

export type ModelingBrief = ModelingStructure & { referencia: string };

/** Brief sent to the Editor: structure only, plus a short reference label. Never contains third-party copy. */
export function buildModelingBrief(reference: { libraryId?: string | null; pageName?: string | null }, structure: ModelingStructure): ModelingBrief {
  const label = reference.libraryId ? `Meta Ad Library #${reference.libraryId}` : "Referência importada";
  const page = reference.pageName ? ` · ${reference.pageName.slice(0, 60)}` : "";
  return {
    referencia: `${label}${page}`,
    gatilhos: structure.gatilhos.slice(0, 6).map((g) => g.slice(0, 40)),
    formatoCriativo: structure.formatoCriativo.slice(0, 120),
    estruturaOferta: structure.estruturaOferta.slice(0, 160),
    entrega: structure.entrega.slice(0, 120),
  };
}

export function parseModelingBrief(raw: unknown): ModelingBrief | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const v = raw as Record<string, unknown>;
  const str = (x: unknown, max: number) => (typeof x === "string" ? x.slice(0, max) : "");
  const gatilhos = Array.isArray(v.gatilhos) ? v.gatilhos.filter((g): g is string => typeof g === "string").slice(0, 6).map((g) => g.slice(0, 40)) : [];
  const referencia = str(v.referencia, 120);
  if (!referencia) return undefined;
  return { referencia, gatilhos, formatoCriativo: str(v.formatoCriativo, 120), estruturaOferta: str(v.estruturaOferta, 160), entrega: str(v.entrega, 120) };
}

export type SaturationRange = { healthyMin: number; healthyMax: number };
export const DEFAULT_SATURATION_RANGE: SaturationRange = { healthyMin: 20, healthyMax: 60 };

export function clampSaturationRange(min: unknown, max: unknown): SaturationRange {
  const lo = Math.min(500, Math.max(1, Math.floor(Number(min) || DEFAULT_SATURATION_RANGE.healthyMin)));
  const hi = Math.min(1000, Math.max(lo, Math.floor(Number(max) || DEFAULT_SATURATION_RANGE.healthyMax)));
  return { healthyMin: lo, healthyMax: hi };
}

const LONGEVITY_RANK: Record<string, number> = { "LONGA DURAÇÃO": 3, "EM TRAÇÃO": 2, "NOVA": 1, "SEM DATA": 0 };
export function longevityRank(label: string): number {
  return LONGEVITY_RANK[label] ?? 0;
}
