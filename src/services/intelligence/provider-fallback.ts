import type { ProviderAuditRecord } from "./provider-architecture";

export type FallbackFamily =
  | "busca"
  | "atencao_video"
  | "ofertas_marketplace"
  | "visibilidade_competitiva"
  | "noticias"
  | "contexto_macro";

export type FallbackReadiness =
  | "pronta"
  | "precisa_conectar"
  | "aguardando_coleta"
  | "aguarda_aprovacao"
  | "coletor_pendente"
  | "indisponivel";

export type ProviderFallbackCandidate = {
  providerId: string;
  name: string;
  readiness: FallbackReadiness;
  independenceGroup: string;
  independentEvidence: boolean;
  qualityTier: ProviderAuditRecord["spec"]["qualityTier"];
  reason: string;
};

export type ProviderFallbackPlan = {
  failedProviderId: string;
  families: FallbackFamily[];
  readyAlternatives: ProviderFallbackCandidate[];
  connectableAlternatives: ProviderFallbackCandidate[];
  blockedAlternatives: ProviderFallbackCandidate[];
  note: string;
};

// Grouped by the signal the source can contribute, not by vendor marketing claims.
// Different families are complementary evidence, not interchangeable sales metrics.
const PROVIDER_FAMILIES: Record<string, FallbackFamily[]> = {
  google_ads_planejador: ["busca"],
  google_trends_rss: ["busca"],
  google_trends_api: ["busca"],
  search_console: ["busca"],
  youtube_populares: ["atencao_video"],
  tiktok_creative_center: ["atencao_video"],
  vidiq: ["atencao_video"],
  ml_tendencias: ["ofertas_marketplace"],
  amazon_afiliados: ["ofertas_marketplace"],
  shopee_afiliados: ["ofertas_marketplace"],
  ebay_browse: ["ofertas_marketplace"],
  hotmart_mercado: ["ofertas_marketplace"],
  semrush: ["visibilidade_competitiva"],
  similarweb: ["visibilidade_competitiva"],
  ahrefs: ["visibilidade_competitiva"],
  openseo: ["visibilidade_competitiva"],
  gdelt_news: ["noticias"],
  reddit_data_api: ["noticias"],
  wikimedia_interesse: ["noticias"],
  banco_mundial: ["contexto_macro"],
  nager_feriados: ["contexto_macro"],
  ibge_sidra: ["contexto_macro"],
  ibge_localidades: ["contexto_macro"],
  bcb_sgs: ["contexto_macro"],
};

const INDEPENDENCE_GROUP: Record<string, string> = {
  google_ads_planejador: "google",
  google_trends_rss: "google",
  google_trends_api: "google",
  search_console: "google",
  youtube_populares: "google",
  tiktok_creative_center: "tiktok",
  vidiq: "vidiq",
  ml_tendencias: "mercado_livre",
  amazon_afiliados: "amazon",
  shopee_afiliados: "shopee",
  ebay_browse: "ebay",
  hotmart_mercado: "hotmart",
  semrush: "semrush",
  similarweb: "similarweb",
  ahrefs: "ahrefs",
  openseo: "openseo",
  gdelt_news: "gdelt",
  reddit_data_api: "reddit",
  wikimedia_interesse: "wikimedia",
  banco_mundial: "world_bank",
  nager_feriados: "nager",
  ibge_sidra: "ibge",
  ibge_localidades: "ibge",
  bcb_sgs: "banco_central",
};

const PRIORITY: Record<string, number> = {
  google_trends_rss: 10,
  google_ads_planejador: 20,
  google_trends_api: 30,
  youtube_populares: 10,
  tiktok_creative_center: 20,
  ml_tendencias: 10,
  ebay_browse: 20,
  amazon_afiliados: 30,
  shopee_afiliados: 40,
  hotmart_mercado: 50,
  semrush: 10,
  ahrefs: 20,
  similarweb: 30,
  openseo: 40,
  gdelt_news: 10,
  wikimedia_interesse: 20,
  reddit_data_api: 30,
  banco_mundial: 10,
  nager_feriados: 20,
  ibge_sidra: 15,
  ibge_localidades: 30,
  bcb_sgs: 25,
};

