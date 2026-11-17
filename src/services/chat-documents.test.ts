import { describe, expect, it } from "vitest";
import { composeDocumentMessage, documentFormat, limitDocumentText } from "./chat-documents";

describe("private chat documents", () => {
  it("recognizes PDF and DOCX, not executable files", () => {
    expect(documentFormat("Livro.PDF", "application/pdf")).toBe("pdf");
    expect(documentFormat("Notas.docx", "")).toBe("docx");
    expect(documentFormat("programa.exe", "application/octet-stream")).toBeNull();
  });
  it("keeps the existing 18000 character document cap and declares partial reading", () => {
    const result = limitDocumentText("á".repeat(18001));
    expect(result.text).toHaveLength(18000);
    expect(result.partial).toBe(true);
  });
  it("does not claim scanned/empty documents were read", () => {
    expect(() => limitDocumentText(" \u0000 ")).toThrow("Não foi encontrado texto legível");
  });
  it("keeps 24000 characters and partial provenance for combined attachments", () => {
    const result = composeDocumentMessage("Resumo", [{ name: "a.pdf", text: "a".repeat(18000) }, { name: "b.docx", text: "b".repeat(18000) }], false);
    expect(result.text).toHaveLength(24000);
    expect(result.partial).toBe(true);
    expect(result.text.endsWith("não afirmar leitura integral dos anexos.]")).toBe(true);
  });
  it("preserves accents and the declared extraction scope", () => {
    const result = composeDocumentMessage("", [{ name: "a.docx", text: "Ação e coração", partial: true, note: "somente texto principal" }], false);
    expect(result.text).toContain("Ação e coração");
    expect(result.text).toContain("PARCIAL — somente texto principal");
  });
});