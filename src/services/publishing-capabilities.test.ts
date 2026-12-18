import { describe, expect, it } from "vitest";
import {
  canAutomateNow,
  capabilityOf,
  MODE_LABEL,
  PUBLISHING_CAPABILITIES,
  serverSideChannels,
} from "./publishing-capabilities";

describe("capacidades de publicação", () => {
  it("marca Kwai e grupos do Facebook como assistidos", () => {
    expect(capabilityOf("kwai").mode).toBe("assisted");
    expect(capabilityOf("facebook_group").mode).toBe("assisted");
    expect(capabilityOf("kwai").serverSide).toBe(false);
  });

  it("traz Instagram, Página do Facebook e YouTube como envio no servidor", () => {
    expect(serverSideChannels()).toEqual(
      expect.arrayContaining(["instagram", "facebook_page", "youtube"]),
    );
    expect(serverSideChannels()).not.toContain("tiktok");
  });

  it("TikTok é oficial mas não roda no servidor sem auditoria", () => {
    const tiktok = capabilityOf("tiktok");
    expect(tiktok.mode).toBe("official");
    expect(tiktok.serverSide).toBe(false);
  });

  it("nada é automatizado agora enquanto a conexão oficial não existe", () => {
    for (const item of PUBLISHING_CAPABILITIES) {
      expect(canAutomateNow(item.channel, false)).toBe(false);
    }
    expect(canAutomateNow("instagram", true)).toBe(true);
    expect(canAutomateNow("kwai", true)).toBe(false);
  });

  it("todo canal tem rótulo de modo e um requisito não vazio", () => {
    for (const item of PUBLISHING_CAPABILITIES) {
      expect(MODE_LABEL[item.mode]).toBeTruthy();
      expect(item.requirement.length).toBeGreaterThan(10);
    }
  });
});
