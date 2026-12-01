import { describe, expect, it } from "vitest";
import {
  EXTERNAL_PROVIDER_ADAPTERS,
  buildSearchConsoleQueryBody,
  classifyHttpApiFailure,
  coversSearchConsoleTarget,
  detectGa4ConnectionMode,
  evaluateExternalAdapterState,
  parseGa4AccountSummaries,
  parseGa4ReportRows,
  parseSearchConsoleRows,
  resolveVerifiedSearchConsoleSite,
  searchConsoleDateRange,
} from "./first-party-collectors";
import {
  PUBLISHED_FALLBACK_ORIGIN,
  getClientPublicSiteOrigin,
  normalizeHttpsOrigin,
} from "@/config/public-site-url";

describe("Search Console — resolução de propriedades verificadas e paginação", () => {
  it("rejects verified properties that do not cover the target and invalid targets", () => {
    const entries = [{ siteUrl: "https://other.example/", permissionLevel: "siteOwner" }];
    expect(resolveVerifiedSearchConsoleSite({ entries, targetUrl: "https://owned.example/" }).status).toBe("no_verified_property");
    expect(resolveVerifiedSearchConsoleSite({ entries, targetUrl: "invalid" }).status).toBe("no_verified_property");
  });
  it("exclui siteUnverifiedUser e retorna selection_required quando há múltiplas propriedades verificadas", () => {
    const res = resolveVerifiedSearchConsoleSite({
      targetUrl: "https://happy-little-helper-014.lovable.app/",
      entries: [
        { siteUrl: "https://happy-little-helper-014.lovable.app/", permissionLevel: "siteOwner" },
        { siteUrl: "sc-domain:lovable.app", permissionLevel: "siteFullUser" },
        { siteUrl: "https://nao-verificado.example.com/", permissionLevel: "siteUnverifiedUser" },
      ],
    });
    expect(res.status).toBe("selection_required");
    if (res.status === "selection_required") {
      expect(res.candidates).toEqual([
        "https://happy-little-helper-014.lovable.app/",
        "sc-domain:lovable.app",
      ]);
      expect(res.verifiedCount).toBe(2);
    }
  });

  it("aceita selectedSiteUrl apenas quando consta exatamente na lista verificada", () => {
    const entries = [
      { siteUrl: "https://happy-little-helper-014.lovable.app/", permissionLevel: "siteOwner" },
      { siteUrl: "sc-domain:lovable.app", permissionLevel: "siteFullUser" },
    ];
    const ok = resolveVerifiedSearchConsoleSite({
      entries,
      targetUrl: "https://happy-little-helper-014.lovable.app/",
      selectedSiteUrl: "https://happy-little-helper-014.lovable.app/",
    });
    expect(ok).toEqual({
      status: "selected",
      siteUrl: "https://happy-little-helper-014.lovable.app/",
      verifiedCount: 2,
    });

    const rejected = resolveVerifiedSearchConsoleSite({
      entries,
      targetUrl: "https://happy-little-helper-014.lovable.app/",
      selectedSiteUrl: "https://outro.example.com/",
    });
    expect(rejected.status).toBe("no_verified_property");
  });

  it("respeita cobertura exata de sc-domain e prefixo de URL", () => {
    expect(coversSearchConsoleTarget("sc-domain:example.com", new URL("https://sub.example.com/a"))).toBe(true);
    expect(coversSearchConsoleTarget("sc-domain:example.com", new URL("https://notexample.com/"))).toBe(false);
    expect(coversSearchConsoleTarget("https://example.com/", new URL("http://example.com/"))).toBe(false);
  });

  it("deduplica e ordena linhas do Search Console e limita paginação", () => {
    const body = buildSearchConsoleQueryBody({ startDate: "2026-11-01", endDate: "2026-11-28", dimension: "query", rowLimit: 999, startRow: -5 });
    expect(body.rowLimit).toBe(250);
    expect(body.startRow).toBe(0);

    const rows = parseSearchConsoleRows([
      { keys: ["curso marketing"], clicks: 12, impressions: 100, ctr: 0.12, position: 4.567 },
      { keys: ["curso marketing"], clicks: 20, impressions: 200, ctr: 0.1, position: 3.1 },
      { keys: ["funil de vendas"], clicks: 30, impressions: 150, ctr: 0.2, position: 2.0 },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0]!.key).toBe("funil de vendas");
    expect(rows[1]!.impressions).toBe(200);
  });

  it("calcula janela de 28 dias completos encerrando 2 dias antes da data atual", () => {
    const range = searchConsoleDateRange(28, new Date("2026-11-30T12:00:00Z"));
    expect(range).toEqual({ startDate: "2026-11-01", endDate: "2026-11-28" });
  });
});

