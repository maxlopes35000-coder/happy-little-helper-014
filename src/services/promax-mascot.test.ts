import { describe, expect, it } from "vitest";
import { clampPosition, nextPromaxState, parseStoredMascot, SLEEP_AFTER_MS, tipsFor } from "./promax-mascot";
import { navigationRegistry } from "../config/navigation-registry";
import { SECTION_COLORS } from "../config/section-colors";

describe("PROMAX mascot", () => {
  it("greets only on the first visit of the session", () => {
    expect(nextPromaxState("idle", { type: "mount", firstVisitThisSession: true })).toBe("welcome");
    expect(nextPromaxState("idle", { type: "mount", firstVisitThisSession: false })).toBe("idle");
  });

  it("sleeps after 2 minutes without interaction, not before", () => {
    expect(nextPromaxState("idle", { type: "inactive", idleMs: SLEEP_AFTER_MS - 1 })).toBe("idle");
    expect(nextPromaxState("idle", { type: "inactive", idleMs: SLEEP_AFTER_MS })).toBe("sleeping");
  });

  it("never falls asleep while answering", () => {
    expect(nextPromaxState("speaking", { type: "inactive", idleMs: SLEEP_AFTER_MS * 2 })).toBe("speaking");
  });

  it("follows the chat: typing → listening, sent → thinking, streaming → speaking, done → success", () => {
    let s = nextPromaxState("idle", { type: "chat", phase: "typing" });
    expect(s).toBe("listening");
    s = nextPromaxState(s, { type: "chat", phase: "submitted" });
    expect(s).toBe("thinking");
    s = nextPromaxState(s, { type: "chat", phase: "streaming" });
    expect(s).toBe("speaking");
    expect(nextPromaxState(s, { type: "chat", phase: "ready" })).toBe("success");
    expect(nextPromaxState("thinking", { type: "chat", phase: "error" })).toBe("error");
  });

  it("wakes up on touch and returns to idle after transient states", () => {
    expect(nextPromaxState("sleeping", { type: "interact" })).toBe("welcome");
    expect(nextPromaxState("success", { type: "timeout" })).toBe("idle");
    expect(nextPromaxState("thinking", { type: "timeout" })).toBe("thinking");
  });

  it("stays inside the screen when dragged off the edge", () => {
    expect(clampPosition({ x: -50, y: 5000 }, { w: 80, h: 80 }, { w: 1280, h: 800 })).toEqual({ x: 8, y: 712 });
  });

  it("ignores broken saved positions", () => {
    expect(parseStoredMascot({ x: "a", y: 1 })).toBeNull();
    expect(parseStoredMascot({ x: 10, y: 20, minimized: true })).toEqual({ x: 10, y: 20, minimized: true, hidden: false });
  });

  it("every workspace has its own distinct color and at least one tip", () => {
    const tokens = navigationRegistry.map((m) => SECTION_COLORS[m.id]?.token);
    expect(tokens.every(Boolean)).toBe(true);
    expect(new Set(tokens).size).toBe(navigationRegistry.length);
    for (const m of navigationRegistry) expect(tipsFor(m.id).length).toBeGreaterThan(2);
  });

  it("tips never contain numbers that look like results or promises", () => {
    for (const m of navigationRegistry) {
      for (const tip of tipsFor(m.id)) {
        expect(tip).not.toMatch(/R\$|\d+\s?%|garant/i);
      }
    }
  });
});
