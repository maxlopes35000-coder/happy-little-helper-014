/**
 * Adaptadores públicos oficiais — Lote A (IBGE + Banco Central).
 *
 * Parsers puros e builders de URL: sem credenciais, sem efeitos colaterais e fáceis de testar.
 * Estes adaptadores NÃO marcam uma fonte como ativa; isso exige coleta/persistência real no pipeline.
 */
export type PublicObservation = {
  sourceId: "ibge_sidra" | "ibge_localidades" | "bcb_sgs";
  datasetId: string;
  geoCode: string | null;
  geoLabel: string | null;
  referencePeriod: string;
  label: string;
  value: number | string;
  unit: string | null;
  sourceUrl: string;
  collectedAt: string;
  methodology: string;
};

const safeIsoDate = (value: string): boolean => {
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year!, month! - 1, day!));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month! - 1 && date.getUTCDate() === day;
};
const finiteNumber = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string" || !value.trim()) return null;
  const normalized = value.trim().replace(/\./g, "").replace(",", ".");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
};

/** IBGE SIDRA uses a header row followed by arrays of string values. */
export function parseIbgeSidra(
  payload: unknown,
  input: { tableId: string; variableId: string; period: string; collectedAt: string; sourceUrl: string },
): PublicObservation[] {
  if (!Array.isArray(payload) || payload.length < 2 || !Array.isArray(payload[0])) return [];
  const headers = payload[0] as unknown[];
  const index = (names: string[]) => headers.findIndex((h) => typeof h === "string" && names.includes(h));
  const geoIndex = index(["Município (Código)", "Unidade da Federação (Código)", "Brasil (Código)", "Nível Territorial (Código)"]);
  const geoLabelIndex = index(["Município", "Unidade da Federação", "Brasil", "Nível Territorial"]);
  const periodIndex = index(["Ano", "Mês", "Trimestre", "Trimestre (Código)", "Período"]);
  const valueIndex = index(["Valor"]);
  const variableIndex = index(["Variável", "Variável (Código)"]);
  if (valueIndex < 0) return [];
  const out: PublicObservation[] = [];
  for (const row of payload.slice(1)) {
    if (!Array.isArray(row)) continue;
    const value = finiteNumber(row[valueIndex]);
    if (value === null) continue; // "-" and missing values are not zero
    const geoCode = geoIndex >= 0 && row[geoIndex] != null ? String(row[geoIndex]) : null;
    const geoLabel = geoLabelIndex >= 0 && row[geoLabelIndex] != null ? String(row[geoLabelIndex]) : null;
    const referencePeriod = periodIndex >= 0 && row[periodIndex] != null ? String(row[periodIndex]) : input.period;
    const variable = variableIndex >= 0 && row[variableIndex] != null ? String(row[variableIndex]) : input.variableId;
    out.push({
      sourceId: "ibge_sidra", datasetId: `tabela:${input.tableId}:variavel:${input.variableId}`,
      geoCode, geoLabel, referencePeriod, label: variable, value, unit: null,
      sourceUrl: input.sourceUrl, collectedAt: input.collectedAt,
      methodology: "IBGE SIDRA; valor observado conforme tabela/variável oficial. Período de referência preservado; não representa busca nem venda online.",
    });
  }
  return out;
}

/** IBGE Localidades response: retain official codes and names, without inferring demand. */
export function parseIbgeLocalidades(payload: unknown, collectedAt: string, sourceUrl: string): PublicObservation[] {
  if (!Array.isArray(payload)) return [];
  const out: PublicObservation[] = [];
  for (const item of payload) {
    if (!item || typeof item !== "object") continue;
    const row = item as { id?: unknown; nome?: unknown; microrregiao?: { mesorregiao?: { UF?: { sigla?: unknown; nome?: unknown } } } };
    if ((typeof row.id !== "number" && typeof row.id !== "string") || typeof row.nome !== "string" || !row.nome.trim()) continue;
    const uf = row.microrregiao?.mesorregiao?.UF;
    out.push({
      sourceId: "ibge_localidades", datasetId: "municipios",
      geoCode: String(row.id), geoLabel: typeof uf?.sigla === "string" ? `${row.nome} - ${uf.sigla}` : row.nome, referencePeriod: "cadastro vigente na coleta",
      label: "Município", value: row.nome, unit: null,
      sourceUrl, collectedAt,
      methodology: "IBGE API de Localidades; cadastro territorial oficial. Não é indicador de demanda.",
    });
  }
  return out;
}

/** BCB SGS returns [{data: 'dd/MM/yyyy', valor: '...'}]. */
export function parseBcbSgs(
  payload: unknown,
  input: { seriesCode: number; label: string; unit: string; collectedAt: string; sourceUrl: string },
): PublicObservation[] {
  if (!Array.isArray(payload)) return [];
  const out: PublicObservation[] = [];
  for (const item of payload) {
    if (!item || typeof item !== "object") continue;
    const row = item as { data?: unknown; valor?: unknown };
    if (typeof row.data !== "string" || !/^\d{2}\/\d{2}\/\d{4}$/.test(row.data)) continue;
    const [day, month, year] = row.data.split("/");
    const referencePeriod = `${year}-${month}-${day}`;
    if (!safeIsoDate(referencePeriod)) continue;
    const value = finiteNumber(row.valor);
    if (value === null) continue;
    out.push({
      sourceId: "bcb_sgs", datasetId: String(input.seriesCode), geoCode: "BR", geoLabel: "Brasil",
      referencePeriod, label: input.label, value, unit: input.unit,
      sourceUrl: input.sourceUrl, collectedAt: input.collectedAt,
      methodology: `Banco Central do Brasil, SGS série ${input.seriesCode}; observação oficial na data de referência informada. Contexto econômico, não demanda por produto.`,
    });
  }
  return out;
}

export const IBGE_LOCALIDADES_MUNICIPIOS_URL = "https://servicodados.ibge.gov.br/api/v1/localidades/municipios";
export const ibgeSidraUrl = (tableId: string, variableId: string, period: string, territorialLevel = "N1"): string => {
  const safeId = (v: string) => /^\\d+$/.test(v);
  const safePeriod = /^\\d{4}$/.test(period) || /^last [1-9]\\d*$/.test(period);
  const safeLevel = /^N[1-9]$/.test(territorialLevel.toUpperCase());
  if (!safeId(tableId) || !safeId(variableId) || !safePeriod || !safeLevel) throw new Error("Parâmetro SIDRA inválido.");
  return `https://apisidra.ibge.gov.br/values/t/${tableId}/n/${territorialLevel.toLowerCase()}/all/v/${variableId}/p/${encodeURIComponent(period)}`;
};
export const bcbSgsRecentUrl = (seriesCode: number, observations = 90): string => {
  if (!Number.isInteger(seriesCode) || seriesCode <= 0 || !Number.isInteger(observations) || observations < 1 || observations > 366) {
    throw new Error("Série ou janela SGS inválida.");
  }
  return `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${seriesCode}/dados/ultimos/${observations}?formato=json`;
};
export const isIsoReferenceDate = safeIsoDate;
