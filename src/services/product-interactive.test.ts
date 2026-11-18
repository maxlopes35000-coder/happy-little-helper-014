import { describe, expect, it } from "vitest";
import { normalizeDoc, normalizeIllustration, illustrationPrompt } from "./product-doc";
import { interactiveStats, renderInteractiveHtml, safeImageSrc } from "./product-interactive";
import { imageKind, renderProductPdf } from "@/lib/product-pdf";

const PID = "11111111-2222-3333-4444-555555555555";
const doc = normalizeDoc({
  intro: "Olá",
  chapters: [{ id: "c1", title: "Planejar <script>", objective: "Organizar", sections: [{ heading: "Passos", body: "- Item A\n- Item B" }], exercises: ["Qual seu objetivo?"], illustration: { path: `${PID}/ia/x.png`, alt: "Mapa" } }],
});
// 1x1 PNG
const PNG = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));

describe("ilustrações", () => {
  it("aceita só caminho de mídia do projeto", () => {
    expect(normalizeIllustration({ path: `${PID}/ia/a.jpg`, alt: "" })?.alt).toBe("Ilustração do capítulo");
    expect(normalizeIllustration({ path: "https://x.com/a.png", alt: "a" })).toBeUndefined();
    expect(normalizeIllustration({ path: `${PID}/../b.png` })).toBeUndefined();
  });
  it("prompt proíbe texto e pessoas reais", () => {
    expect(illustrationPrompt({ title: "Foco", objective: "" }, "Livro")).toMatch(/Sem texto.*sem pessoas reais/);
  });
  it("detecta PNG e recusa outros formatos", () => {
    expect(imageKind(PNG)).toBe("png");
    expect(imageKind(new Uint8Array([1, 2, 3, 4, 5]))).toBeNull();
  });
  it("PDF embute a ilustração e conta as que faltam", async () => {
    const ok = await renderProductPdf({ title: "T", productType: "ebook", doc, images: { c1: PNG } });
    expect(ok.stats.illustrations).toBe(1);
    const miss = await renderProductPdf({ title: "T", productType: "ebook", doc });
    expect(miss.stats.missingIllustrations).toBe(1);
  });
});

describe("versão interativa", () => {
  it("escapa texto, salva respostas localmente e não carrega nada de fora", () => {
    const html = renderInteractiveHtml({ title: "T", productType: "checklist", doc, buildId: "b1", images: { c1: "data:image/png;base64,AAAA" } });
    expect(html).not.toContain("<script>\"");
    expect(html).toContain("Planejar &lt;script&gt;");
    expect(html).toContain('data-save="cap-1-ex-0"');
    expect(html).toContain("default-src 'none'");
    expect(html).toContain('src="data:image/png;base64,AAAA"');
  });
  it("recusa imagem remota", () => {
    expect(safeImageSrc("https://evil.com/a.png")).toBeNull();
  });
  it("conta itens marcáveis só em checklist", () => {
    expect(interactiveStats(doc, "checklist")).toMatchObject({ exercises: 1, checks: 2, illustrations: 1 });
    expect(interactiveStats(doc, "ebook").checks).toBe(0);
  });
});
