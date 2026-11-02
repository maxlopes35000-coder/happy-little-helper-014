import { describe, expect, it } from "vitest";
import { defaultUsageRights, EMPTY_FILTER, filterVault, formatBytes, nextVersionName, projectsUsingAsset, rightsReady, summarizeProject, vaultTotals, type VaultAsset } from "./creator-library";

const a = (p: Partial<VaultAsset>): VaultAsset => ({ id: "x", name: "Arquivo", type: "image", source: "upload", productId: null, rights: "nao_informado", createdAt: "2026-11-01", size: null, duration: null, ...p });

describe("cofre de mídia", () => {
  it("só arquivos feitos pela IA do app chegam marcados como da IA", () => {
    expect(defaultUsageRights("ai_image")).toBe("gerado_ia");
    expect(defaultUsageRights("ai_scene")).toBe("gerado_ia");
    expect(defaultUsageRights("upload")).toBe("nao_informado");
    expect(defaultUsageRights("image_editor")).toBe("nao_informado");
  });

  it("direito não informado nunca conta como pronto para anunciar", () => {
    expect(rightsReady("nao_informado")).toBe(false);
    expect(rightsReady("proprio")).toBe(true);
  });

  it("filtra por tipo, produto, direito e nome sem acento", () => {
    const list = [
      a({ id: "1", name: "Vídeo do bolo", type: "video", productId: "p1", rights: "proprio" }),
      a({ id: "2", name: "Foto bolo", type: "image", productId: null }),
      a({ id: "3", name: "Trilha", type: "audio", productId: "p2", rights: "licenciado" }),
    ];
    expect(filterVault(list, { ...EMPTY_FILTER, type: "video" }).map((x) => x.id)).toEqual(["1"]);
    expect(filterVault(list, { ...EMPTY_FILTER, product: "none" }).map((x) => x.id)).toEqual(["2"]);
    expect(filterVault(list, { ...EMPTY_FILTER, product: "p2" }).map((x) => x.id)).toEqual(["3"]);
    expect(filterVault(list, { ...EMPTY_FILTER, rights: "pending" }).map((x) => x.id)).toEqual(["2"]);
    expect(filterVault(list, { ...EMPTY_FILTER, query: "video" }).map((x) => x.id)).toEqual(["1"]);
  });

  it("totais contam tamanho só de arquivos com tamanho conhecido", () => {
    const t = vaultTotals([a({ size: 1000 }), a({ size: null, type: "video", rights: "proprio" })]);
    expect(t).toMatchObject({ total: 2, image: 1, video: 1, pendingRights: 1, bytes: 1000, bytesKnown: 1 });
    expect(formatBytes(null)).toBe("—");
    expect(formatBytes(2048)).toBe("2 KB");
  });
});

describe("projetos", () => {
  const video = { id: "v", name: "Reels", kind: "video", aspect: "9:16", updated_at: "", timeline: { version: 1, clips: [{ id: "c1", assetId: "a1", in: 0, out: 4 }, { id: "c2", assetId: "gone", in: 0, out: 2 }], texts: [], audio: [{ id: "s", assetId: "a2", kind: "music", start: 0, in: 0, out: 3, volume: 1 }] } };
  const image = { id: "i", name: "Post", kind: "image", aspect: "1:1", updated_at: "", timeline: { version: 1, background: "#000", layers: [{ id: "l", type: "image", assetId: "a1" }] } };

  it("mostra quais projetos usam um arquivo antes de apagar", () => {
    expect(projectsUsingAsset("a1", [video, image]).map((p) => p.id)).toEqual(["v", "i"]);
    expect(projectsUsingAsset("a2", [video, image]).map((p) => p.id)).toEqual(["v"]);
    expect(projectsUsingAsset("zzz", [video, image])).toEqual([]);
  });

  it("resumo conta arquivos que sumiram em vez de esconder", () => {
    const s = summarizeProject(video, new Set(["a1", "a2"]));
    expect(s.missingFiles).toBe(1);
    expect(s.kind).toBe("video");
  });

  it("nova versão continua a numeração", () => {
    expect(nextVersionName("Reels bolo", ["Reels bolo"])).toBe("Reels bolo (versão 2)");
    expect(nextVersionName("Reels bolo (versão 2)", ["Reels bolo", "Reels bolo (versão 2)", "Reels bolo (versão 3)"])).toBe("Reels bolo (versão 4)");
  });
});
