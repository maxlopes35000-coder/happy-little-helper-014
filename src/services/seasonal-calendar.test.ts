import { describe, expect, it } from "vitest";
import { blackFriday, datesForYear, easter, launchWindow, nthWeekday, upcoming, upcomingCandidates } from "./seasonal-calendar";
import { filterIdeas, moldIdeas, tasteProfile, likeChance, type AiIdea } from "./offer-ideas";

describe("datas móveis", () => {
  it("2026 conferido à mão", () => {
    expect(easter(2026)).toBe("2026-04-05");
    const d = Object.fromEntries(datesForYear(2026).map((x) => [x.key, x.date]));
    expect(d.carnaval).toBe("2026-02-17"); expect(d["dia-maes"]).toBe("2026-05-10"); expect(d["dia-pais"]).toBe("2026-08-09"); expect(blackFriday(2026)).toBe("2026-11-27");
    expect(d["cyber-monday"]).toBe("2026-11-30"); expect(d["corpus-christi"]).toBe("2026-06-04"); expect(d["sexta-santa"]).toBe("2026-04-03");
  });
  it("2027 bate com calendário oficial", () => {
    expect(easter(2027)).toBe("2027-03-28");
    const d = Object.fromEntries(datesForYear(2027).map((x) => [x.key, x.date]));
    expect(d.carnaval).toBe("2027-02-09"); expect(d["dia-maes"]).toBe("2027-05-09"); expect(d["dia-pais"]).toBe("2027-08-08"); expect(blackFriday(2027)).toBe("2027-11-26"); expect(d["corpus-christi"]).toBe("2027-05-27");
  });
  it("nthWeekday", () => expect(nthWeekday(2026, 11, 4, 4)).toBe("2026-11-26"));
});
describe("oportunidades futuras", () => {
  it("mostra datas dos próximos 90 dias mesmo quando uma data base ainda precisa de confirmação", () => {
    const dates = upcomingCandidates("2026-12-07", 90);
    expect(dates.some((date) => date.key === "natal")).toBe(true);
    expect(dates.some((date) => date.key === "reveillon")).toBe(true);
    const school = dates.find((date) => date.key === "volta-aulas");
    expect(school).toBeDefined();
    expect(school?.confirmed).toBe(false);
    expect(upcoming("2026-12-07", 90).some((date) => date.key === "volta-aulas")).toBe(false);
  });
});
describe("janela de lançamento", () => {
  const d = { date: "2026-10-25", productionDays: 25, adDays: 10 };
  it("estados", () => {
    expect(launchWindow(d, "2026-09-01")).toBe("cedo"); expect(launchWindow(d, "2026-10-05")).toBe("produzir");
    expect(launchWindow(d, "2026-10-20")).toBe("anunciar"); expect(launchWindow(d, "2026-10-26")).toBe("passou");
  });
  it("override desliga e muda prazo", () => {
    const x = datesForYear(2026, [{ date_key: "halloween", active: false, production_days: 60, ad_days: 30 }]).find((v) => v.key === "halloween")!;
    expect(x.active).toBe(false); expect(x.productionDays).toBe(60);
  });
  it("sugerida pela IA não aparece nas próximas até confirmar", () => {
    const m = [{ id: "1", name: "Dia X", strength: "nicho" as const, category: "Outra", month: 12, day: 1, year: null, origin: "sugerida_ia" as const, confirmed: false, active: true, health: false, production_days: null, ad_days: null }];
    expect(upcoming("2026-11-15", 90, [], m).some((v) => v.name === "Dia X")).toBe(false);
  });
});
const idea = (t: string, k = "halloween"): AiIdea => ({ titulo: t, data_key: k, publico: "pais", tipo_publico: "cliente_final", promessa_curta: "festa pronta", formato_entrega: "Kit imprimível", faixa_preco_min: 5, faixa_preco_max: 200, por_que_agora: "Halloween", saturacao: "baixa", tags: [] });
describe("ideias", () => {
  it("só datas escolhidas, sem promessa proibida, sem repetidas, preço na faixa", () => {
    const r = filterIdeas([idea("Kit festa Halloween infantil"), idea("Kit festa infantil Halloween"), idea("Ovos de Páscoa", "pascoa"), idea("Renda garantida no Halloween")], ["halloween"], []);
    expect(r.kept).toHaveLength(1); expect(r.duplicates).toBe(1); expect(r.rejected).toBe(2);
    expect(r.kept[0].faixa_preco_min).toBe(9.9); expect(r.kept[0].faixa_preco_max).toBe(67);
  });
  it("gerar de novo não repete títulos existentes", () => expect(filterIdeas([idea("Kit festa Halloween infantil")], ["halloween"], ["Kit Halloween festa infantil"]).duplicates).toBe(1));
  it("molde sem repetir", () => { const m = moldIdeas([{ key: "halloween", name: "Halloween" }], 4, "cliente_final", []); expect(m).toHaveLength(4); expect(new Set(m.map((x) => x.titulo)).size).toBe(4); });
});
describe("perfil de gosto", () => {
  const base = { tags: [], audience_type: "cliente_final", delivery_format: "Checklist", date_key: "halloween", price_max_cents: 1990 };
  it("menos de 5 amostras não influencia", () => {
    const p = tasteProfile([{ id: "1", status: "aprovada", quality: null, ...base }]);
    expect(p.every((x) => !x.active)).toBe(true); expect(likeChance(base, p).score).toBe(0.5);
  });
  it("com amostras inclina e explica; esquecer remove", () => {
    const ideas = [1, 2, 3].map((n) => ({ id: String(n), status: "aprovada", quality: 1, ...base }));
    const p = tasteProfile(ideas); const f = p.find((x) => x.label === "formato:checklist")!;
    expect(f.total).toBe(9); expect(f.score).toBeCloseTo(10 / 11); expect(likeChance(base, p).score).toBeGreaterThan(0.6);
    expect(tasteProfile(ideas, ["formato:checklist"]).some((x) => x.label === "formato:checklist")).toBe(false);
  });
});
