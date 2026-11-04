import { describe, expect, it } from "vitest";
import { classifySignInError, needsRefresh, signInErrorMessage } from "./auth-messages";

describe("mensagens da tela de entrar", () => {
  it("senha errada vira mensagem clara em português", () => {
    expect(classifySignInError("Invalid login credentials", 400)).toBe("credenciais");
    expect(signInErrorMessage({ message: "Invalid login credentials", status: 400 })).toMatch(/E-mail ou senha incorretos/);
  });
  it("e-mail não confirmado aponta para reenviar a confirmação", () => {
    expect(classifySignInError("Email not confirmed")).toBe("email_nao_confirmado");
  });
  it("limite de tentativas e falta de internet são reconhecidos", () => {
    expect(classifySignInError("Request rate limit reached", 429)).toBe("limite");
    expect(classifySignInError("Failed to fetch")).toBe("rede");
  });
});

describe("renovação da sessão", () => {
  it("renova quando faltam 5 minutos ou menos", () => {
    expect(needsRefresh(1000 + 300, 1000)).toBe(true);
    expect(needsRefresh(1000 + 299, 1000)).toBe(true);
    expect(needsRefresh(900, 1000)).toBe(true);
  });
  it("não renova quando ainda falta mais de 5 minutos ou não há data", () => {
    expect(needsRefresh(1000 + 301, 1000)).toBe(false);
    expect(needsRefresh(null, 1000)).toBe(false);
  });
});
