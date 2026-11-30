import { describe, expect, it } from "vitest";
import { authorizationCatalog, authorizationProgress, buildAuthorizationItem } from "./authorization-center";
import type { ProviderAdapterSpec } from "./provider-architecture";
import type { RadarSource } from "@/services/radar/sources";
import type { RadarCollection } from "@/lib/radar-data";

const now = new Date("2026-11-30T13:00:00Z");
const spec: ProviderAdapterSpec = { id: "test", radarSlug: "test", name: "Test", category: "busca", authKind: "publica_sem_chave", secretNames: [], cacheTtlMinutes: 60, qualityTier: "observado_verificado", supportsCommercialAutomation: true, requiresExternalApproval: false, availabilityNote: "API oficial", docUrl: null };
const source: RadarSource = { id: "s1", slug: "test", name: "Test", kind: "api_oficial", delivers: "Buscas", coverage: "BR", doc_url: null, site_url: null, doc_confirmed: true, cadence_minutes: 60, daily_quota: null, quota_unit: null, credential_env: [], collector_status: "pronto", state: "conectada", last_ok_at: "2026-11-30T12:55:00Z", last_error: null, next_run_at: null, quota_day: null, quota_used_today: 0, sort_order: 1 };
const run: RadarCollection = { id: "r1", source_id: "s1", started_at: "2026-11-30T12:54:00Z", finished_at: "2026-11-30T12:55:00Z", status: "sucesso", rows_written: 27, quota_used: 1, error: null, trigger: "cron" };
const input = { spec, source, collections: [run], historyVerified: true, now };

describe("Central de Autorizações — evidência real", () => {
  it("valida somente coleta concluída com 27 linhas reais frescas", () => {
    const item = buildAuthorizationItem(input);
    expect(item.state).toBe("validated");
    expect(item.rows).toBe(27);
  });
  it("zero linhas não vira uma linha nem conexão validada", () => {
    const item = buildAuthorizationItem({ ...input, collections: [{ ...run, rows_written: 0 }] });
    expect(item.rows).toBe(0);
    expect(item.state).toBe("configured");
  });
  it("histórico ausente mantém contagem indisponível", () => {
    const item = buildAuthorizationItem({ ...input, collections: [] });
    expect(item.rows).toBeNull();
    expect(item.state).toBe("configured");
  });
  it("falha na leitura não inventa progresso ou linhas", () => {
    const item = buildAuthorizationItem({ ...input, historyVerified: false });
    expect(item.rows).toBeNull();
    expect(item.state).toBe("configured");
    expect(authorizationProgress([item], false)).toBeNull();
  });
  it("conector configurado sozinho não comprova conexão", () => {
    expect(buildAuthorizationItem({ spec, collections: [], historyVerified: true, configuration: { configured: true, note: "OAuth" }, now }).state).toBe("configured");
  });
  it("configuração atual do servidor prevalece sobre catálogo antigo sem credencial", () => {
    expect(buildAuthorizationItem({ ...input, source: { ...source, state: "aguardando_credenciais" }, configuration: { configured: true, note: "OAuth verificado no servidor" } }).state).toBe("configured");
  });
  it("autorização externa é obrigatória para Reddit mesmo com linha supostamente conectada", () => {
    const reddit = authorizationCatalog([]).find((s) => s.id === "reddit");
    if (!reddit) throw new Error("Reddit ausente");
    const item = buildAuthorizationItem({ ...input, spec: reddit, configuration: { configured: true, note: "Credencial declarada" } });
    expect(item.state).toBe("approval");
    expect(item.rows).toBeNull();
    expect(item.lastSync).toBeNull();
  });
  it("GA4 Measurement ID aguarda OAuth para leitura", () => {
    expect(buildAuthorizationItem({ ...input, configuration: { configured: false, awaitingOAuth: true, note: "Measurement ID" } }).state).toBe("approval");
  });
  it("expiração exige credenciais renovadas mesmo com histórico de sucesso", () => {
    expect(buildAuthorizationItem({ ...input, source: { ...source, state: "expirada" } }).state).toBe("credentials");
  });
  it("fonte sem coletor tem desenvolvimento pendente", () => {
    expect(buildAuthorizationItem({ ...input, source: { ...source, state: "planejado", collector_status: "planejado" }, collections: [] }).state).toBe("collector");
  });
  it("modo assistido não vira coleta comercial", () => {
    expect(buildAuthorizationItem({ ...input, spec: { ...spec, authKind: "assistido_manual", supportsCommercialAutomation: false }, source: null, collections: [] }).state).toBe("unavailable");
  });
  it("coleta desatualizada não permanece verde", () => {
    const item = buildAuthorizationItem({ ...input, source: { ...source, last_ok_at: "2026-11-29T12:55:00Z" } });
    expect(item.stale).toBe(true);
    expect(item.state).toBe("configured");
  });
  it("última falha prevalece sobre sucesso anterior", () => {
    const item = buildAuthorizationItem({ ...input, collections: [run, { ...run, id: "r2", started_at: "2026-11-30T12:59:00Z", status: "erro", rows_written: 0, error: "Falha" }] });
    expect(item.state).toBe("configured");
    expect(item.rows).toBe(0);
  });
  it("relatório real valida e quantifica apenas as listas retornadas", () => {
    const item = buildAuthorizationItem({ spec, collections: [], historyVerified: true, configuration: { configured: true, note: "API", report: { rows: 12, fetchedAt: "2026-11-30T12:59:00Z" } }, now });
    expect(item.state).toBe("validated");
    expect(item.rows).toBe(12);
  });
  it("preserva fontes já cadastradas sem duplicar as do registro universal", () => {
    const catalog = authorizationCatalog([source, { ...source, id: "s2", slug: "reddit" }]);
    expect(catalog.filter((s) => s.radarSlug === "test")).toHaveLength(1);
    expect(catalog.filter((s) => s.id === "reddit")).toHaveLength(1);
  });
});