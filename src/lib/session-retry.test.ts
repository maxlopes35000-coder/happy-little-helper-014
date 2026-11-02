import { describe, expect, it, vi } from "vitest";

const refreshSession = vi.fn();
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: { refreshSession: () => refreshSession() } } }));

const { isAuthError, withSessionRetry } = await import("./session-retry");

describe("session retry", () => {
  it("reconhece sessão expirada e não confunde com outros erros", () => {
    expect(isAuthError({ code: "PGRST301", message: "JWT expired" })).toBe(true);
    expect(isAuthError({ status: 401 })).toBe(true);
    expect(isAuthError({ code: "42P01", message: "relation does not exist" })).toBe(false);
  });

  it("sessão expirada: renova uma vez e repete a leitura", async () => {
    refreshSession.mockResolvedValueOnce({ error: null });
    let calls = 0;
    const run = withSessionRetry(async () => { calls++; if (calls === 1) throw { code: "PGRST301", message: "JWT expired" }; return [1, 2]; });
    await expect(run()).resolves.toEqual([1, 2]);
    expect(calls).toBe(2);
  });

  it("se a renovação falha, mostra o erro original (não finge lista vazia)", async () => {
    refreshSession.mockResolvedValueOnce({ error: { message: "refresh failed" } });
    const run = withSessionRetry(async () => { throw { code: "PGRST301", message: "JWT expired" }; });
    await expect(run()).rejects.toMatchObject({ code: "PGRST301" });
  });

  it("erro que não é de sessão não tenta renovar", async () => {
    refreshSession.mockClear();
    const run = withSessionRetry(async () => { throw { code: "42P01" }; });
    await expect(run()).rejects.toMatchObject({ code: "42P01" });
    expect(refreshSession).not.toHaveBeenCalled();
  });
});
