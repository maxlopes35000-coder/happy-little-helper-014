import { describe, expect, it } from "vitest";
import { parseBcbSgs, parseIbgeSidra, type BcbSgsIndicator, type IbgeSidraIndicator } from "./open-data-parsers";

const collectedAt = "2026-12-07T12:00:00.000Z";
const ibge: IbgeSidraIndicator = { tableId: "1737", variableId: "63", label: "IPCA — variação mensal", unit: "%" };
const bcb: BcbSgsIndicator = { seriesId: 1, label: "Dólar — venda", unit: "R$/US$" };

describe("IBGE SIDRA parser", () => {
  it("keeps only the national Brazil row and preserves reference period and provenance", () => {
    const rows = parseIbgeSidra([
      { D1C: "1", D1N: "Brasil", D3C: "202611", D3N: "novembro 2026", V: "0,18" },
      { D1C: "33", D1N: "Rio de Janeiro", D3C: "202611", D3N: "novembro 2026", V: "0,22" },
      { D1C: "1", D1N: "Brasil", D3C: "202610", D3N: "outubro 2026", V: "-" },
    ], ibge, collectedAt, "202601-202612");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      signal_type: "contexto",
      country_code: "BR",
      value: 0.18,
      unit: "%",
      window_label: "novembro 2026",
      source_type: "observado",
      natural_key: "ibge-sidra:1737:63:202611",
    });
    expect(rows[0]?.source_url).toContain("/n1/1/");
    expect(rows[0]?.methodology).toContain("não mede demanda");
  });

  it("rejects malformed payloads, missing values and non-national aggregates", () => {
    expect(parseIbgeSidra(null, ibge, collectedAt, "202601")).toEqual([]);
    expect(parseIbgeSidra([{ D1C: "33", D1N: "Rio de Janeiro", V: "1,2" }, { D1C: "1", D1N: "Brasil", V: ".." }], ibge, collectedAt, "202601")).toEqual([]);
  });
});

describe("Banco Central SGS parser", () => {
  it("normalizes Brazilian decimal values and dates without timezone drift", () => {
    const rows = parseBcbSgs([
      { data: "07/12/2026", valor: "5,4321" },
      { data: "08/12/2026", valor: "5.5000" },
      { data: "31/02/2026", valor: "5,40" },
      { data: "09/12/2026", valor: "..." },
    ], bcb, collectedAt);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ country_code: "BR", value: 5.4321, window_label: "dia 2026-12-07", natural_key: "bcb-sgs:1:2026-12-07" });
    expect(rows[1]?.value).toBe(5.5);
    expect(rows[0]?.source_url).toContain("bcdata.sgs.1");
    expect(rows[0]?.source_type).toBe("observado");
  });

  it("returns no observations for a non-array payload", () => {
    expect(parseBcbSgs({ data: "07/12/2026", valor: "5,43" }, bcb, collectedAt)).toEqual([]);
  });
});
