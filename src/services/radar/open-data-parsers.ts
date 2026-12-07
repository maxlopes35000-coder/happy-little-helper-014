import type { SignalRow } from "./collectors";

export type IbgeSidraIndicator = {
  tableId: string;
  variableId: string;
  label: string;
  unit: string;
};

export type BcbSgsIndicator = {
  seriesId: number;
  label: string;
  unit: string;
};

function parseBrazilianNumber(input: unknown): number | null {
  if (typeof input !== "string" && typeof input !== "number") return null;
  const raw = String(input).trim();
  if (!raw || /^(?:-|\.\.\.?|x|n\/a)$/i.test(raw)) return null;
  const normalized = raw.includes(",")
    ? raw.replace(/\./g, "").replace(",", ".")
    : raw;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

function safeSegment(value: string): string {
  return encodeURIComponent(value.trim());
}

/** SIDRA parser: accepts only the explicitly requested national aggregate (D1C=1 / Brasil). */
export function parseIbgeSidra(
  input: unknown,
  indicator: IbgeSidraIndicator,
  collectedAt: string,
  period: string,
): SignalRow[] {
  if (!Array.isArray(input)) return [];
  const rows = input.filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === "object" && !Array.isArray(row));
  const dataRows = rows.filter((row) => {
    const geoCode = String(row.D1C ?? "").trim();
    const geoName = String(row.D1N ?? "").trim().toLocaleLowerCase("pt-BR");
    return geoCode === "1" || geoName === "brasil";
  });
  return dataRows.flatMap((row) => {
    const value = parseBrazilianNumber(row.V);
    if (value === null) return [];
    const referencePeriod = String(row.D3N ?? row.D3C ?? period).trim();
    if (!referencePeriod) return [];
    const sourceUrl = `https://apisidra.ibge.gov.br/values/t/${safeSegment(indicator.tableId)}/n1/all/v/${safeSegment(indicator.variableId)}/p/${safeSegment(period)}`;
    return [{
      signal_type: "contexto",
      country_code: "BR",
      category: `ibge-sidra:${indicator.tableId}:${indicator.variableId}`,
      term: indicator.label,
      trend: null,
      value,
      unit: indicator.unit,
      window_label: referencePeriod,
      collected_at: collectedAt,
      confidence: "alta",
      methodology: `IBGE/SIDRA, tabela ${indicator.tableId}, variável ${indicator.variableId}; agregado nacional Brasil; período de referência ${referencePeriod}. Indicador macroeconômico, não mede demanda ou vendas de um produto.`,
      source_type: "observado",
      source_url: sourceUrl,
      natural_key: `ibge-sidra:${indicator.tableId}:${indicator.variableId}:${String(row.D3C ?? period)}`,
    } satisfies SignalRow];
  });
}

/** Converts the BCB SGS dd/MM/yyyy date to an ISO calendar date without local-time drift. */
function parseBcbDate(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(input.trim());
  if (!match) return null;
  const [, day, month, year] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (date.getUTCFullYear() !== Number(year) || date.getUTCMonth() !== Number(month) - 1 || date.getUTCDate() !== Number(day)) return null;
  return `${year}-${month}-${day}`;
}

export function parseBcbSgs(
  input: unknown,
  indicator: BcbSgsIndicator,
  collectedAt: string,
  sourceUrl?: string,
): SignalRow[] {
  if (!Array.isArray(input)) return [];
  return input.flatMap((row) => {
    if (!row || typeof row !== "object" || Array.isArray(row)) return [];
    const record = row as Record<string, unknown>;
    const date = parseBcbDate(record.data);
    const value = parseBrazilianNumber(record.valor);
    if (!date || value === null) return [];
    return [{
      signal_type: "contexto",
      country_code: "BR",
      category: `bcb-sgs:${indicator.seriesId}`,
      term: indicator.label,
      trend: null,
      value,
      unit: indicator.unit,
      window_label: `dia ${date}`,
      collected_at: collectedAt,
      confidence: "alta",
      methodology: `Banco Central do Brasil, SGS série ${indicator.seriesId}; observação diária em ${date}. Série macroeconômica, não mede demanda ou vendas de um produto.`,
      source_type: "observado",
      source_url: sourceUrl ?? `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${indicator.seriesId}/dados?formato=json`,
      natural_key: `bcb-sgs:${indicator.seriesId}:${date}`,
    } satisfies SignalRow];
  });
}
