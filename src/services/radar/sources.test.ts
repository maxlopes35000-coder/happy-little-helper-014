import { describe, expect, it } from "vitest";
import { badgeFor, freshness, freshnessLabel, manualCollectBlockReason, missingCredentials, sourceIndicator } from "./sources";

const now = new Date("2026-11-01T20:00:00Z");
const minsAgo = (m: number) => new Date(now.getTime() - m * 60_000).toISOString();

describe("source evidence indicator", () => {
  it("never marks connected green without a valid observed collection date", () => {
    expect(sourceIndicator({ state: "conectada", last_ok_at: null })).toBe("espera");
    expect(sourceIndicator({ state: "conectada", last_ok_at: "invalid" })).toBe("espera");
    expect(sourceIndicator({ state: "conectada", last_ok_at: "2026-11-17T00:00:00Z" })).toBe("ok");
  });
  it("expired authorization is an error even when an earlier collection succeeded", () => {
    expect(sourceIndicator({ state: "expirada", last_ok_at: "2026-11-17T00:00:00Z" })).toBe("erro");
  });
});

describe("freshness", () => {
  it("never shows AO VIVO for an external source, even with fresh data", () => {
    expect(freshness({ lastCollectedAt: minsAgo(2), cadenceMinutes: 1440, sourceSlug: "nager_feriados", now }).state).toBe("recente");
    expect(freshnessLabel({ lastCollectedAt: minsAgo(2), cadenceMinutes: 1440, sourceSlug: "nager_feriados", now })).not.toContain("AO VIVO");
  });

  it("shows AO VIVO only for a real-time source with data from the last 15 minutes", () => {
    expect(freshness({ lastCollectedAt: minsAgo(10), cadenceMinutes: null, sourceSlug: "minhas_vendas", now }).state).toBe("ao_vivo");
    expect(freshness({ lastCollectedAt: minsAgo(16), cadenceMinutes: null, sourceSlug: "minhas_vendas", now }).state).toBe("recente");
  });

  it("turns DESATUALIZADO and switches the point off after 2x the cadence", () => {
    const f = freshness({ lastCollectedAt: minsAgo(2 * 1440 + 1), cadenceMinutes: 1440, now });
    expect(f.state).toBe("desatualizado");
    expect(f.brightness).toBe(0);
    expect(freshness({ lastCollectedAt: minsAgo(2 * 1440 - 1), cadenceMinutes: 1440, now }).state).toBe("recente");
  });

  it("labels with the real cadence", () => {
    expect(freshnessLabel({ lastCollectedAt: minsAgo(120), cadenceMinutes: 1440, now })).toBe("Atualizado há 2 h · atualiza todo dia");
    expect(freshnessLabel({ lastCollectedAt: null, cadenceMinutes: 1440, now })).toBe("Nenhuma coleta ainda");
  });
});

describe("badgeFor", () => {
  it("prefers DEMONSTRAÇÃO, then waiting, then stale", () => {
    expect(badgeFor({ demo: true, hasData: true })).toBe("DEMONSTRAÇÃO");
    expect(badgeFor({ hasData: false })).toBe("AGUARDANDO CONEXÃO");
    expect(badgeFor({ hasData: true, stale: true })).toBe("DESATUALIZADO");
    expect(badgeFor({ hasData: true, sourceType: "manual" })).toBe("MANUAL");
    expect(badgeFor({ hasData: true, sourceType: "observado" })).toBe("OBSERVADO");
  });
});

describe("manual collection guard", () => {
  const base = { collector_status: "pronto" as const, state: "conectada" as const, daily_quota: 10000, quota_used_today: 0, quota_day: "2026-11-01" };
  it("refuses within the 10-minute cooldown", () => {
    expect(manualCollectBlockReason({ source: base, lastStartedAt: minsAgo(3), running: false, now })).toMatch(/Espere 7 min/);
    expect(manualCollectBlockReason({ source: base, lastStartedAt: minsAgo(11), running: false, now })).toBeNull();
  });
  it("refuses when the daily quota is used up, a run is in progress, or credentials are missing", () => {
    expect(manualCollectBlockReason({ source: { ...base, quota_used_today: 10000 }, lastStartedAt: null, running: false, now })).toMatch(/cota/);
    expect(manualCollectBlockReason({ source: base, lastStartedAt: null, running: true, now })).toMatch(/andamento/);
    expect(manualCollectBlockReason({ source: { ...base, state: "aguardando_credenciais" }, lastStartedAt: null, running: false, now })).toMatch(/credencial/);
    expect(manualCollectBlockReason({ source: { ...base, collector_status: "planejado" }, lastStartedAt: null, running: false, now })).toMatch(/planejada/);
  });
  it("lists only the missing secret names", () => {
    expect(missingCredentials({ credential_env: ["YOUTUBE_API_KEY"] }, () => false)).toEqual(["YOUTUBE_API_KEY"]);
    expect(missingCredentials({ credential_env: ["YOUTUBE_API_KEY"] }, () => true)).toEqual([]);
  });
});
