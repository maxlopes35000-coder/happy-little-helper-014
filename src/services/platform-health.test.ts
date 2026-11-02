import { describe, expect, it } from "vitest";
import { buildHealthChecks, healthSummary, type HealthInput } from "./platform-health";

const now = new Date("2026-11-02T23:00:00Z");
const base: HealthInput = { hasProject: true, globePoints: 108, sources: [], integrations: [], screensNotVerified: [], now };
const src = (over: Partial<NonNullable<HealthInput["sources"]>[number]>) => ({ slug: "yt", name: "YouTube", kind: "api_oficial" as const, state: "conectada" as const, collector_status: "pronto" as const, cadence_minutes: 120, last_ok_at: "2026-11-02T22:00:00Z", last_error: null, ...over });

describe("saúde da plataforma", () => {
  it("leitura que falhou vira 'não verificado', nunca 'ok'", () => {
    const checks = buildHealthChecks({ ...base, globePoints: null, sources: null, integrations: null, screensNotVerified: null, hasProject: null });
    expect(checks.every((c) => c.status === "nao_verificado")).toBe(true);
  });

  it("sem projeto é falha e aponta para a configuração inicial", () => {
    const c = buildHealthChecks({ ...base, hasProject: false }).find((x) => x.id === "projeto")!;
    expect(c.status).toBe("falha");
    expect(c.href).toBe("/onboarding");
  });

  it("globo com zero pontos é atenção; com pontos é ok", () => {
    expect(buildHealthChecks({ ...base, globePoints: 0 }).find((x) => x.id === "globo")!.status).toBe("atencao");
    expect(buildHealthChecks(base).find((x) => x.id === "globo")!.status).toBe("ok");
  });

  it("fonte sem coleta há mais que o dobro do intervalo fica atrasada", () => {
    const late = buildHealthChecks({ ...base, sources: [src({ last_ok_at: "2026-11-02T18:00:00Z" })] }).find((x) => x.id === "fonte:yt")!;
    expect(late.status).toBe("atencao");
    const fresh = buildHealthChecks({ ...base, sources: [src({})] }).find((x) => x.id === "fonte:yt")!;
    expect(fresh.status).toBe("ok");
  });

  it("fonte com erro é falha e mostra a mensagem gravada", () => {
    const c = buildHealthChecks({ ...base, sources: [src({ state: "erro", last_error: "HTTP 429" })] }).find((x) => x.id === "fonte:yt")!;
    expect(c.status).toBe("falha");
    expect(c.detail).toContain("HTTP 429");
  });

  it("Google recusando o endereço de retorno é falha; chaves faltando é atenção", () => {
    const checks = buildHealthChecks({ ...base, integrations: [
      { id: "google-analytics", name: "Google Analytics", status: "not_connected", setup: { kind: "endereco_retorno", redirectUri: "https://x/cb" } },
      { id: "meta-ads", name: "Meta Ads", status: "not_connected", setup: { kind: "faltam_chaves", keys: ["META_APP_ID"] } },
    ] });
    expect(checks.find((x) => x.id === "int:google-analytics")!.status).toBe("falha");
    expect(checks.find((x) => x.id === "int:meta-ads")!.status).toBe("atencao");
  });

  it("falhas aparecem primeiro e o resumo conta cada situação", () => {
    const checks = buildHealthChecks({ ...base, screensNotVerified: [{ label: "Globo", href: "/radar" }] });
    expect(checks[0]!.status).toBe("falha");
    expect(healthSummary(checks)).toEqual({ ok: 2, atencao: 0, falha: 1, nao_verificado: 0 });
  });
});
