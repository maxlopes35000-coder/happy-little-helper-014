import { describe, expect, it } from "vitest";
import { addText, captionsFromSegments, EMPTY_TIMELINE, locate, moveClip, newClip, parseTimeline, pickExportMime, replaceCaptions, speechWindows, splitAt, totalDuration, trimClip, type EditorAsset, type Timeline } from "./video-timeline";

const vid: EditorAsset = { id: "a1", kind: "video", name: "v.mp4", path: "p/v.mp4", duration: 10 };
const img: EditorAsset = { id: "a2", kind: "image", name: "i.jpg", path: "p/i.jpg", duration: null };
const base = (): Timeline => ({ ...EMPTY_TIMELINE, clips: [newClip("c1", vid), newClip("c2", img)] });

describe("linha do tempo do editor de vídeo", () => {
  it("duração = soma dos cortes (imagem entra com 3 s)", () => {
    expect(totalDuration(base())).toBe(13);
  });

  it("encontra o corte e o segundo do arquivo original", () => {
    expect(locate(base(), 4)).toMatchObject({ index: 0, local: 4 });
    expect(locate(base(), 11)).toMatchObject({ index: 1, start: 10, local: 1 });
    expect(locate(base(), 13)).toMatchObject({ index: 1 });
    expect(locate(base(), 14)).toBeNull();
  });

  it("dividir cria dois pedaços que somam o original", () => {
    const t = splitAt(base(), 4, "c1b");
    expect(t.clips.map((c) => [c.id, c.in, c.out])).toEqual([["c1", 0, 4], ["c1b", 4, 10], ["c2", 0, 3]]);
    expect(totalDuration(t)).toBe(13);
  });

  it("não divide quando sobraria pedaço menor que 0,1 s", () => {
    const t = base();
    expect(splitAt(t, 0.05, "x")).toBe(t);
  });

  it("aparar respeita o tamanho do arquivo", () => {
    const t = trimClip(base(), "c1", { in: -2, out: 50 }, 10);
    expect(t.clips[0]).toMatchObject({ in: 0, out: 10 });
    const t2 = trimClip(base(), "c1", { in: 9.99 }, 10);
    expect(t2.clips[0]!.out - t2.clips[0]!.in).toBeGreaterThanOrEqual(0.1 - 1e-9);
  });

  it("reordena cortes", () => {
    expect(moveClip(base(), "c2", 0).clips.map((c) => c.id)).toEqual(["c2", "c1"]);
  });

  it("texto novo fica dentro do vídeo", () => {
    const t = addText(base(), "t1", "Oferta", 12, "titulo", 5);
    expect(t.texts[0]).toMatchObject({ start: 12, end: 17 });
  });
});

describe("legendas automáticas", () => {
  it("corta no trecho mais silencioso e marca janelas mudas", () => {
    // 0.1 s por quadro: 2 s de fala, 0.3 s de silêncio, 2 s de fala, depois 1 s mudo
    const rms = [...Array(20).fill(0.2), 0, 0, 0, ...Array(20).fill(0.2), ...Array(10).fill(0)];
    const w = speechWindows(rms, 0.1, { minSec: 1.5, maxSec: 3 });
    expect(w[0]!.end).toBeCloseTo(2.0, 5);
    expect(w.at(-1)!.silent).toBe(true);
    expect(w.filter((x) => !x.silent).length).toBeGreaterThanOrEqual(2);
  });

  it("quebra o texto em linhas curtas dentro do tempo da janela", () => {
    let n = 0;
    const caps = captionsFromSegments([{ start: 2, end: 6, text: "Hoje eu vou te mostrar como fazer um bolo de cenoura perfeito" }], () => `k${n++}`, 24);
    expect(caps.length).toBeGreaterThan(1);
    expect(caps[0]!.start).toBe(2);
    expect(caps.at(-1)!.end).toBe(6);
    expect(caps.every((c) => c.text.length <= 24 && c.role === "caption")).toBe(true);
  });

  it("refazer legendas troca só as do trecho", () => {
    let n = 0;
    const t0 = replaceCaptions(base(), 0, 13, captionsFromSegments([{ start: 0, end: 2, text: "um" }, { start: 11, end: 12, text: "dois" }], () => `a${n++}`));
    const t1 = replaceCaptions(t0, 0, 10, captionsFromSegments([{ start: 1, end: 2, text: "novo" }], () => `b${n++}`));
    expect(t1.texts.map((x) => x.text)).toEqual(["novo", "dois"]);
  });
});

describe("carregar e exportar", () => {
  it("descarta itens de arquivos que não existem mais", () => {
    const t = parseTimeline({ clips: [{ id: "c", assetId: "a1", in: 0, out: 2 }, { id: "d", assetId: "sumiu", in: 0, out: 2 }], texts: [{ id: "t", text: "oi", start: 0, end: 1, color: "red" }] }, new Set(["a1"]));
    expect(t.clips.map((c) => c.id)).toEqual(["c"]);
    expect(t.texts[0]!.color).toBe("#FFFFFF");
  });

  it("prefere MP4 e cai para WebM", () => {
    expect(pickExportMime((m) => m.startsWith("video/mp4"))?.ext).toBe("mp4");
    expect(pickExportMime((m) => m === "video/webm")?.ext).toBe("webm");
    expect(pickExportMime(() => false)).toBeNull();
  });
});
