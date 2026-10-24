import { describe, expect, it } from "vitest";
import { RED_FLAGS, canApprove, evaluateRisk, sanitizeFlags, validateDraft, type FlagAnswers, type OpportunityDraft } from "./income-discovery";

const allNo = (): FlagAnswers => Object.fromEntries(RED_FLAGS.map((f) => [f.key, "nao"])) as FlagAnswers;
const draft = (over: Partial<OpportunityDraft> = {}): OpportunityDraft => ({
  name: "Programa X", kind: "afiliado", sourceUrl: "", commissionText: "", payoutTerms: "", notes: "", status: "investigar", flags: {}, ...over,
});

describe("checklist antifraude", () => {
  it("any critical 'sim' is high risk even with other questions unanswered", () => {
    expect(evaluateRisk({ taxa_entrada: "sim" }).level).toBe("alto");
    expect(evaluateRisk({ ...allNo(), ganho_recrutamento: "sim" }).level).toBe("alto");
  });

  it("unanswered or 'não sei' keeps it not evaluated", () => {
    expect(evaluateRisk({}).level).toBe("nao_avaliado");
    expect(evaluateRisk({ ...allNo(), reclamacoes: "nao_sei" }).level).toBe("nao_avaliado");
  });

  it("all answered with a warning 'sim' is atenção; all 'não' is baixo", () => {
    expect(evaluateRisk({ ...allNo(), pressao: "sim" }).level).toBe("atencao");
    expect(evaluateRisk(allNo()).level).toBe("baixo");
  });

  it("approval is allowed only for baixo or atenção", () => {
    expect(canApprove("baixo")).toBe(true);
    expect(canApprove("atencao")).toBe(true);
    expect(canApprove("alto")).toBe(false);
    expect(canApprove("nao_avaliado")).toBe(false);
    expect(validateDraft(draft({ status: "aprovada", flags: { renda_garantida: "sim" } })).status).toBeTruthy();
    expect(validateDraft(draft({ status: "aprovada", flags: allNo() })).status).toBeUndefined();
  });

  it("drops unknown keys and invalid answers from stored data", () => {
    expect(sanitizeFlags({ taxa_entrada: "sim", inventado: "sim", pressao: "talvez" })).toEqual({ taxa_entrada: "sim" });
    expect(sanitizeFlags(null)).toEqual({});
  });

  it("requires a name and an https link when a link is given", () => {
    expect(validateDraft(draft({ name: "  " })).name).toBeTruthy();
    expect(validateDraft(draft({ sourceUrl: "http://site.com" })).sourceUrl).toBeTruthy();
    expect(validateDraft(draft({ sourceUrl: "https://site.com/afiliados" })).sourceUrl).toBeUndefined();
  });
});
