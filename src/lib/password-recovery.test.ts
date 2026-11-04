import { describe, expect, it } from "vitest";
import { buildResetRedirect, isValidEmail, readRecoveryLinkError, validateNewPassword, validatePasswordChange, GENERIC_RESET_NOTICE } from "./password-recovery";

describe("recuperação de senha", () => {
  it("rejeita e-mail inválido", () => {
    expect(isValidEmail("")).toBe(false);
    expect(isValidEmail("abc@")).toBe(false);
    expect(isValidEmail(" voce@empresa.com ")).toBe(true);
  });
  it("redirectTo é absoluto para /reset-password", () => {
    expect(buildResetRedirect("https://ninja-promax.lovable.app")).toBe("https://ninja-promax.lovable.app/reset-password");
  });
  it("exige mínimo de 8 caracteres", () => {
    expect(validateNewPassword("1234567", "1234567")).toMatch(/8 caracteres/);
  });
  it("exige confirmação igual", () => {
    expect(validateNewPassword("12345678", "12345679")).toBe("As senhas não coincidem.");
    expect(validateNewPassword("12345678", "12345678")).toBeNull();
  });
  it("detecta link expirado", () => {
    expect(readRecoveryLinkError("#error=access_denied&error_code=otp_expired", "")).toMatch(/expirou/);
    expect(readRecoveryLinkError("#access_token=x&type=recovery", "")).toBeNull();
  });
  it("mensagem não revela se o e-mail existe", () => {
    expect(GENERIC_RESET_NOTICE).toMatch(/^Se houver uma conta/);
  });
});

import { isRecoveryLink, mapUpdatePasswordError, INVALID_RECOVERY_LINK } from "./password-recovery";
describe("sessão de recovery", () => {
  it("sessão comum sem sinais de recovery não abre o formulário", () => {
    expect(isRecoveryLink("", "")).toBe(false);
    expect(isRecoveryLink("#access_token=x&type=signup", "")).toBe(false);
  });
  it("aceita link de recovery (hash ou code PKCE)", () => {
    expect(isRecoveryLink("#access_token=x&type=recovery", "")).toBe(true);
    expect(isRecoveryLink("", "?code=abc")).toBe(true);
  });
  it("não expõe detalhes internos", () => {
    expect(mapUpdatePasswordError("pq: internal db failure xyz")).toBe("Não foi possível atualizar sua senha: o servidor de login recusou sem dizer o motivo. Saia, entre de novo e repita; se continuar, use \"Esqueci a senha\".");
    expect(mapUpdatePasswordError("JWT expired")).toBe(INVALID_RECOVERY_LINK);
  });
});

describe("validatePasswordChange", () => {
  it("requires the current password", () => { expect(validatePasswordChange("", "novasenha1", "novasenha1")).toMatch(/atual/); });
  it("requires at least 8 characters and matching confirmation", () => {
    expect(validatePasswordChange("velha123", "curta", "curta")).toMatch(/8/);
    expect(validatePasswordChange("velha123", "novasenha1", "outra1234")).toMatch(/coincidem/);
  });
  it("new password must differ from the current one", () => {
    expect(validatePasswordChange("mesma1234", "mesma1234", "mesma1234")).toMatch(/diferente/);
    expect(validatePasswordChange("velha123", "novasenha1", "novasenha1")).toBeNull();
  });
});
