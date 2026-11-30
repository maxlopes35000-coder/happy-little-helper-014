import { describe, expect, it } from "vitest";
import { UNIVERSAL_PROVIDER_REGISTRY, classifyProviderStatus, type ProviderAuditRecord } from "./provider-architecture";
import { buildProviderFallbackPlan } from "./provider-fallback";

const NOW = new Date("2026-11-30T12:00:00.000Z");

function record(id: string, status: ProviderAuditRecord["status"], syncState: ProviderAuditRecord["syncState"], rowsObserved = 0): ProviderAuditRecord {
  const spec = UNIVERSAL_PROVIDER_REGISTRY.find((item) => item.id === id);
  if (!spec) throw new Error(`Missing provider spec: ${id}`);
  return {
    spec, status, syncState, rowsObserved, lastUpdatedAt: status === "conectada_funcionando" ? "2026-11-30T11:30:00.000Z" : null,
    cadenceMinutes: spec.cacheTtlMinutes || null, dailyQuota: null, quotaUsedToday: 0, quotaUnit: null,
    lastError: null, reason: "test fixture",
  };
}

describe("Catálogo ampliado e fallback multi-fonte", () => {
  it("cadastra GDELT como fonte pública e aguarda a primeira coleta real", () => {
    const spec = UNIVERSAL_PROVIDER_REGISTRY.find((item) => item.id === "gdelt_news");
    expect(spec?.authKind).toBe("publica_sem_chave");
    expect(spec?.secretNames).toEqual([]);
    expect(spec?.radarSlug).toBe("gdelt_news");
    const status = classifyProviderStatus({ spec: spec!, liveSource: { collector_status: "pronto" } as never, now: NOW });
    expect(status.status).toBe("configurada_sem_dados");
    expect(status.syncState).toBe("aguardando_coleta");
    expect(status.reason).toMatch(/primeira coleta real/);
  });

  it("mantém Reddit bloqueado para uso comercial até aprovação expressa do provedor", () => {
    const spec = UNIVERSAL_PROVIDER_REGISTRY.find((item) => item.id === "reddit_data_api");
    expect(spec?.requiresExternalApproval).toBe(true);
    expect(classifyProviderStatus({ spec: spec!, now: NOW }).status).toBe("dependente_aprovacao");
  });

  it("só coloca no fallback fontes comprovadamente frescas e distingue o mesmo grupo empresarial", () => {
    const plan = buildProviderFallbackPlan({
      failedProviderId: "google_trends_rss",
      records: [
        record("google_ads_planejador", "conectada_funcionando", "sincronizada", 40),
        record("google_trends_api", "sem_credenciais", "sem_coletor"),
        record("search_console", "configurada_sem_dados", "sem_coletor"),
      ],
    });
    expect(plan.readyAlternatives.map((item) => item.providerId)).toEqual(["google_ads_planejador"]);
    expect(plan.readyAlternatives[0]?.independentEvidence).toBe(false);
    expect(plan.connectableAlternatives.map((item) => item.providerId)).toContain("google_trends_api");
    expect(plan.note).toContain("evidência complementar");
  });

  it("não confunde coletor pronto aguardando primeira amostra com fallback disponível", () => {
    const pending = record("gdelt_news", "configurada_sem_dados", "aguardando_coleta");
    const plan = buildProviderFallbackPlan({
      failedProviderId: "reddit_data_api",
      records: [pending],
    });
    expect(plan.readyAlternatives).toHaveLength(0);
    expect(plan.connectableAlternatives[0]).toMatchObject({
      providerId: "gdelt_news",
      readiness: "aguardando_coleta",
    });
    expect(plan.connectableAlternatives[0]?.reason).toMatch(/sem amostra real/);
  });

  it("não promove fonte desatualizada, com aprovação pendente ou sem coletor para fallback pronto", () => {
    const plan = buildProviderFallbackPlan({
      failedProviderId: "semrush",
      records: [
        record("ahrefs", "sem_credenciais", "sem_coletor"),
        record("similarweb", "dependente_aprovacao", "sem_coletor"),
        record("openseo", "configurada_sem_dados", "sem_coletor"),
      ],
    });
    expect(plan.readyAlternatives).toHaveLength(0);
    expect(plan.connectableAlternatives.map((item) => item.providerId)).toContain("ahrefs");
    expect(plan.blockedAlternatives.map((item) => item.providerId)).toContain("similarweb");
    expect(plan.connectableAlternatives.map((item) => item.providerId)).toContain("openseo");
  });

  it("limita o número total de alternativas e prioriza evidência pronta sobre pendências", () => {
    const plan = buildProviderFallbackPlan({
      failedProviderId: "reddit_data_api",
      maxAlternatives: 1,
      records: [
        record("gdelt_news", "configurada_sem_dados", "aguardando_coleta"),
        record("wikimedia_interesse", "conectada_funcionando", "sincronizada", 12),
      ],
    });
    const total = plan.readyAlternatives.length + plan.connectableAlternatives.length + plan.blockedAlternatives.length;
    expect(total).toBe(1);
    expect(plan.readyAlternatives.map((item) => item.providerId)).toEqual(["wikimedia_interesse"]);
    expect(plan.connectableAlternatives).toHaveLength(0);
  });

  it("retorna vazio para fonte sem família conhecida", () => {
    const records = [
      record("google_ads_planejador", "conectada_funcionando", "sincronizada", 10),
      record("google_trends_api", "conectada_funcionando", "sincronizada", 10),
      record("search_console", "conectada_funcionando", "sincronizada", 10),
    ];
    expect(buildProviderFallbackPlan({ failedProviderId: "unknown", records }).families).toEqual([]);
  });
});
