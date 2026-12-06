import { describe, expect, it } from "vitest";
import { buildTodoList, secretInventory } from "./project-secrets";

const none = { presentNames: new Set<string>(), redirectRefused: [], connectedIds: new Set<string>() };

describe("secretInventory", () => {
  it("reports only names and presence, never values", () => {
    const rows = secretInventory(new Set(["META_APP_ID"]));
    const meta = rows.find((r) => r.requirement.integrationId === "meta-ads")!;
    expect(meta.secrets).toEqual([{ name: "META_APP_ID", present: true }, { name: "META_APP_SECRET", present: false }]);
    expect(meta.complete).toBe(false);
  });
});

describe("buildTodoList", () => {
  it("a refused Google return address is the first thing to do", () => {
    const list = buildTodoList({ ...none, redirectRefused: [{ integrationId: "google-analytics", name: "Google Analytics", redirectUri: "https://x.app/api/integrations/oauth/callback" }] });
    expect(list[0]!.id).toBe("redirect:google-analytics");
    expect(list[0]!.copyText).toBe("https://x.app/api/integrations/oauth/callback");
  });

  it("an integration with all keys present produces no task", () => {
    const list = buildTodoList({ ...none, presentNames: new Set(["META_APP_ID", "META_APP_SECRET"]) });
    expect(list.some((i) => i.integrationId === "meta-ads")).toBe(false);
  });

  it("a connected integration produces no task", () => {
    const list = buildTodoList({ ...none, connectedIds: new Set(["stripe"]) });
    expect(list.some((i) => i.integrationId === "stripe")).toBe(false);
  });

  it("copies only the missing server-side variable names", () => {
    const list = buildTodoList({ ...none, presentNames: new Set(["META_APP_ID"]) });
    expect(list.find((i) => i.integrationId === "meta-ads")!.copyText).toBe("META_APP_SECRET");
  });

  it("includes YouTube Data API as a server-side Radar credential", () => {
    const row = secretInventory(new Set()).find((r) => r.requirement.integrationId === "youtube-radar")!;
    expect(row.secrets).toEqual([{ name: "YOUTUBE_API_KEY", present: false }]);
    const todo = buildTodoList(none).find((item) => item.integrationId === "youtube-radar")!;
    expect(todo.steps.join(" ")).toContain("Environment Variables");
    expect(todo.steps.join(" ")).not.toContain("Lovable");
    expect(todo.copyText).toBe("YOUTUBE_API_KEY");
    expect(todo.storageUrl).toBe("https://vercel.com/dashboard");
  });

  it("payments (Stripe) come after free ad/analytics connections", () => {
    const list = buildTodoList(none);
    const ids = list.map((i) => i.integrationId);
    expect(ids.indexOf("meta-ads")).toBeLessThan(ids.indexOf("stripe"));
  });
});
