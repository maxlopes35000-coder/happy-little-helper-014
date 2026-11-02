import { describe, expect, it } from "vitest";
import { accessState, durationLabel, mergeSyncLog, normalizeOutcome, summarizeSync } from "./connection-health";

const NOW = Date.parse("2026-11-02T12:00:00Z");
const iso = (days: number) => new Date(NOW + days * 86400000).toISOString();

describe("accessState", () => {
  it("never claims valid without a date", () => {
    expect(accessState({ access_token_expires_at: null, refresh_token_expires_at: null, status: "connected" }, NOW)).toBe("sem_data");
  });
  it("expired, soon (≤7 days) and valid", () => {
    expect(accessState({ access_token_expires_at: iso(-1), refresh_token_expires_at: null, status: "connected" }, NOW)).toBe("expirado");
    expect(accessState({ access_token_expires_at: iso(7), refresh_token_expires_at: null, status: "connected" }, NOW)).toBe("vence_logo");
    expect(accessState({ access_token_expires_at: iso(30), refresh_token_expires_at: null, status: "connected" }, NOW)).toBe("valido");
  });
  it("an expired access with a valid refresh renews by itself", () => {
    expect(accessState({ access_token_expires_at: iso(-1), refresh_token_expires_at: iso(60), status: "connected" }, NOW)).toBe("renovavel");
  });
  it("revoked connections are expired regardless of dates", () => {
    expect(accessState({ access_token_expires_at: iso(60), refresh_token_expires_at: null, status: "revoked" }, NOW)).toBe("expirado");
  });
});

describe("sync log", () => {
  it("maps outcomes from both Portuguese and English", () => {
    expect(normalizeOutcome("sucesso")).toBe("sucesso");
    expect(normalizeOutcome("failed")).toBe("erro");
    expect(normalizeOutcome("partial")).toBe("parcial");
    expect(normalizeOutcome("???")).toBe("outro");
  });
  it("merges newest first and counts only inside the window", () => {
    const log = mergeSyncLog(
      [{ id: "1", status: "sucesso", started_at: iso(-2), finished_at: null, rows_written: 10, error: null, trigger: "agendada", radar_sources: { name: "Nager.Date" } }],
      [{ id: "2", provider_id: "google", action: "token_refresh", outcome: "failed", created_at: iso(-0.5), safe_metadata: null }],
    );
    expect(log.map((e) => e.id)).toEqual(["a-2", "r-1"]);
    const s = summarizeSync(log, NOW - 86400000);
    expect(s).toMatchObject({ total: 1, erro: 1, sucesso: 0 });
  });
  it("duration needs an end time", () => {
    expect(durationLabel(iso(0), null)).toBeNull();
    expect(durationLabel("2026-11-02T12:00:00Z", "2026-11-02T12:00:30Z")).toBe("30 s");
  });
});
