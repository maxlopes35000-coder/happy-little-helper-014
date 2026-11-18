import { describe, expect, it } from "vitest";
import { offerKey, parseCsv, parseOfferImport, trendFromDb, validateOfferRow, MAX_IMPORT_ROWS } from "./offer-import";
import { buildDateSuggestions, windowFor } from "./date-suggestions";
import { buildCountryComparison, MAX_COMPARE, type CompareSignal } from "./country-compare";
import { checkTestPlan, parseMoneyToCents, testPlanDbError } from "./test-plan";
import { freshPulseKeys, type GlobePoint } from "./globe-points";

describe("importação de ofertas", () => {
  it("aceita CSV com ponto e vírgula e normaliza tipo e tendência", () => {
    const r = parseOfferImport("nome;pais;tipo;categoria;tendencia;link\nCurso X;br;Infoproduto;culinária;Em alta;https://a.com/x");
    expect(r.errors).toEqual([]);
    expect(r.rows).toEqual([{ name: "Curso X", countryCode: "BR", offerType: "infoproduto", category: "culinária", trend: "alta", sourceUrl: "https://a.com/x" }]);
  });

  it("aceita JSON e recusa linha sem país válido com o número da linha", () => {
    const r = parseOfferImport(JSON.stringify([{ name: "Fone", country: "US", type: "fisico" }, { name: "Mochila", country: "Brasil", type: "fisico" }]));
    expect(r.rows).toHaveLength(1);
    expect(r.errors).toEqual([{ line: 2, message: expect.stringContaining("2 letras") }]);
  });

  it("não inventa tendência: vazia fica nula, valor estranho é recusado", () => {
    expect(validateOfferRow({ nome: "Oferta", pais: "PT", tipo: "fisico" })).toMatchObject({ ok: true, row: { trend: null } });
    expect(validateOfferRow({ nome: "Oferta", pais: "PT", tipo: "fisico", tendencia: "bombando" }).ok).toBe(false);
  });

  it("recusa link sem https e tipo desconhecido", () => {
    expect(validateOfferRow({ nome: "Oferta", pais: "PT", tipo: "fisico", link: "http://x.com" }).ok).toBe(false);
    expect(validateOfferRow({ nome: "Oferta", pais: "PT", tipo: "serviço" }).ok).toBe(false);
  });

  it("aponta repetidas no mesmo arquivo e limita a 500 linhas", () => {
    const dup = parseOfferImport("nome,pais,tipo\nKit,BR,fisico\nKit,BR,fisico");
    expect(dup.rows).toHaveLength(1);
    expect(dup.errors[0]).toMatchObject({ line: 3 });
    const big = "nome,pais,tipo\n" + Array.from({ length: MAX_IMPORT_ROWS + 1 }, (_, i) => `O${i},BR,fisico`).join("\n");
    expect(parseOfferImport(big).rows).toHaveLength(0);
  });

  it("chave estável sem acentos para reimportar sem duplicar", () => {
    expect(offerKey({ name: "Pão de Mel Caseiro", countryCode: "BR" })).toBe("manual:BR:pao-de-mel-caseiro");
  });

  it("lê campos com aspas no CSV", () => {
    expect(parseCsv('nome,pais\n"Kit, completo",BR')[0]).toEqual({ nome: "Kit, completo", pais: "BR" });
  });

  it("converte a tendência gravada no banco", () => {
    expect(trendFromDb("EM ALTA")).toBe("alta");
    expect(trendFromDb("ESTÁVEL")).toBe("estavel");
    expect(trendFromDb("EM BAIXA")).toBe("baixa");
    expect(trendFromDb(null)).toBeNull();
  });
});

describe("datas por país", () => {
  const now = new Date("2026-11-02T12:00:00Z");
  it("janela ideal é de 30 a 45 dias antes; menos de 7 é tarde", () => {
    expect(windowFor(46)).toBe("planejar");
    expect(windowFor(45)).toBe("ideal");
    expect(windowFor(30)).toBe("ideal");
    expect(windowFor(29)).toBe("curta");
    expect(windowFor(7)).toBe("curta");
    expect(windowFor(6)).toBe("tarde");
  });

  it("ordena por proximidade, ignora passado e além de 90 dias, e usa só sinais reais de atenção", () => {
    const s = buildDateSuggestions({
      now,
      attentionByCountry: { BR: 12 },
      dates: [
        { id: "a", date: "2026-12-25", name: "Natal", countryCode: "BR", source: "nager" },
        { id: "b", date: "2026-11-15", name: "Proclamação", countryCode: "BR", source: "nager" },
        { id: "c", date: "2026-10-01", name: "Passada", countryCode: "BR", source: "nager" },
        { id: "d", date: "2027-06-01", name: "Longe", countryCode: "BR", source: "meu" },
        { id: "e", date: "2026-12-10", name: "Minha data", countryCode: "MX", source: "meu" },
      ],
    });
    expect(s.map((x) => x.item.id)).toEqual(["b", "e", "a"]);
    expect(s[0]).toMatchObject({ daysLeft: 13, window: "curta", attentionSignals: 12 });
    expect(s[1]).toMatchObject({ daysLeft: 38, window: "ideal", attentionSignals: 0 });
    expect(s[0]!.rule).toContain("30 a 45 dias");
  });
});

