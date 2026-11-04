import { describe, expect, it } from "vitest";
import { describeError, formatErrorReport, stripSecrets } from "./error-details";

describe("describeError", () => {
  it("expired session tells the person to sign in again", () => {
    const d = describeError({ action: "verificar as integrações", status: 401, serverCode: "invalid_session" });
    expect(d.what).toBe("Não foi possível verificar as integrações.");
    expect(d.cause).toBe("Sua sessão expirou ou você não está conectado.");
    expect(d.code).toBe("invalid_session");
  });

  it("permission refusal points to the project owner", () => {
    const d = describeError({ action: "salvar", status: 403 });
    expect(d.cause).toBe("Sua conta não tem permissão para isso neste projeto.");
    expect(d.code).toBe("HTTP_403");
  });

  it("network failure is reported as internet/server not answering", () => {
    const d = describeError({ action: "carregar", error: new TypeError("Failed to fetch") });
    expect(d.cause).toBe("A internet caiu ou o servidor não respondeu a tempo.");
    expect(d.code).toBe("REDE");
  });

  it("never answers with a bare 'tente novamente'", () => {
    const d = describeError({ action: "carregar" });
    expect(`${d.what} ${d.cause} ${d.next}`.toLowerCase()).not.toContain("tente novamente");
  });
});

describe("secrets never reach the copied report", () => {
  it("removes bearer tokens, JWTs and provider keys", () => {
    const raw = "Bearer abc.def.ghi eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N sk_live_123456 access_token=XYZ123";
    const out = stripSecrets(raw);
    expect(out).not.toContain("abc.def.ghi");
    expect(out).not.toContain("eyJhbGciOiJIUzI1NiJ9");
    expect(out).not.toContain("sk_live_123456");
    expect(out).not.toContain("XYZ123");
  });

  it("report carries screen, cause, next step and code", () => {
    const d = describeError({ action: "conectar", status: 500 });
    const text = formatErrorReport(d, { screen: "/integrations", at: "2026-11-04T00:00:00Z", raw: "secret=abc" });
    expect(text).toContain("Tela: /integrations");
    expect(text).toContain("Código: HTTP_500");
    expect(text).not.toContain("abc");
  });
});