describe("GA4 — detecção de modo (Measurement ID vs OAuth) e paginação", () => {
  it("distingue Measurement ID (envio no navegador) de token OAuth de leitura", () => {
    expect(detectGa4ConnectionMode("")).toBe("unconfigured");
    expect(detectGa4ConnectionMode("G-AB12CD34EF")).toBe("measurement_id_only");
    expect(detectGa4ConnectionMode("conn_oauth_token_value")).toBe("oauth_gateway");
  });

  it("extrai propriedades GA4 sem duplicatas e pagina relatórios", () => {
    const props = parseGa4AccountSummaries({
      accountSummaries: [
        {
          displayName: "Conta Principal",
          propertySummaries: [
            { property: "properties/123456", displayName: "NINJA PROMAX" },
            { property: "properties/123456", displayName: "Duplicada" },
            { property: "properties/invalid", displayName: "Ignorar" },
          ],
        },
      ],
    });
    expect(props).toHaveLength(1);
    expect(props[0]!.propertyId).toBe("123456");

    const report = parseGa4ReportRows(
      {
        rowCount: 3,
        rows: [
          { dimensionValues: [{ value: "Organic Search" }], metricValues: [{ value: "40" }, { value: "30" }, { value: "120" }, { value: "2" }] },
          { dimensionValues: [{ value: "Direct" }], metricValues: [{ value: "15" }, { value: "12" }, { value: "45" }, { value: "0" }] },
        ],
      },
      { limit: 2, offset: 0 },
    );
    expect(report.rows[0]!.dimension).toBe("Organic Search");
    expect(report.hasMore).toBe(true);
    expect(report.nextOffset).toBe(2);
  });
});

describe("Falhas de autorização, rate limit e adaptadores externos fail-closed", () => {
  it("classifica 401/403 como não-retentáveis e 429 respeitando Retry-After", () => {
    expect(classifyHttpApiFailure(401).retryable).toBe(false);
    expect(classifyHttpApiFailure(403)).toMatchObject({ kind: "forbidden_access", retryable: false });
    expect(classifyHttpApiFailure(429, "120")).toMatchObject({ kind: "rate_limited", retryable: true, retryAfterSeconds: 120 });
  });

  it("bloqueia Similarweb/Ahrefs/OpenSEO/vidIQ em modo fail-closed e isola conectores do ChatGPT", () => {
    for (const id of ["similarweb", "ahrefs", "openseo", "vidiq"] as const) {
      const adapter = EXTERNAL_PROVIDER_ADAPTERS.find((a) => a.id === id);
      expect(adapter).toBeDefined();
      const evalRes = evaluateExternalAdapterState(adapter!, () => false);
      expect(evalRes.canExecuteInApp).toBe(false);
      expect(evalRes.status).toBe("somente_assistido");
      expect(adapter!.externalSurfaceNotice.toLowerCase()).toContain("chatgpt");
    }

    const ml = EXTERNAL_PROVIDER_ADAPTERS.find((a) => a.id === "ml_tendencias")!;
    expect(evaluateExternalAdapterState(ml, () => false).status).toBe("sem_credencial_app");
    expect(evaluateExternalAdapterState(ml, () => true).canExecuteInApp).toBe(true);
  });
});

describe("URL pública centralizada (preparação sem ativar domínio provisório)", () => {
  it("rejeita HTTP inseguro e usa o domínio publicado atual como fallback seguro", () => {
    expect(normalizeHttpsOrigin("http://ninjapromaxhq.com")).toBeNull();
    expect(normalizeHttpsOrigin("https://exemplo.com/rota/extra")).toBe("https://exemplo.com");
    expect(getClientPublicSiteOrigin(null)).toBe(PUBLISHED_FALLBACK_ORIGIN);
    expect(PUBLISHED_FALLBACK_ORIGIN).toBe("https://happy-little-helper-014.lovable.app");
  });
});