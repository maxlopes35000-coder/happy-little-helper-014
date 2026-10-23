import { describe, expect, it } from "vitest";
import { analyzeObservedAd, buildModelingBrief, clampSaturationRange, parseAdLibraryReference, publicAdLibraryUrl } from "./ad-library-reference";
import { classifySaturation } from "./meta-ad-library-intelligence";

describe("Biblioteca de Anúncios — importar referência", () => {
  it("aceita link público da Ad Library e ID numérico", () => {
    expect(parseAdLibraryReference("https://www.facebook.com/ads/library/?active_status=all&id=1234567890")?.libraryId).toBe("1234567890");
    expect(parseAdLibraryReference("987654321")?.libraryUrl).toBe(publicAdLibraryUrl("987654321"));
  });

  it("recusa links de outros sites, http e páginas que não são a Ad Library", () => {
    expect(parseAdLibraryReference("https://evil.example/ads/library/?id=1234567890")).toBeNull();
    expect(parseAdLibraryReference("http://www.facebook.com/ads/library/?id=1234567890")).toBeNull();
    expect(parseAdLibraryReference("https://www.facebook.com/somepage?id=1234567890")).toBeNull();
  });

  it("o link guardado nunca carrega token de acesso", () => {
    const ref = parseAdLibraryReference("https://www.facebook.com/ads/library/?id=1234567890&access_token=SECRET");
    expect(ref?.libraryUrl).not.toContain("access_token");
  });
});

describe("Modelar — só estrutura, nunca texto de terceiros", () => {
  it("o brief enviado ao Editor não contém o texto observado", () => {
    const observed = "Últimas vagas hoje! Depoimento real de cliente com desconto exclusivo de 50%";
    const brief = buildModelingBrief({ libraryId: "1234567890" }, analyzeObservedAd({ observedText: observed }));
    expect(JSON.stringify(brief)).not.toContain("Últimas vagas hoje");
    expect(brief.gatilhos).toEqual(expect.arrayContaining(["urgência", "oferta", "prova"]));
  });
});

describe("Índice de saturação (ESTIMATIVA)", () => {
  it("faixa padrão de referência é 20 a 60 anúncios ativos", () => {
    expect(classifySaturation(19).label).toBe("BAIXA CONCORRÊNCIA");
    expect(classifySaturation(20).label).toBe("FAIXA SAUDÁVEL");
    expect(classifySaturation(60).label).toBe("FAIXA SAUDÁVEL");
    expect(classifySaturation(61).label).toBe("SATURADO");
  });

  it("faixa é configurável e o máximo nunca fica abaixo do mínimo", () => {
    expect(clampSaturationRange(30, 10)).toEqual({ healthyMin: 30, healthyMax: 30 });
    expect(classifySaturation(25, { healthyMin: 30, healthyMax: 80 }).label).toBe("BAIXA CONCORRÊNCIA");
  });
});
