import { describe, expect, it } from "vitest";
import {
  createRuntimeHealthReport,
  normalizeRuntimeEnvironment,
  toSafeObservabilityEvent,
  validateRequiredEnvironment,
} from "./stage12-runtime";

describe("Stage 12 runtime controls", () => {
  const observedAt = "2026-09-17T20:00:00.000Z";

  it("normalizes unknown environments safely", () => {
    expect(normalizeRuntimeEnvironment("staging")).toBe("staging");
    expect(normalizeRuntimeEnvironment("production")).toBe("production");
    expect(normalizeRuntimeEnvironment("invalid")).toBe("development");
    expect(normalizeRuntimeEnvironment(undefined)).toBe("development");
  });

  it("aggregates health without inventing execution evidence", () => {
    const report = createRuntimeHealthReport("staging", [
      { name: "build", status: "pass", observedAt },
      { name: "e2e", status: "blocked", observedAt, detail: "external provider unavailable" },
    ], observedAt);

    expect(report.health).toBe("degraded");
    expect(report.environment).toBe("staging");
    expect(report.observedAt).toBe(observedAt);
    expect(report.checks).toHaveLength(2);
  });

  it("requires configured variables only for production", () => {
    expect(validateRequiredEnvironment("testing", {}, ["DATABASE_URL"])).toEqual({ valid: true, missing: [] });
    expect(validateRequiredEnvironment("production", { DATABASE_URL: "" }, ["DATABASE_URL"])).toEqual({
      valid: false,
      missing: ["DATABASE_URL"],
    });
    expect(validateRequiredEnvironment("production", { DATABASE_URL: "postgres://configured" }, ["DATABASE_URL"])).toEqual({
      valid: true,
      missing: [],
    });
  });

  it("redacts secrets from observability details", () => {
    const safe = toSafeObservabilityEvent({
      event: "request.completed",
      requestId: "req_123",
      observedAt,
      environment: "production",
      outcome: "success",
      detail: {
        route: "/api/v1/events",
        authorization: "Bearer secret-token",
        nested: { apiKey: "ninja_live_secret" },
      },
    });

    expect(safe.detail).toEqual({
      route: "/api/v1/events",
      authorization: "[REDACTED]",
      nested: { apiKey: "[REDACTED]" },
    });
  });
});
