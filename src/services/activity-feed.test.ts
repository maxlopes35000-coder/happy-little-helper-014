import { describe, expect, it } from "vitest";
import { buildActivity, groupByDay } from "./activity-feed";

const since = "2026-10-01T00:00:00Z";

describe("atividade recente", () => {
  it("venda paga entra na data do pagamento, com valor e moeda", () => {
    const ev = buildActivity({ orders: [{ id: "o1", status: "paid", amount_cents: 9700, currency: "BRL", data_kind: "OBSERVED", created_at: "2026-10-10T10:00:00Z", paid_at: "2026-10-10T10:05:00Z" }] }, since);
    expect(ev).toHaveLength(1);
    expect(ev[0]!.at).toBe("2026-10-10T10:05:00Z");
    expect(ev[0]!.title).toContain("Venda confirmada");
    expect(ev[0]!.title).toContain("97,00");
  });

  it("linhas de demonstração nunca entram", () => {
    const ev = buildActivity({
      orders: [{ id: "o", status: "paid", amount_cents: 100, currency: "BRL", data_kind: "DEMO", created_at: "2026-10-10T10:00:00Z", paid_at: "2026-10-10T10:00:00Z" }],
      campaigns: [{ id: "c", name: "Demo", channel: "meta", status: "active", data_kind: "DEMO", created_at: "2026-10-10T10:00:00Z" }],
    }, since);
    expect(ev).toEqual([]);
  });

  it("só mostra o que aconteceu dentro do período", () => {
    const ev = buildActivity({ alerts: [
      { id: "a1", title: "Velho", severity: "info", resolved: false, created_at: "2026-09-01T00:00:00Z" },
      { id: "a2", title: "Novo", severity: "warning", resolved: true, created_at: "2026-10-05T00:00:00Z" },
    ] }, since);
    expect(ev.map((e) => e.id)).toEqual(["alert-a2"]);
  });

  it("recomendação da IA só aparece quando foi aplicada", () => {
    const ev = buildActivity({ aiAudit: [
      { id: "x", suggested_action: "teto", response_summary: null, applied: false, created_at: "2026-10-05T00:00:00Z" },
      { id: "y", suggested_action: "teto", response_summary: null, applied: true, created_at: "2026-10-06T00:00:00Z" },
    ] }, since);
    expect(ev.map((e) => e.id)).toEqual(["ai-y"]);
  });

  it("ordena do mais novo para o mais antigo e agrupa por dia", () => {
    const ev = buildActivity({ creatorProjects: [
      { id: "p1", name: "A", kind: "video", created_at: "2026-10-05T12:00:00Z" },
      { id: "p2", name: "B", kind: "image", created_at: "2026-10-07T12:00:00Z" },
    ] }, since);
    expect(ev.map((e) => e.id)).toEqual(["creator-p2", "creator-p1"]);
    const groups = groupByDay(ev, new Date("2026-10-07T15:00:00Z"));
    expect(groups[0]!.day).toBe("Hoje");
    expect(groups).toHaveLength(2);
  });
});
