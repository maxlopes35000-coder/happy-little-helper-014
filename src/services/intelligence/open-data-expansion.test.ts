import { describe, expect, it } from "vitest";
import { classifyProviderStatus, UNIVERSAL_PROVIDER_REGISTRY } from "./provider-architecture";

const EXPANSION_IDS = [
  "ibge_sidra",
  "bcb_sgs",
  "eurostat",
  "oecd_sdmx",
  "un_comtrade",
  "gdelt_events",
  "us_census",
  "bls_public_data",
] as const;

describe("catálogo de expansão de fontes oficiais abertas", () => {
  it("registra os oito provedores da primeira rodada sem duplicar IDs", () => {
    const ids = UNIVERSAL_PROVIDER_REGISTRY.map((provider) => provider.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of EXPANSION_IDS) expect(ids).toContain(id);
  });

  it("mantém documentação oficial e descreve corretamente o estágio de cada coletor", () => {
    for (const id of EXPANSION_IDS) {
      const provider = UNIVERSAL_PROVIDER_REGISTRY.find((item) => item.id === id);
      expect(provider).toBeDefined();
      expect(provider?.docUrl).toMatch(/^https:\/\//);
      if (id === "ibge_sidra" || id === "bcb_sgs") {
        expect(provider?.availabilityNote).toMatch(/integrada ao coletor|coletor integrado/i);
      } else {
        expect(provider?.availabilityNote).toMatch(/coletor ainda pendente/i);
      }
    }
  });

  it("não declara fonte nova como conectada sem coleta real", () => {
    for (const id of EXPANSION_IDS) {
      const provider = UNIVERSAL_PROVIDER_REGISTRY.find((item) => item.id === id)!;
      const audit = classifyProviderStatus({ spec: provider, rowsObserved: 0, now: new Date("2026-12-07T12:00:00.000Z") });
      expect(audit.status).not.toBe("conectada_funcionando");
      expect(audit.rowsObserved).toBe(0);
    }
  });

  it("distingue fontes públicas sem chave das que exigem chave gratuita", () => {
    const byId = new Map(UNIVERSAL_PROVIDER_REGISTRY.map((item) => [item.id, item]));
    expect(byId.get("ibge_sidra")?.authKind).toBe("publica_sem_chave");
    expect(byId.get("eurostat")?.authKind).toBe("publica_sem_chave");
    expect(byId.get("oecd_sdmx")?.authKind).toBe("publica_sem_chave");
    expect(byId.get("un_comtrade")?.secretNames).toContain("UN_COMTRADE_API_KEY");
    expect(byId.get("us_census")?.secretNames).toContain("US_CENSUS_API_KEY");
  });
});
