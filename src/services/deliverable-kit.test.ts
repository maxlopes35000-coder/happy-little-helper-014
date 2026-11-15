import { describe, expect, it } from "vitest";
import { makeMaze, makeMathSheet, makeWordSearch, solveMaze, verifyMathSheet, verifyWordSearch } from "./kit-generators";
import { buyerReview, emptyKit, extractClaims, kitContract, type KitDoc } from "./deliverable-kit";
const kit = (): KitDoc => ({ ...emptyKit("Kit Natal"), audience: "6 a 8 anos", pieces: [{ id: "atividades", title: "Atividades", pages: [
  { kind: "wordsearch", title: "Caça-palavras", words: ["Natal", "Estrela", "Presente", "Árvore"], size: 10, seed: 7 },
  { kind: "maze", title: "Labirinto", size: 10, seed: 3 },
  { kind: "math", title: "Contas", op: "-", count: 10, max: 20, seed: 1 } ] }] });
describe("A23 geradores", () => {
  it("caça-palavras sempre contém todas as palavras da lista", () => { for (let s = 1; s < 30; s++) { const ws = makeWordSearch(["Natal", "Estrela", "Presente", "Árvore", "Sino"], 10, s)!; expect(verifyWordSearch(ws)).toBe(true); expect(ws.words).toContain("ARVORE"); } });
  it("caça-palavras adulterado falha na conferência", () => { const ws = makeWordSearch(["Natal", "Estrela", "Sino"], 9, 2)!; const p = ws.placements[0]!; ws.grid[p.r]![p.c] = ws.grid[p.r]![p.c] === "X" ? "Y" : "X"; expect(verifyWordSearch(ws)).toBe(false); });
  it("labirinto sempre tem saída", () => { for (let s = 1; s < 20; s++) expect(solveMaze(makeMaze(12, 12, s))).not.toBeNull(); });
  it("contas: respostas calculadas e subtração nunca negativa", () => { const m = makeMathSheet("-", 20, 50, 9); expect(verifyMathSheet(m)).toBe(true); expect(m.problems.every(p => p.answer >= 0)).toBe(true); });
});
describe("A23 contrato e leitura humana", () => {
  it("contrato conta só o que existe: 3 atividades, 1 peça", () => { const c = kitContract(kit()); expect(c.activities).toBe(3); expect(c.pieces).toBe(1); expect(c.failed).toBe(0); });
  it("bloqueia promessa maior que o kit (35 atividades × 3)", () => { const r = buyerReview(kit(), "Kit com 35+ atividades"); expect(r.blocked).toBe(true); });
  it("aceita promessa que confere", () => { expect(buyerReview(kit(), "3 atividades divertidas").blocked).toBe(false); });
  it("bloqueia personagem conhecido", () => { expect(buyerReview(kit(), "kit da Peppa").blocked).toBe(true); });
  it("lê números de páginas e peças", () => { expect(extractClaims("40 páginas e 4 peças")).toEqual([{ n: 40, what: "pages" }, { n: 4, what: "pieces" }]); });
});
