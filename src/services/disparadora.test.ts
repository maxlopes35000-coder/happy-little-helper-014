import { describe, expect, it } from "vitest";
import {
  cycleComplete,
  DISPARADORA_CHANNELS,
  hasErrors,
  nextGapMs,
  nextPendingItem,
  reopenCycle,
  validateItem,
  validateSession,
} from "./disparadora";

describe("canais da Disparadora", () => {
  it("inclui os canais pedidos e marca o Kwai sem compositor web", () => {
    const ids = DISPARADORA_CHANNELS.map((c) => c.id);
    expect(ids).toEqual(
      expect.arrayContaining(["tiktok", "kwai", "facebook_page", "facebook_group", "instagram", "youtube"]),
    );
    expect(DISPARADORA_CHANNELS.find((c) => c.id === "kwai")?.composer).toBeNull();
  });
});

describe("validação da sessão", () => {
  it("aceita nome e intervalo válidos", () => {
    expect(hasErrors(validateSession({ name: "Lançamento", minGapSeconds: 30, maxGapSeconds: 120 }))).toBe(false);
  });

  it("recusa nome curto e intervalo invertido", () => {
    const errors = validateSession({ name: "x", minGapSeconds: 120, maxGapSeconds: 30 });
    expect(errors.name).toBeTruthy();
    expect(errors.maxGapSeconds).toBeTruthy();
  });

  it("recusa intervalo abaixo de 10 segundos", () => {
    const errors = validateSession({ name: "Teste", minGapSeconds: 5, maxGapSeconds: 20 });
    expect(errors.minGapSeconds).toBeTruthy();
  });
});

describe("validação do item", () => {
  const base = {
    channel: "tiktok" as const,
    body: "Confira a oferta",
    mediaType: "none" as const,
    mediaUrl: "",
    creatorAssetId: null,
    targetLabel: "",
    targetUrl: "",
  };

  it("aceita um post de texto sem mídia", () => {
    expect(hasErrors(validateItem(base))).toBe(false);
  });

  it("exige mídia quando o tipo não é none", () => {
    const errors = validateItem({ ...base, mediaType: "video" });
    expect(errors.mediaUrl).toBeTruthy();
  });

  it("aceita asset do cofre sem link", () => {
    expect(hasErrors(validateItem({ ...base, mediaType: "image", creatorAssetId: "asset-1" }))).toBe(false);
  });

  it("recusa link de mídia sem https", () => {
    const errors = validateItem({ ...base, mediaType: "image", mediaUrl: "http://exemplo.com/a.jpg" });
    expect(errors.mediaUrl).toBeTruthy();
  });
});

describe("intervalo entre posts", () => {
  it("fica dentro do mínimo e do máximo", () => {
    expect(nextGapMs(30, 60, () => 0)).toBe(30_000);
    expect(nextGapMs(30, 60, () => 0.999999)).toBe(60_000);
  });

  it("corrige máximo menor que o mínimo", () => {
    expect(nextGapMs(60, 10, () => 0)).toBe(60_000);
  });
});

describe("ordem da fila", () => {
  it("pega o pendente de menor posição", () => {
    const items = [
      { id: "b", position: 2, status: "pending" as const },
      { id: "a", position: 1, status: "pending" as const },
      { id: "c", position: 0, status: "published" as const },
    ];
    expect(nextPendingItem(items)?.id).toBe("a");
  });

  it("devolve null quando não há pendente", () => {
    expect(nextPendingItem([{ id: "a", position: 1, status: "published" as const }])).toBeNull();
  });

  it("fecha a volta quando tudo foi publicado ou pulado", () => {
    expect(cycleComplete([{ status: "published" }, { status: "skipped" }])).toBe(true);
    expect(cycleComplete([{ status: "published" }, { status: "pending" }])).toBe(false);
    expect(cycleComplete([{ status: "published" }, { status: "failed" }])).toBe(true);
  });

  it("reabre a volta preservando os itens", () => {
    const reopened = reopenCycle([{ id: "a", status: "published" as const }]);
    expect(reopened[0]?.status).toBe("pending");
  });
});
