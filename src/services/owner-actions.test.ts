import { describe, expect, it } from "vitest";
import { PENDING_ITEMS, countPending, evaluatePending, filterPending, groupPending, parsePendingSearch, type PendingSignals } from "./owner-actions";

const item = (id: string) => PENDING_ITEMS.find((i) => i.id === id)!;
const none: PendingSignals = { integrations: null, githubLevel: null };

describe("pendências — verde só com verificação real", () => {
  it("conexão só fica verde quando a verificação diz conectado", () => {
    expect(evaluatePending(item("google-ads"), { integrations: { "google-ads": "connected" }, githubLevel: null }).status).toBe("verde");
    expect(evaluatePending(item("google-ads"), { integrations: { "google-ads": "configured" }, githubLevel: null }).status).toBe("amarelo");
    expect(evaluatePending(item("google-ads"), { integrations: { "google-ads": "error" }, githubLevel: null }).status).toBe("vermelho");
  });
  it("leitura que falhou vira não verificado, nunca concluído", () => {
    const ev = evaluatePending(item("meta-ads"), none);
    expect(ev.status).toBe("cinza");
    expect(ev.done).toBe(false);
  });
  it("ações manuais nunca ficam verdes sozinhas e construções ausentes ficam vermelhas", () => {
    expect(evaluatePending(item("backup-origem"), none).status).toBe("amarelo");
    expect(evaluatePending(item("learning-sync"), none).status).toBe("vermelho");
  });
  it("GitHub Nível 1 não libera criar PRs", () => {
    expect(evaluatePending(item("github-nivel2"), { integrations: null, githubLevel: 1 }).status).toBe("amarelo");
    expect(evaluatePending(item("github-nivel2"), { integrations: null, githubLevel: 2 }).done).toBe(true);
  });
});

describe("pendências — filtros e agrupamento", () => {
  it("esconde concluídas por padrão e filtra por responsável", () => {
    const s: PendingSignals = { integrations: { "google-ads": "connected" }, githubLevel: 1 };
    const rows = filterPending(PENDING_ITEMS, s, { responsavel: "dono" });
    expect(rows.some((r) => r.item.id === "google-ads")).toBe(false);
    expect(rows.every((r) => r.item.owner === "dono")).toBe(true);
    expect(filterPending(PENDING_ITEMS, s, { concluidas: true }).some((r) => r.item.id === "google-ads")).toBe(true);
  });
  it("ordena por prioridade e agrupa as ações do Google juntas", () => {
    const rows = filterPending(PENDING_ITEMS, none, {});
    expect(rows[0]!.item.priority).toBe("alta");
    const google = groupPending(rows).find((g) => g.group.startsWith("Google"));
    expect(google?.rows.map((r) => r.item.id).sort()).toEqual(["google-ads", "google-analytics", "search-console"]);
  });
  it("conta ações abertas do dono", () => {
    expect(countPending(PENDING_ITEMS, none).donoAberto).toBe(PENDING_ITEMS.filter((i) => i.owner === "dono").length);
  });
  it("ignora valores desconhecidos no endereço", () => {
    expect(parsePendingSearch({ modulo: "xyz", prioridade: "urgente", responsavel: "dono", externo: "sim" })).toEqual({ responsavel: "dono", externo: "sim" });
  });
});
