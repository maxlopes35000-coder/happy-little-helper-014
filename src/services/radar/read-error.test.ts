import { describe, expect, it } from "vitest";
import { radarProductsReadFailure } from "./read-error";

describe("radarProductsReadFailure", () => {
  it("explains project permission failures without leaking raw database text", () => {
    const result = radarProductsReadFailure({ code: "42501", message: "secret internal detail" });
    expect(result.errorCode).toBe("42501");
    expect(result.error).toContain("permissões do projeto");
    expect(result.error).not.toContain("secret internal detail");
  });

  it("identifies a missing Radar table", () => {
    expect(radarProductsReadFailure({ code: "42P01" }).error).toContain("migration");
  });

  it("identifies schema drift", () => {
    expect(radarProductsReadFailure({ code: "PGRST204" }).error).toContain("colunas");
  });

  it("uses a safe fallback for unknown or malformed errors", () => {
    expect(radarProductsReadFailure({ message: "private" })).toEqual({
      error: "Não foi possível ler os produtos do Radar (código técnico: RADAR_PRODUCTS_READ_FAILED). Nenhum produto foi inventado.",
      errorCode: "RADAR_PRODUCTS_READ_FAILED",
    });
  });
});
