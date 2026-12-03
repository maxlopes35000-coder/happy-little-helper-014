import { describe, expect, test } from "vitest";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateTrackingEvent, trackingEventKey, resolveTrackingAttribution } from "../../src/services/tracking-event";
import { isNinjaLiveApiKey, isApiKeyUsable, maskApiKey } from "../../src/services/ninja-api-key-policy";
import { E2E_CRITICAL_FLOWS, hasCompleteE2EEvidence } from "../../src/services/stage13-e2e-policy";
import { redactSensitive } from "../../supabase/functions/payment-webhook/security";
import { DEFAULT_C16_MAX_MB, evaluateBuildBudget, resolveMaxBudgetBytes } from "../../src/services/c16-budget-policy";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

describe("C16 — contratos críticos de release", () => {
  test("tracking: valida evento, deduplica por projeto e resolve atribuição", () => {
    const event = {
      id: "evt-001",
      type: "purchase" as const,
      occurredAt: "2026-10-06T12:00:00.000Z",
      projectId: "project-001",
      source: "google",
      campaignId: "camp-001",
      sessionId: "sess-001",
    };
    expect(validateTrackingEvent(event)).toBe(true);
    expect(trackingEventKey(event)).toBe("project-001:evt-001");
    expect(resolveTrackingAttribution(event)).toMatchObject({ attributed: true, source: "google" });
  });

  test("segurança: API key exige formato, escopo e ciclo de vida", () => {
    const key = "ninja_live_1234567890abcdef";
    expect(isNinjaLiveApiKey(key)).toBe(true);
    expect(maskApiKey(key)).toContain("••••");
    expect(isApiKeyUsable({
      id: "k1", projectId: "p1", scopes: ["events:write"], revokedAt: null, expiresAt: null,
    }, "events:write", new Date("2026-10-06T12:00:00Z"))).toBe(true);
    expect(isApiKeyUsable({
      id: "k1", projectId: "p1", scopes: ["events:write"], revokedAt: "2026-10-05T12:00:00Z", expiresAt: null,
    }, "events:write", new Date("2026-10-06T12:00:00Z"))).toBe(false);
  });

  test("webhook: dados sensíveis são removidos dos registros", () => {
    const value = redactSensitive({
      event: "payment",
      authorization: "secret",
      nested: { card: "4111111111111111", amount: 1000 },
    }) as Record<string, unknown>;
    expect(value.authorization).toBe("[REDACTED]");
    expect((value.nested as Record<string, unknown>).card).toBe("[REDACTED]");
    expect((value.nested as Record<string, unknown>).amount).toBe(1000);
  });

  test("portão E2E: tracking, compra e segurança não podem ser esquecidos", () => {
    expect(E2E_CRITICAL_FLOWS).toContain("tracking");
    expect(E2E_CRITICAL_FLOWS).toContain("checkout-payment");
    expect(E2E_CRITICAL_FLOWS).toContain("api-v1-security");
    expect(hasCompleteE2EEvidence([])).toBe(false);
  });

  test("checkout: fluxo server-authoritative e webhook obrigatório permanecem protegidos", async () => {
    const source = await readFile(resolve(root, "src/routes/_authenticated/checkout.tsx"), "utf8");
    expect(source).toContain("Pedido idempotente");
    expect(source).toContain("Webhook necessário para confirmação");
    const crud = await readFile(resolve(root, "src/lib/ninja-crud.ts"), "utf8");
    expect(crud).toContain("server_checkout_required");
  });

  test("webhook: assinatura, event-id e deduplicação continuam no contrato", async () => {
    const source = await readFile(resolve(root, "src/services/ninja-webhook.server.ts"), "utf8");
    expect(source).toContain("x-ninja-event-id");
    expect(source).toContain("x-ninja-webhook-signature");
    expect(source).toContain("createHmac");
    expect(source).toContain("deduplicated");
  });

  test("responsividade/PWA: redução de movimento e manifest continuam presentes", async () => {
    const css = await readFile(resolve(root, "src/styles.css"), "utf8");
    const manifest = await readFile(resolve(root, "public/manifest.webmanifest"), "utf8");
    expect(css).toContain("prefers-reduced-motion");
    expect(manifest).toContain('"display"');
  });

  test("orçamento de build C16: comporta plataforma completa (150 MiB padrão), aceita expansão e avisa antes do teto", () => {
    expect(DEFAULT_C16_MAX_MB).toBe(150);
    const def = resolveMaxBudgetBytes(undefined);
    expect(def.maxTotalMb).toBe(150);

    const expanded = resolveMaxBudgetBytes("250");
    expect(expanded.maxTotalMb).toBe(250);
    expect(() => resolveMaxBudgetBytes("0")).toThrow();
    expect(() => resolveMaxBudgetBytes("-10")).toThrow();
    expect(() => resolveMaxBudgetBytes("abc")).toThrow();

    const currentPlatform = evaluateBuildBudget([
      { root: "dist/server", path: "dist/server/index.mjs", bytes: 42 * 1024 * 1024 },
      { root: "dist/client", path: "dist/client/assets/app.js", bytes: 24 * 1024 * 1024 },
    ], def.maxTotalBytes);
    expect(currentPlatform.status).toBe("pass");
    expect(currentPlatform.warning).toBe(false);
    expect(currentPlatform.totalMb).toBe(66);
    expect(currentPlatform.breakdown).toHaveLength(2);

    const nearCeiling = evaluateBuildBudget([
      { root: "dist/client", path: "dist/client/bundle.js", bytes: 135 * 1024 * 1024 },
    ], def.maxTotalBytes);
    expect(nearCeiling.status).toBe("pass");
    expect(nearCeiling.warning).toBe(true);

    const exceeded = evaluateBuildBudget([
      { root: "dist/client", path: "dist/client/huge.bin", bytes: 151 * 1024 * 1024 },
    ], def.maxTotalBytes);
    expect(exceeded.status).toBe("fail");
  });
});