function readinessOf(record: ProviderAuditRecord): FallbackReadiness {
  if (record.status === "conectada_funcionando" && record.syncState === "sincronizada" && record.rowsObserved > 0) return "pronta";
  if (record.status === "indisponivel_descontinuada") return "indisponivel";
  if (record.status === "dependente_aprovacao") return "aguarda_aprovacao";
  if (record.syncState === "aguardando_coleta") return "aguardando_coleta";
  if (record.syncState === "sem_coletor") return "coletor_pendente";
  if (record.status === "sem_credenciais") return "precisa_conectar";
  if (record.status === "parcialmente_funcional" || record.syncState === "erro" || record.syncState === "desatualizada") return "precisa_conectar";
  return "coletor_pendente";
}

function readinessReason(readiness: FallbackReadiness): string {
  switch (readiness) {
    case "pronta": return "Coleta real fresca com linhas observadas.";
    case "precisa_conectar": return "Alternativa identificada, mas requer credencial ou correção antes do uso.";
    case "aguardando_coleta": return "Coletor disponível, mas ainda sem amostra real; não pode ser usado como fallback até validar linhas e atualização.";
    case "aguarda_aprovacao": return "Depende de aprovação, contrato ou permissão do provedor.";
    case "coletor_pendente": return "Fonte catalogada, mas o coletor ainda não está implementado/validado.";
    case "indisponivel": return "Não há automação comercial permitida/disponível nesta modalidade.";
  }
}

/**
 * Produces a transparent failover shortlist. It never starts a collection or treats
 * complementary signals as equivalent; the caller must check readiness before routing.
 */
export function buildProviderFallbackPlan(input: {
  failedProviderId: string;
  records: readonly ProviderAuditRecord[];
  maxAlternatives?: number;
}): ProviderFallbackPlan {
  const families = PROVIDER_FAMILIES[input.failedProviderId] ?? [];
  const maxAlternatives = Math.max(1, Math.min(10, input.maxAlternatives ?? 3));
  const records = input.records
    .filter((r) => r.spec.id !== input.failedProviderId && families.some((family) => PROVIDER_FAMILIES[r.spec.id]?.includes(family)))
    .sort((a, b) => (PRIORITY[a.spec.id] ?? 100) - (PRIORITY[b.spec.id] ?? 100) || a.spec.name.localeCompare(b.spec.name));

  const readinessOrder: Record<FallbackReadiness, number> = {
    pronta: 0,
    precisa_conectar: 1,
    aguardando_coleta: 2,
    coletor_pendente: 3,
    aguarda_aprovacao: 4,
    indisponivel: 5,
  };
  const allCandidates = records.map((record): ProviderFallbackCandidate => {
    const readiness = readinessOf(record);
    const independenceGroup = INDEPENDENCE_GROUP[record.spec.id] ?? record.spec.id;
    const failedGroup = INDEPENDENCE_GROUP[input.failedProviderId] ?? input.failedProviderId;
    return {
      providerId: record.spec.id,
      name: record.spec.name,
      readiness,
      independenceGroup,
      independentEvidence: independenceGroup !== failedGroup,
      qualityTier: record.spec.qualityTier,
      reason: readinessReason(readiness),
    };
  });
  // Prefer proven, fresh evidence first, then candidates that can be connected or
  // collected. Apply maxAlternatives once to the combined shortlist, not per bucket.
  const candidates = allCandidates
    .sort((a, b) => readinessOrder[a.readiness] - readinessOrder[b.readiness]
      || (PRIORITY[a.providerId] ?? 100) - (PRIORITY[b.providerId] ?? 100)
      || a.name.localeCompare(b.name))
    .slice(0, maxAlternatives);

  const readyAlternatives = candidates.filter((c) => c.readiness === "pronta");
  const connectableAlternatives = candidates.filter((c) => c.readiness === "precisa_conectar" || c.readiness === "coletor_pendente" || c.readiness === "aguardando_coleta");
  const blockedAlternatives = candidates.filter((c) => c.readiness === "aguarda_aprovacao" || c.readiness === "indisponivel");

  return {
    failedProviderId: input.failedProviderId,
    families,
    readyAlternatives,
    connectableAlternatives,
    blockedAlternatives,
    note: readyAlternatives.length
      ? "Use fontes prontas como evidência complementar; mantenha a origem da falha registrada e não converta atenção/busca em vendas."
      : "Nenhum fallback pronto foi comprovado. Conecte/autorize uma alternativa ou mantenha o resultado como cobertura insuficiente; não invente dados.",
  };
}
