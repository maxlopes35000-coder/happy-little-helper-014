import { describe, expect, it } from "vitest";
import { createProjectErrorMessage } from "./create-project";

describe("mensagem de erro ao criar projeto", () => {
  it("explica quando o projeto foi criado sem id", () => {
    expect(createProjectErrorMessage(new Error("projeto_criado_sem_id"))).toContain("Recarregue");
  });

  it("explica falta de permissão", () => {
    expect(createProjectErrorMessage(new Error("new row violates row-level security policy"))).toContain("permissão");
  });

  it("explica função ausente no banco", () => {
    expect(createProjectErrorMessage(new Error('function public.create_ninja_organization does not exist'))).toContain("migrations");
  });

  it("nunca devolve mensagem vazia", () => {
    expect(createProjectErrorMessage(undefined).length).toBeGreaterThan(20);
    expect(createProjectErrorMessage(new Error("")).length).toBeGreaterThan(20);
  });
});
