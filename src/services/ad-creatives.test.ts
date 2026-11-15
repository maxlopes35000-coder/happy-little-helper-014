import { describe, expect, it } from "vitest";
import { adGatekeeper, hookAvailability, hookHeadline, scoreboard } from "./ad-creatives";
import { emptyBlocks } from "./offer-plan";
describe("A24 criativos", () => {
  it("gancho sem dado exigido fica indisponível com motivo", () => { const a = hookAvailability(emptyBlocks()); expect(a.find(h => h.id === "prova_real")!.reason).toMatch(/prova/); expect(a.find(h => h.id === "demonstracao")!.reason).toBeNull(); });
  it("headline tem no máximo 7 palavras", () => { expect(hookHeadline("beneficio", { kind: "desejo", text: "Ter uma ceia linda e fácil sem passar o dia todo na cozinha", origin: "x" }, { offer: "Kit" }).split(" ").length).toBeLessThanOrEqual(7); });
  it("porteiro barra promessa de ganho e escassez falsa", () => { expect(adGatekeeper("Fature R$ 500 por dia")).toContain("Promessa de ganho financeiro"); expect(adGatekeeper("últimas vagas").length).toBe(1); expect(adGatekeeper("Receitas fáceis para o Natal")).toEqual([]); });
  it("placar sem amostra mínima não aponta vencedor", () => { expect(scoreboard([{ hook: "objecao", results: { impressions: 500, clicks: 10, sales: 1, spendCents: 2000 } }, { hook: "beneficio", results: { impressions: 2000, clicks: 30, sales: 1, spendCents: 3000 } }]).winner).toBeNull(); });
  it("placar escolhe menor custo por venda", () => { const s = scoreboard([{ hook: "objecao", results: { impressions: 1500, clicks: 30, sales: 2, spendCents: 4000 } }, { hook: "beneficio", results: { impressions: 2000, clicks: 50, sales: 1, spendCents: 3000 } }]); expect(s.winner).toBe("objecao"); expect(s.rows.find(r => r.hook === "objecao")!.cpaCents).toBe(2000); });
  it("criativo sem resultado não entra no placar", () => { expect(scoreboard([{ hook: "objecao", results: null }]).rows).toEqual([]); });
});
