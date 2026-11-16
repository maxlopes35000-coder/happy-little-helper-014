import { describe, it, expect } from "vitest";
import { abertura, distanciaCamera, amortecer, etapaDe, pixelRatioMax, proximoNivel } from "./progresso";

describe("D5 história do Núcleo", () => {
  it("monta, abre e remonta (reversível)", () => {
    expect(abertura(0)).toBe(0); expect(abertura(0.1)).toBe(0);
    expect(abertura(0.6)).toBe(1); expect(abertura(1)).toBe(0);
  });
  it("câmera mergulha e recua", () => {
    expect(distanciaCamera(0)).toBe(9); expect(distanciaCamera(0.82)).toBeCloseTo(4.2, 1); expect(distanciaCamera(1)).toBe(9);
  });
  it("amortecimento igual em qualquer FPS", () => {
    const a60 = amortecer(amortecer(0, 1, 1000 / 60), 1, 1000 / 60); const a30 = amortecer(0, 1, 1000 / 30);
    expect(a30).toBeCloseTo(a60, 5);
  });
  it("6 etapas", () => { expect(etapaDe(0)).toBe(0); expect(etapaDe(0.99)).toBe(5); expect(etapaDe(1)).toBe(5); });
  it("baixo/estático sem 3D; FPS baixo só desce", () => {
    expect(pixelRatioMax("baixa")).toBeNull(); expect(pixelRatioMax("alta")).toBe(1.5);
    expect(proximoNivel("alta", 30)).toBe("media"); expect(proximoNivel("media", 30)).toBe("baixa"); expect(proximoNivel("media", 60)).toBe("media");
  });
});
