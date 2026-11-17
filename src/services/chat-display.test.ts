import { describe, expect, it } from "vitest";
import { eAnalise, nomeProvedor, rotaSegura, semIaLivre, separarContextoTela, textoDaBolha } from "./chat-display";

describe("chat-display", () => {
  it("tira o contexto da tela do fim do texto e guarda a rota", () => {
    expect(separarContextoTela("oi\n\n(Tela atual: /dashboard)")).toEqual({ texto: "oi", rota: "/dashboard" });
    expect(separarContextoTela("sem contexto")).toEqual({ texto: "sem contexto", rota: null });
  });
  it("a bolha nunca mostra o contexto da tela", () => {
    expect(textoDaBolha("Como estou?\n\n(Tela atual: /radar)").texto).toBe("Como estou?");
  });
  it("arquivo anexado vira chip e o conteúdo sai da bolha", () => {
    const r = textoDaBolha("Resuma\n\n[Arquivo: vendas.csv]\na,b\n1,2");
    expect(r.texto).toBe("Resuma");
    expect(r.anexos).toEqual([{ tipo: "arquivo", nome: "vendas.csv" }]);
  });
  it("nota de imagens vira chips de imagem", () => {
    const r = textoDaBolha("Analise esta imagem.\n\n[2 imagem(ns) enviada(s) nesta mensagem]");
    expect(r.texto).toBe("Analise esta imagem.");
    expect(r.anexos.map((a) => a.tipo)).toEqual(["imagem", "imagem"]);
  });
  it("link de vídeo e link comum viram chips diferentes", () => {
    const r = textoDaBolha("veja https://youtu.be/abc e https://www.exemplo.com/x");
    expect(r.anexos).toEqual([{ tipo: "video", nome: "youtu.be" }, { tipo: "link", nome: "exemplo.com" }]);
  });
  it("rota segura aceita só caminho interno", () => {
    expect(rotaSegura("/conversa-ia")).toBe("/conversa-ia");
    expect(rotaSegura("https://mal.com")).toBeNull();
    expect(rotaSegura("/x?token=1")).toBeNull();
  });
  it("análise recebe selo; saudação não", () => {
    expect(eAnalise("Recomendo testar outro gancho.")).toBe(true);
    expect(eAnalise("Oi! Como posso ajudar?")).toBe(false);
  });
  it("reconhece quando nenhuma IA grátis respondeu", () => {
    expect(semIaLivre("Nenhuma IA respondeu agora. Tente de novo em instantes.")).toBe(true);
    expect(semIaLivre("Mensagem inválida.")).toBe(false);
  });
  it("provedor desconhecido não ganha nome", () => {
    expect(nomeProvedor("groq")).toBe("Groq");
    expect(nomeProvedor("lovable")).toBeNull();
  });
});
