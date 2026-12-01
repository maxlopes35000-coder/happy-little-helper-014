import { describe, expect, it } from "vitest";
import { buildMonthGrid, composeBlockedReason, composeUrl, duplicateForChannels, formatCheck, localDayKey, parseMonthParam, PLAYBOOK, trackingSummary } from "./distribution-channels";
import { CHANNELS } from "./distribution-queue";

describe("Bloco 4 — canais e modos de publicação", () => {
  it("todo canal da fila tem modo definido e nenhum promete publicação automática", () => {
    for (const c of CHANNELS) {
      expect(PLAYBOOK[c.id]).toBeDefined();
      expect(["assistida", "manual"]).toContain(PLAYBOOK[c.id].mode);
    }
  });

  it("grupos de terceiros nunca têm automação", () => {
    for (const c of CHANNELS.filter((x) => x.kind === "third_party")) expect(PLAYBOOK[c.id].officialAutoNote).toContain("sempre envio manual");
  });

  it("X abre o compositor oficial já preenchido", () => {
    const u = new URL(composeUrl("x", "Olá mundo", "https://a.com/o?utm_source=x")!);
    expect(u.hostname).toBe("twitter.com");
    expect(u.searchParams.get("text")).toBe("Olá mundo");
    expect(u.searchParams.get("url")).toBe("https://a.com/o?utm_source=x");
  });

  it("canal que exige link não abre sem link e explica o motivo", () => {
    expect(composeUrl("linkedin", "texto", null)).toBeNull();
    expect(composeBlockedReason("linkedin", null)).toContain("Adicione um link");
    expect(composeUrl("linkedin", "texto", "https://a.com")).toContain("linkedin.com/sharing/share-offsite");
  });

  it("Instagram, TikTok e YouTube são manuais (sem link de publicação na web)", () => {
    expect(composeUrl("instagram", "a", "https://a.com")).toBeNull();
    expect(composeUrl("tiktok", "a", null)).toBeNull();
    expect(composeBlockedReason("youtube", null)).toBeNull();
  });

  it("limite do X conta o link como 23 caracteres e avisa quando passa", () => {
    const body = "a".repeat(250);
    expect(formatCheck("x", body, "https://site.com/" + "b".repeat(200))).toMatchObject({ limit: 280, used: 275, over: false });
    expect(formatCheck("x", body + "c".repeat(10), "https://a.com")).toMatchObject({ over: true });
    expect(formatCheck("blog", "x".repeat(99999), null)).toMatchObject({ limit: null, over: false });
  });

  it("duplicar gera rascunhos com link rastreado próprio de cada canal, sem repetir o original", () => {
    const out = duplicateForChannels({ body: "t", link_url: "https://a.com/o", utm_campaign: "Lançamento", creator_asset_id: null }, ["instagram", "linkedin", "instagram", "x"], "instagram");
    expect(out.map((o) => o.channel)).toEqual(["linkedin", "x"]);
    expect(out.every((o) => o.status === "draft" && o.scheduled_for === null)).toBe(true);
    expect(new URL(out[0]!.final_url!).searchParams.get("utm_source")).toBe("linkedin");
    expect(new URL(out[1]!.final_url!).searchParams.get("utm_campaign")).toBe("lancamento");
  });
});

describe("calendário", () => {
  it("dia local respeita o fuso (UTC-3)", () => {
    expect(localDayKey("2026-12-02T01:00:00Z", 180)).toBe("2026-12-01");
  });
  it("mês inválido volta para o mês atual", () => {
    expect(parseMonthParam("2026-13", new Date(2026, 11, 5))).toEqual([2026, 11]);
    expect(parseMonthParam("2027-02", new Date())).toEqual([2027, 1]);
  });
  it("grade começa na segunda, semanas completas, cancelados e sem data ficam fora, publicado vai no dia da publicação", () => {
    const g = buildMonthGrid([
      { id: "a", status: "scheduled", scheduled_for: "2026-12-10T15:00:00Z", published_at: null },
      { id: "b", status: "published", scheduled_for: "2026-12-03T15:00:00Z", published_at: "2026-12-04T15:00:00Z" },
      { id: "c", status: "canceled", scheduled_for: "2026-12-10T15:00:00Z", published_at: null },
      { id: "d", status: "draft", scheduled_for: null, published_at: null },
    ], 2026, 11, 180);
    expect(g[0]![0]!.key).toBe("2026-11-30"); // 1/12/2026 é terça
    expect(g.every((w) => w.length === 7)).toBe(true);
    const days = g.flat();
    expect(days.find((d) => d.key === "2026-12-10")!.items).toEqual(["a"]);
    expect(days.find((d) => d.key === "2026-12-04")!.items).toEqual(["b"]);
    expect(days.find((d) => d.key === "2026-12-03")!.items).toEqual([]);
  });
});

describe("rastreamento", () => {
  it("conta só publicados e separa os sem link rastreado", () => {
    const s = trackingSummary([
      { status: "published", final_url: "https://a.com?utm_source=x", published_url: "https://x.com/p/1", channel: "x" },
      { status: "published", final_url: null, published_url: null, channel: "instagram" },
      { status: "scheduled", final_url: "https://a.com", published_url: null, channel: "x" },
    ]);
    expect(s).toMatchObject({ published: 2, publishedTracked: 1, publishedUntracked: 1, publishedWithAddress: 1 });
    expect(s.channels).toEqual([{ channel: "x", published: 1, tracked: 1 }, { channel: "instagram", published: 1, tracked: 0 }]);
  });
});
