import { describe, expect, it } from "vitest";
import { addImageLayer, addShapeLayer, addTextLayer, EMPTY_DOC, hitTest, parseImageDoc, reorderLayer, snap, updateLayer } from "./image-doc";

describe("editor de imagem", () => {
  it("imagem horizontal entra inteira num formato vertical", () => {
    const d = addImageLayer(EMPTY_DOC, "i", "a1", 1600, 900, "9:16");
    const l = d.layers[0]!;
    expect(l.type).toBe("image");
    expect(l.w).toBeLessThanOrEqual(0.9);
  });

  it("modo preencher cobre o quadro todo", () => {
    const d = addImageLayer(EMPTY_DOC, "i", "a1", 1600, 900, "9:16", "cover");
    // 1600x900 cobrindo 1080x1920 precisa de largura > 1 (passa das bordas)
    expect(d.layers[0]!.w).toBeGreaterThan(1);
  });

  it("clique acerta a camada de cima, inclusive girada", () => {
    let d = addShapeLayer(EMPTY_DOC, "fundo", "rect");
    d = addShapeLayer(d, "selo", "circle");
    expect(hitTest(d, "1:1", 0.5, 0.5)?.id).toBe("selo");
    d = updateLayer(d, "selo", { hidden: true });
    expect(hitTest(d, "1:1", 0.5, 0.5)?.id).toBe("fundo");
    expect(hitTest(d, "1:1", 0.02, 0.02)).toBeNull();
    d = updateLayer(d, "fundo", { rotation: 90 });
    // retângulo 0.5 x 0.3 girado 90° vira 0.3 x 0.5: ponto (0.5, 0.72) acerta
    expect(hitTest(d, "1:1", 0.5, 0.72)?.id).toBe("fundo");
  });

  it("ordem das camadas", () => {
    let d = addTextLayer(EMPTY_DOC, "a", "A");
    d = addTextLayer(d, "b", "B");
    d = addTextLayer(d, "c", "C");
    expect(reorderLayer(d, "c", "back").layers.map((l) => l.id)).toEqual(["c", "a", "b"]);
    expect(reorderLayer(d, "a", 1).layers.map((l) => l.id)).toEqual(["b", "a", "c"]);
  });

  it("encaixa no centro do quadro", () => {
    const s = snap(0.505, 0.3, 0.1, 0.1);
    expect(s.x).toBe(0.5);
    expect(s.guides.v).toEqual([0.5]);
    expect(s.y).toBe(0.3);
  });

  it("carregar descarta camada de arquivo apagado e cor inválida", () => {
    const d = parseImageDoc({ background: "blue", layers: [{ id: "x", type: "image", assetId: "sumiu" }, { id: "t", type: "text", text: "Oi", color: "vermelho" }] }, new Set());
    expect(d.background).toBe("#0D0E12");
    expect(d.layers.map((l) => l.id)).toEqual(["t"]);
    expect(d.layers[0]!.type === "text" && d.layers[0]!.color).toBe("#FFFFFF");
  });
});
