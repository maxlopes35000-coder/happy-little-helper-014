/**
 * Radar offers — CSV/JSON import and manual entry (pure).
 * Every imported/manual row is stamped MANUAL: it never pretends to be collected by an official source.
 * Rows that fail validation are reported by line with a plain-Portuguese reason; nothing is guessed or filled.
 */
import type { Trend } from "./globe-points";

export const MAX_IMPORT_ROWS = 500;

export type OfferInput = {
  name: string;
  countryCode: string;
  offerType: "infoproduto" | "fisico";
  category: string | null;
  trend: Trend | null;
  sourceUrl: string | null;
};

export type ImportError = { line: number; message: string };
export type ImportResult = { rows: OfferInput[]; errors: ImportError[] };

const TYPE_ALIASES: Record<string, OfferInput["offerType"]> = {
  infoproduto: "infoproduto", info: "infoproduto", digital: "infoproduto", curso: "infoproduto", ebook: "infoproduto",
  fisico: "fisico", "físico": "fisico", physical: "fisico", produto: "fisico", "produto fisico": "fisico", "produto físico": "fisico",
};
const TREND_ALIASES: Record<string, Trend> = {
  alta: "alta", "em alta": "alta", subindo: "alta", up: "alta",
  estavel: "estavel", "estável": "estavel", stable: "estavel",
  baixa: "baixa", "em baixa": "baixa", caindo: "baixa", down: "baixa",
};

const norm = (v: unknown) => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
const lower = (v: unknown) => norm(v).toLowerCase();

/** Validates one raw row (keys in Portuguese or English). Returns the clean offer or the reason it was refused. */
export function validateOfferRow(raw: Record<string, unknown>): { ok: true; row: OfferInput } | { ok: false; message: string } {
  const name = norm(raw.nome ?? raw.name ?? raw.oferta);
  if (name.length < 2 || name.length > 160) return { ok: false, message: "Nome da oferta ausente ou longo demais (2 a 160 letras)." };
  const country = norm(raw.pais ?? raw["país"] ?? raw.country ?? raw.country_code).toUpperCase();
  if (!/^[A-Z]{2}$/.test(country)) return { ok: false, message: "País precisa ser o código de 2 letras (ex.: BR, US, PT)." };
  const typeRaw = lower(raw.tipo ?? raw.type ?? raw.offer_type);
  const offerType = TYPE_ALIASES[typeRaw];
  if (!offerType) return { ok: false, message: "Tipo precisa ser \"infoproduto\" ou \"fisico\"." };
  const categoryRaw = norm(raw.categoria ?? raw.category ?? raw.nicho);
  if (categoryRaw.length > 60) return { ok: false, message: "Categoria longa demais (até 60 letras)." };
  const trendRaw = lower(raw.tendencia ?? raw["tendência"] ?? raw.trend);
  const trend = trendRaw ? TREND_ALIASES[trendRaw] ?? null : null;
  if (trendRaw && !trend) return { ok: false, message: "Tendência precisa ser alta, estável ou baixa (ou ficar vazia)." };
  const url = norm(raw.link ?? raw.url ?? raw.source_url);
  if (url && !/^https:\/\/[^\s]{4,490}$/i.test(url)) return { ok: false, message: "Link precisa começar com https://." };
  return { ok: true, row: { name, countryCode: country, offerType, category: categoryRaw || null, trend, sourceUrl: url || null } };
}

/** Minimal CSV reader: comma or semicolon, double quotes for fields with separators. First line = headers. */
export function parseCsv(text: string): Record<string, string>[] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n").filter((l) => l.trim().length);
  if (!lines.length) return [];
  const sep = (lines[0]!.match(/;/g)?.length ?? 0) > (lines[0]!.match(/,/g)?.length ?? 0) ? ";" : ",";
  const split = (line: string) => {
    const out: string[] = []; let cur = ""; let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]!;
      if (quoted) {
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') quoted = false;
        else cur += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === sep) { out.push(cur); cur = ""; }
      else cur += ch;
    }
    out.push(cur);
    return out.map((v) => v.trim());
  };
  const headers = split(lines[0]!).map((h) => h.toLowerCase());
  return lines.slice(1).map((line) => {
    const cells = split(line);
    return Object.fromEntries(headers.map((h, i) => [h, cells[i] ?? ""]));
  });
}

/** Accepts CSV text or a JSON array of objects. Line numbers count the header as line 1 (CSV) or item 1 (JSON). */
export function parseOfferImport(text: string): ImportResult {
  const trimmed = text.trim();
  if (!trimmed) return { rows: [], errors: [{ line: 0, message: "O arquivo está vazio." }] };
  let raws: Record<string, unknown>[];
  let offset: number;
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      raws = arr.map((v) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {}));
      offset = 1;
    } catch {
      return { rows: [], errors: [{ line: 0, message: "JSON inválido. Confira vírgulas e aspas." }] };
    }
  } else {
    raws = parseCsv(trimmed);
    offset = 2;
  }
  if (raws.length > MAX_IMPORT_ROWS) return { rows: [], errors: [{ line: 0, message: `No máximo ${MAX_IMPORT_ROWS} ofertas por arquivo (este tem ${raws.length}).` }] };
  const rows: OfferInput[] = [];
  const errors: ImportError[] = [];
  const seen = new Set<string>();
  raws.forEach((raw, i) => {
    const r = validateOfferRow(raw);
    if (!r.ok) { errors.push({ line: i + offset, message: r.message }); return; }
    const key = offerKey(r.row);
    if (seen.has(key)) { errors.push({ line: i + offset, message: "Repetida no mesmo arquivo (mesmo nome e país)." }); return; }
    seen.add(key);
    rows.push(r.row);
  });
  return { rows, errors };
}

/** Stable key so re-importing the same offer updates it instead of duplicating. */
export function offerKey(row: Pick<OfferInput, "name" | "countryCode">): string {
  const slug = row.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
  return `manual:${row.countryCode}:${slug}`;
}

/** market_radar_offers.trend stores "EM ALTA" | "ESTÁVEL" | "EM BAIXA". */
export const TREND_TO_DB: Record<Trend, "EM ALTA" | "ESTÁVEL" | "EM BAIXA"> = { alta: "EM ALTA", estavel: "ESTÁVEL", baixa: "EM BAIXA" };

export function trendFromDb(value: string | null | undefined): Trend | null {
  const v = (value ?? "").toUpperCase();
  if (v === "EM ALTA" || v === "ALTA") return "alta";
  if (v === "EM BAIXA" || v === "BAIXA") return "baixa";
  if (v === "ESTÁVEL" || v === "ESTAVEL") return "estavel";
  return null;
}

export const IMPORT_TEMPLATE_CSV = "nome;pais;tipo;categoria;tendencia;link\nCurso de confeitaria;BR;infoproduto;culinária;alta;https://exemplo.com/oferta\nFone sem fio;MX;fisico;eletrônicos;estável;";
