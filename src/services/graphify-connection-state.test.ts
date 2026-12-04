import { describe, expect, it } from "vitest";
import {
  GRAPHIFY_MAIN_EVIDENCE, GRAPHIFY_STATES, GRAPHIFY_STATE_INFO, buildAnalysisReport, deriveGraphifyState, graphifyToolAllowed, indexFreshness,
} from "./graphify-connection-state";

const now = new Date("2026-12-04T12:00:00Z");
const fresh = indexFreshness({ indexedSha: "abc1234", headSha: "ABC1234", indexedAt: "2026-12-04T10:00:00Z", now });

describe("Graphify — estados da conexão", () => {
  it("tem os 9 estados pedidos e só 'verificado' é verde", () => {
    expect(GRAPHIFY_STATES).toHaveLength(9);
    expect(GRAPHIFY_STATES.filter((s) => GRAPHIFY_STATE_INFO[s].status === "verde")).toEqual(["verificado"]);
  });
  it("sem cliente no app é sempre 'não conectado', mesmo com token e chamada ok", () => {
    expect(deriveGraphifyState({ clientAvailable: false, tokenStored: true, lastCall: { ok: true }, freshness: fresh })).toBe("nao_conectado");
    expect(deriveGraphifyState(GRAPHIFY_MAIN_EVIDENCE)).toBe("nao_conectado");
  });
  it("token guardado sem chamada autenticada nunca vira verde", () => {
    expect(deriveGraphifyState({ clientAvailable: true, tokenStored: true })).toBe("autorizacao_concluida");
  });
  it("aguardando login, conectando, expirado", () => {
    expect(deriveGraphifyState({ clientAvailable: true, pendingAuthorization: true })).toBe("aguardando_autorizacao");
    expect(deriveGraphifyState({ clientAvailable: true, tokenStored: true, checking: true })).toBe("conectando");
    expect(deriveGraphifyState({ clientAvailable: true, tokenStored: true, tokenExpired: true, lastCall: { ok: true }, freshness: fresh })).toBe("reconexao_necessaria");
  });
  it("401/403 = erro de autenticação; timeout ou 500 = indisponível", () => {
    expect(deriveGraphifyState({ clientAvailable: true, tokenStored: true, lastCall: { ok: false, httpStatus: 401 } })).toBe("erro_autenticacao");
    expect(deriveGraphifyState({ clientAvailable: true, tokenStored: true, lastCall: { ok: false, httpStatus: 403 } })).toBe("erro_autenticacao");
    expect(deriveGraphifyState({ clientAvailable: true, tokenStored: true, lastCall: { ok: false, timedOut: true } })).toBe("indisponivel");
    expect(deriveGraphifyState({ clientAvailable: true, tokenStored: true, lastCall: { ok: false, httpStatus: 500 } })).toBe("indisponivel");
  });
  it("chamada ok: verde só com índice em dia", () => {
    expect(deriveGraphifyState({ clientAvailable: true, tokenStored: true, lastCall: { ok: true }, freshness: fresh })).toBe("verificado");
    expect(deriveGraphifyState({ clientAvailable: true, tokenStored: true, lastCall: { ok: true } })).toBe("desatualizado");
  });
});

describe("Graphify — frescor do índice", () => {
  it("commit diferente, antigo, desconhecido", () => {
    expect(fresh.status).toBe("em_dia");
    expect(indexFreshness({ indexedSha: "aaa", headSha: "bbb", indexedAt: "2026-12-04T10:00:00Z", now }).status).toBe("commit_diferente");
    expect(indexFreshness({ indexedSha: "aaa", headSha: "aaa", indexedAt: "2026-12-02T10:00:00Z", now }).status).toBe("antigo");
    expect(indexFreshness({ indexedSha: null, headSha: "aaa", indexedAt: "2026-12-04T10:00:00Z", now }).status).toBe("desconhecido");
    expect(indexFreshness({ indexedSha: "aaa", headSha: "aaa", indexedAt: "ontem", now }).status).toBe("desconhecido");
  });
});

describe("Graphify — evidência x hipótese", () => {
  it("só afirmação do Graphify citando arquivo encontrado é evidência", () => {
    const r = buildAnalysisReport({
      repository: "o/r", commitSha: "abc", indexedAt: "2026-12-04T10:00:00Z", foundFiles: ["src/a.ts"],
      claims: [
        { text: "a chama b", files: ["src/a.ts"], source: "graphify" },
        { text: "c inventado", files: ["src/c.ts"], source: "graphify" },
        { text: "pode quebrar", files: ["src/a.ts"], source: "ia" },
      ],
    });
    expect(r.evidence.map((c) => c.text)).toEqual(["a chama b"]);
    expect(r.hypotheses.map((c) => c.text)).toEqual(["c inventado", "pode quebrar"]);
    expect(r.warnings[0]).toMatch(/não comprova/);
  });
  it("sem commit ou data do índice gera aviso", () => {
    const r = buildAnalysisReport({ repository: "o/r", commitSha: null, indexedAt: null, foundFiles: [], claims: [] });
    expect(r.warnings).toHaveLength(3);
  });
});

describe("Graphify — ferramentas", () => {
  it("remember e set_workspace bloqueadas mesmo se listadas; desconhecidas recusadas", () => {
    expect(graphifyToolAllowed("remember", ["remember", "search"])).toBe(false);
    expect(graphifyToolAllowed("set_workspace", ["set_workspace"])).toBe(false);
    expect(graphifyToolAllowed("search", ["search"])).toBe(true);
    expect(graphifyToolAllowed("delete_all", ["search"])).toBe(false);
  });
});
