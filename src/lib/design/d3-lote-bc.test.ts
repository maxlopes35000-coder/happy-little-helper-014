import { describe, it, expect } from "vitest";
import { erroHumano, lerEstado } from "./erros-humanos";
import { marca } from "./marcas";
import { jsonHumano } from "./json-humano";
import { escolherQualidade } from "./qualidade";

describe("D3 lotes B e C", () => {
  it("LED verde só com verificação real", () => {
    expect(lerEstado({ verificado: false, ok: true })).toBe("desligado");
    expect(lerEstado({ verificado: true, ok: true })).toBe("ok");
    expect(lerEstado({ verificado: true, ok: false })).toBe("erro");
    expect(lerEstado({ verificado: false, aguardando: true })).toBe("espera");
  });
  it("erro desconhecido manda para a Caixa Ninja", () => {
    expect(erroHumano("xyz").corrigirEm).toBe("/caixa-ninja");
    expect(erroHumano("sem_conexao").corrigirEm).toBe("/integrations");
  });
  it("TikTok tem marca registrada", () => { expect(marca("TikTok").sigla).toBe("TT"); });
  it("JSON vira linhas legíveis", () => {
    expect(jsonHumano({ daily_budget: 50, ativo: true })).toEqual([{ rotulo: "Daily budget", valor: "50" }, { rotulo: "Ativo", valor: "Sim" }]);
  });
  it("notebook fraco ou movimento reduzido baixa a qualidade", () => {
    expect(escolherQualidade({ movimentoReduzido: true })).toBe("estatica");
    expect(escolherQualidade({ movimentoReduzido: false, nucleos: 2 })).toBe("baixa");
    expect(escolherQualidade({ movimentoReduzido: false, nucleos: 8, memoriaGb: 8 })).toBe("alta");
  });
});
