import { describe, expect, it } from "vitest";
import { clampRest, isJoined, JOIN_STATUS_LABEL, nicheRadar, planSchedule, searchGroups, validateGroup } from "./ninja-organica";
const G = (id: string, niche: string, allows_links = true) => ({ id, name: `Grupo ${id}`, niche, allows_links });
describe("ninja orgânica", () => {
  it("rest never goes below 3 minutes", () => { expect(clampRest(1)).toBe(3); expect(clampRest(10)).toBe(10); });
  it("spaces posts by the rest time", () => {
    const p = planSchedule([G("a", "receitas"), G("b", "receitas")], new Date("2026-01-01T10:00:00Z"), 3, false);
    expect(p.slots[1].at.toISOString()).toBe("2026-01-01T10:03:00.000Z");
  });
  it("moves to next day after 40 posts", () => {
    const gs = Array.from({ length: 41 }, (_, i) => G(String(i), "x"));
    const p = planSchedule(gs, new Date("2026-01-01T10:00:00Z"), 3, false);
    expect(p.slots[40].at.toISOString()).toBe("2026-01-02T10:00:00.000Z");
  });
  it("skips groups without links when post has link", () => {
    const p = planSchedule([G("a", "x", false), G("b", "x")], new Date(), 3, true);
    expect(p.slots.map((s) => s.groupId)).toEqual(["b"]); expect(p.skipped).toHaveLength(1);
  });
  it("searches by niche ignoring accents", () => { expect(searchGroups([G("a", "receitas"), G("b", "fitness")], "Recéitas")).toHaveLength(1); });
  it("radar ranks niches by count", () => { expect(nicheRadar([G("a", "x"), G("b", "y"), G("c", "y")])[0]).toEqual({ niche: "y", count: 2 }); });
  it("only accepts facebook links", () => { expect(validateGroup({ name: "a", url: "https://evil.com", niche: "x" }).url).toBeTruthy(); expect(validateGroup({ name: "a", url: "https://www.facebook.com/groups/1", niche: "x" })).toEqual({}); });

  it("trata grupo sem status como participando e exclui pedido de entrada do plano", () => {
    expect(isJoined(undefined)).toBe(true);
    expect(isJoined("member")).toBe(true);
    expect(isJoined("accepted")).toBe(true);
    expect(isJoined("requested")).toBe(false);
    expect(isJoined("declined")).toBe(false);
    expect(Object.keys(JOIN_STATUS_LABEL)).toHaveLength(4);

    const p = planSchedule(
      [
        { ...G("a", "x"), join_status: "requested" },
        { ...G("b", "x"), join_status: "accepted" },
        G("c", "x"),
      ],
      new Date(),
      3,
      false,
    );
    expect(p.slots.map((s) => s.groupId)).toEqual(["b", "c"]);
    expect(p.pendingJoin.map((g) => g.id)).toEqual(["a"]);
  });
});
