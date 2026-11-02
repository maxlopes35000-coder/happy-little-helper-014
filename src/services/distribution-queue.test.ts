import { describe, expect, it } from "vitest";
import { bucketOf, buildTrackedUrl, channelInfo, summarizeQueue, validatePost, validatePublishedUrl } from "./distribution-queue";

describe("publishing queue", () => {
  it("adiciona UTM mantendo outros parâmetros e trocando utm antigo", () => {
    const u = new URL(buildTrackedUrl("https://site.com/oferta?ref=abc&utm_source=velho", "instagram", "Black Friday 2026")!);
    expect(u.searchParams.get("ref")).toBe("abc");
    expect(u.searchParams.get("utm_source")).toBe("instagram");
    expect(u.searchParams.get("utm_medium")).toBe("social");
    expect(u.searchParams.get("utm_campaign")).toBe("black-friday-2026");
  });

  it("recusa link sem https", () => {
    expect(buildTrackedUrl("http://site.com", "instagram", null)).toBeNull();
    expect(buildTrackedUrl("site.com", "instagram", null)).toBeNull();
  });

  it("grupos de terceiros são sempre manuais e usam meio group", () => {
    expect(channelInfo("whatsapp_group").kind).toBe("third_party");
    expect(new URL(buildTrackedUrl("https://a.com", "whatsapp_group", null)!).searchParams.get("utm_medium")).toBe("group");
  });

  it("agendar exige data futura", () => {
    const now = Date.parse("2026-11-02T12:00:00Z");
    expect(validatePost({ channel: "x", body: "oi", link_url: "", utm_campaign: "", scheduled_for: null, status: "scheduled" }, now).scheduled_for).toBeDefined();
    expect(validatePost({ channel: "x", body: "oi", link_url: "", utm_campaign: "", scheduled_for: "2026-11-01T12:00:00Z", status: "scheduled" }, now).scheduled_for).toBeDefined();
    expect(validatePost({ channel: "x", body: "oi", link_url: "", utm_campaign: "", scheduled_for: "2026-11-03T12:00:00Z", status: "scheduled" }, now)).toEqual({});
  });

  it("publicado em canal próprio exige o endereço do post; grupo de terceiros não", () => {
    expect(validatePublishedUrl("instagram", "")).not.toBeNull();
    expect(validatePublishedUrl("whatsapp_group", "")).toBeNull();
    expect(validatePublishedUrl("instagram", "https://instagram.com/p/1")).toBeNull();
  });

  it("separa atrasados, hoje e próximos pelo dia local", () => {
    const now = new Date("2026-11-02T15:00:00Z"); // 12:00 em São Paulo (UTC-3)
    const tz = 180;
    expect(bucketOf({ id: "1", status: "scheduled", scheduled_for: "2026-11-02T14:00:00Z" }, now, tz)).toBe("atrasado");
    expect(bucketOf({ id: "2", status: "scheduled", scheduled_for: "2026-11-03T02:00:00Z" }, now, tz)).toBe("hoje"); // 23:00 local
    expect(bucketOf({ id: "3", status: "scheduled", scheduled_for: "2026-11-03T04:00:00Z" }, now, tz)).toBe("proximos");
    expect(summarizeQueue([{ id: "4", status: "published", scheduled_for: null }, { id: "5", status: "draft", scheduled_for: null }], now, tz)).toMatchObject({ publicado: 1, sem_data: 1 });
  });
});