describe("comparar países", () => {
  const sig = (p: Partial<CompareSignal>): CompareSignal => ({ country_code: "BR", signal_type: "contexto", term: "", value: 1, unit: null, window_label: "2024", collected_at: "2026-11-01T00:00:00Z", source_name: "Banco Mundial", source_url: null, methodology: "m", ...p });

  it("mostra renda e internet observadas e deixa vazio (nunca zero) o que falta", () => {
    const rows = buildCountryComparison({
      countries: [{ iso2: "BR", name: "Brasil" }, { iso2: "PT", name: "Portugal" }],
      signals: [sig({ term: "Renda por habitante (PIB per capita)", value: 10294.9 }), sig({ term: "Usuários de internet", value: 84.2 })],
      offers: [], nextDates: {}, youtubeConnected: false,
    });
    expect(rows[0]!.cells.renda).toMatchObject({ badge: "OBSERVADO", source: "Banco Mundial" });
    expect(rows[0]!.cells.renda.value).toContain("10.295");
    expect(rows[0]!.cells.internet.value).toContain("84,2%");
    expect(rows[1]!.cells.renda).toMatchObject({ value: "—", badge: "INDISPONÍVEL" });
    expect(rows[1]!.cells.video).toMatchObject({ value: "—", badge: "AGUARDANDO CONEXÃO" });
  });

  it("usa o dado mais recente e limita a 3 países", () => {
    const rows = buildCountryComparison({
      countries: ["BR", "PT", "US", "MX"].map((iso2) => ({ iso2, name: iso2 })),
      signals: [sig({ term: "Usuários de internet", value: 70, collected_at: "2025-01-01T00:00:00Z" }), sig({ term: "Usuários de internet", value: 84, collected_at: "2026-01-01T00:00:00Z" })],
      offers: [], nextDates: {}, youtubeConnected: true,
    });
    expect(rows).toHaveLength(MAX_COMPARE);
    expect(rows[0]!.cells.internet.value).toContain("84");
  });

  it("ofertas só cadastradas por você recebem selo MANUAL e a nota média é ESTIMADO", () => {
    const rows = buildCountryComparison({
      countries: [{ iso2: "BR", name: "Brasil" }], signals: [], nextDates: {}, youtubeConnected: true,
      offers: [
        { id: "1", name: "a", countryCode: "BR", offerType: "fisico", category: null, score: 60, trend: null, lastSeenAt: "2026-11-01T00:00:00Z", missingCriteria: [], entryMode: "manual" },
        { id: "2", name: "b", countryCode: "BR", offerType: "fisico", category: null, score: 80, trend: null, lastSeenAt: "2026-11-01T00:00:00Z", missingCriteria: [], entryMode: "importado" },
      ],
    });
    expect(rows[0]!.cells.ofertas).toMatchObject({ value: "2", badge: "MANUAL" });
    expect(rows[0]!.cells.nota).toMatchObject({ value: "70", badge: "ESTIMADO" });
  });
});

describe("plano de teste e Teto de Risco", () => {
  it("converte valores em reais para centavos", () => {
    expect(parseMoneyToCents("1.234,56")).toBe(123456);
    expect(parseMoneyToCents("150")).toBe(15000);
    expect(parseMoneyToCents("99.90")).toBe(9990);
    expect(parseMoneyToCents("0")).toBeNull();
    expect(parseMoneyToCents("abc")).toBeNull();
  });

  const base = { currency: "BRL", hypothesis: "Pessoas compram", stopRule: "Parar sem venda", durationDays: 7 };
  it("sem teto não cria plano", () => {
    expect(checkTestPlan({ ...base, maxCostCents: 5000, ceiling: null })).toMatchObject({ ok: false });
  });
  it("custo acima do teto é recusado; igual ao teto é aceito", () => {
    const ceiling = { maxTestCostCents: 15000, currency: "BRL" };
    expect(checkTestPlan({ ...base, maxCostCents: 15001, ceiling })).toMatchObject({ ok: false, reason: expect.stringContaining("Teto de Risco") });
    expect(checkTestPlan({ ...base, maxCostCents: 15000, ceiling })).toEqual({ ok: true });
  });
  it("moeda diferente do teto é recusada", () => {
    expect(checkTestPlan({ ...base, currency: "USD", maxCostCents: 100, ceiling: { maxTestCostCents: 15000, currency: "BRL" } }).ok).toBe(false);
  });
  it("traduz as recusas do banco", () => {
    expect(testPlanDbError("test_plan_exceeds_risk_ceiling")).toContain("Teto de Risco");
    expect(testPlanDbError("risk_ceiling_missing")).toContain("Defina");
  });
});

describe("pulsos (tempo real)", () => {
  const p = (key: string, lastCollectedAt: string | null, demo = false): GlobePoint => ({ key, layer: "video", iso2: "BR", name: "Brasil", lat: 0, lng: 0, color: "prata", size: 1, brightness: 1, count: 1, label: "", lastCollectedAt, cadenceMinutes: 60, sources: [], trend: null, maxScore: null, nextDate: null, demo });
  it("só pulsa ponto com dado chegado nos últimos 10 minutos, nunca demonstração", () => {
    const now = new Date("2026-11-02T12:00:00Z");
    const keys = freshPulseKeys([p("novo", "2026-11-02T11:55:00Z"), p("velho", "2026-11-02T11:40:00Z"), p("demo", "2026-11-02T11:59:00Z", true), p("sem", null)], now);
    expect([...keys]).toEqual(["novo"]);
  });
});

import { buildCountryComparison as bcc } from "./country-compare";
describe("comparação: moeda, idioma e fuso", () => {
  it("vem do cadastro como MANUAL e falta vira —, nunca zero", () => {
    const rows = bcc({ countries: [{ iso2: "BR", name: "Brasil" }, { iso2: "PT", name: "Portugal" }], signals: [], offers: [], nextDates: {}, youtubeConnected: false, profiles: { BR: { currencies: ["BRL"], languages: ["pt"], timezones: ["America/Sao_Paulo"] } } });
    expect(rows[0]!.cells.moeda).toMatchObject({ value: "Real brasileiro (BRL)", badge: "MANUAL" });
    expect(rows[1]!.cells.moeda.value).toBe("—");
  });
});
