import { UNIVERSAL_PROVIDER_REGISTRY, type ProviderAdapterSpec } from "./provider-architecture";
import { freshness, type RadarSource } from "@/services/radar/sources";
import type { RadarCollection } from "@/lib/radar-data";

export const AUTHORIZATION_LABELS = {
  validated: "CONECTADA E VALIDADA",
  configured: "CONFIGURADA, MAS SEM DADOS",
  approval: "AGUARDANDO AUTORIZAÇÃO EXTERNA",
  credentials: "PRECISA DE CREDENCIAIS",
  collector: "COLETOR PENDENTE",
  unavailable: "INDISPONÍVEL",
} as const;
export type AuthorizationState = keyof typeof AUTHORIZATION_LABELS;
export type ReportEvidence = { rows: number; fetchedAt: string };
export type AuthorizationConfiguration = { configured: boolean; awaitingOAuth?: boolean; note: string; report?: ReportEvidence | null };
export type AuthorizationItem = {
  spec: ProviderAdapterSpec;
  state: AuthorizationState;
  purpose: string;
  authorization: string;
  nextAction: string;
  lastSync: string | null;
  rows: number | null;
  evidenceSource: string;
  limitation: string;
  error: string | null;
  stale: boolean;
};

export const REDDIT_REQUEST_URL = "https://support.reddithelp.com/hc/en-us/requests/new?ticket_form_id=14868593862164";
export const REDDIT_POLICY_URL = "https://support.reddithelp.com/hc/en-us/articles/42728983564564-Responsible-Builder-Policy";
export const REDDIT_CHECKLIST = [
  "Descrever o uso comercial, os dados necessários e a finalidade do NINJA PROMAX no formulário oficial.",
  "Aguardar aprovação explícita do Reddit e aceitar os termos aplicáveis; enviar o pedido não libera acesso.",
  "Após aprovação, configurar o aplicativo OAuth e o retorno autorizado pelo canal seguro de configuração, nunca pelo chat.",
  "Planejar o coletor oficial com os limites, retenção e exclusão de conteúdo exigidos pelo Reddit.",
  "Validar uma resposta real da API autorizada antes de considerar a fonte conectada.",
] as const;

const REDDIT_SPEC: ProviderAdapterSpec = {
  id: "reddit", radarSlug: "reddit", name: "Reddit Data API", category: "inteligencia_competitiva",
  authKind: "oauth_servidor", secretNames: [], cacheTtlMinutes: 0, qualityTier: "sem_evidencia",
  supportsCommercialAutomation: false, requiresExternalApproval: true,
  availabilityNote: "Uso comercial depende de aprovação explícita do Reddit e dos termos aplicáveis. Nenhum coletor comercial está habilitado.",
  docUrl: REDDIT_POLICY_URL,
};

const AUTH_KIND: Record<ProviderAdapterSpec["authKind"], string> = {
  publica_sem_chave: "API/feed público oficial — sem credencial",
  connector_oauth: "Autorização OAuth pelo conector oficial",
  api_key_servidor: "Chave oficial guardada no servidor",
  oauth_servidor: "Aplicativo e autorização OAuth oficiais",
  webhook_assinado: "Webhook com assinatura validada",
  assistido_manual: "Consulta e registro manual — sem coleta automática",
};

export function authorizationCatalog(sources: readonly RadarSource[]): readonly ProviderAdapterSpec[] {
  const specs = [...UNIVERSAL_PROVIDER_REGISTRY, REDDIT_SPEC];
  const known = new Set(specs.map((s) => s.radarSlug ?? s.id));
  for (const source of sources) {
    if (known.has(source.slug)) continue;
    specs.push({
      id: source.slug, radarSlug: source.slug, name: source.name, category: "contexto",
      authKind: source.kind === "assistido" || source.kind === "manual" ? "assistido_manual" : source.credential_env.length ? "api_key_servidor" : "publica_sem_chave",
      secretNames: [], cacheTtlMinutes: source.cadence_minutes ?? 0, qualityTier: "sem_evidencia",
      supportsCommercialAutomation: source.collector_status === "pronto", requiresExternalApproval: source.kind === "aprovacao",
      availabilityNote: source.delivers, docUrl: source.doc_url,
    });
    known.add(source.slug);
  }
  return specs;
}

export function buildAuthorizationItem(input: {
  spec: ProviderAdapterSpec;
  source?: RadarSource | null;
  collections: readonly RadarCollection[];
  historyVerified: boolean;
  configuration?: AuthorizationConfiguration;
  now: Date;
}): AuthorizationItem {
  const { spec, source, configuration, now } = input;
  const last = input.historyVerified && source ? input.collections.filter((c) => c.source_id === source.id)
    .sort((a, b) => Date.parse(b.started_at) - Date.parse(a.started_at))[0] : undefined;
  const report = configuration?.report;
  const reportValid = report && Number.isInteger(report.rows) && report.rows >= 0 && Number.isFinite(Date.parse(report.fetchedAt)) && Date.parse(report.fetchedAt) <= now.getTime();
  const rows = reportValid ? report.rows : last && Number.isInteger(last.rows_written) && last.rows_written >= 0 ? last.rows_written : null;
  const lastSync = reportValid ? report.fetchedAt : source?.last_ok_at && Number.isFinite(Date.parse(source.last_ok_at)) ? source.last_ok_at : null;
  const stale = freshness({ lastCollectedAt: lastSync, cadenceMinutes: reportValid ? 15 : source?.cadence_minutes ?? spec.cacheTtlMinutes, now }).state === "desatualizado";
  const sourceSuccess = source?.state === "conectada" && last?.status === "sucesso" && Boolean(last.finished_at) && lastSync && Date.parse(lastSync) <= now.getTime();
  const validated = Boolean((reportValid || sourceSuccess) && rows !== null && rows > 0 && !stale);
  const configured = configuration?.configured || source?.state === "aguardando_primeira_coleta" || source?.state === "conectada" || source?.state === "erro" || source?.state === "cota_esgotada";
  let state: AuthorizationState;
  // No approval/collector exists in this delivery: credentials or a fabricated live row cannot unlock Reddit.
  if (spec.id === "reddit") state = "approval";
  else if (configuration?.awaitingOAuth) state = "approval";
  else if (validated) state = "validated";
  else if (configuration?.configured) state = "configured";
  else if (source?.state === "aguardando_aprovacao" || spec.requiresExternalApproval && !configured && spec.authKind !== "assistido_manual") state = "approval";
  else if (source?.state === "expirada" || source?.state === "aguardando_credenciais") state = "credentials";
  else if (configured) state = "configured";
  else if (spec.authKind === "assistido_manual" || source?.collector_status === "sem_coleta" || !spec.supportsCommercialAutomation) state = "unavailable";
  else if (configuration && !configuration.configured) state = "credentials";
  else if (!source && spec.secretNames.length) state = "credentials";
  else if (!source || source.collector_status !== "pronto") state = "collector";
  else if (spec.authKind === "publica_sem_chave") state = "configured";
  else state = "credentials";

  const actions: Record<AuthorizationState, string> = {
    validated: "Acompanhar as próximas sincronizações no fluxo existente de Fontes e Saúde.",
    configured: stale ? "Revalidar a fonte no fluxo existente: a última coleta está desatualizada." : "Consultar a fonte no fluxo existente e confirmar dados reais; configuração não comprova acesso.",
    approval: "O proprietário precisa solicitar e receber autorização oficial antes da configuração segura.",
    credentials: "Autorizar a conta ou cadastrar a credencial oficial no canal seguro de configuração; nunca no chat.",
    collector: "Desenvolvimento pendente: integrar o coletor oficial e testar sua leitura antes de ativar a fonte.",
    unavailable: "Usar apenas o modo assistido permitido; não há coleta automática habilitada para esta fonte.",
  };
  const error = source?.state === "expirada" ? "Autorização expirada: renovar pelo fluxo oficial existente."
    : source?.state === "cota_esgotada" ? "Cota esgotada: aguardar a janela do provedor."
    : source?.state === "erro" || source?.last_error || last?.error ? "Erro registrado na última sincronização; acesso atual não validado. Detalhes brutos omitidos por segurança." : null;
  const purpose = spec.id === "reddit" ? "Discussões e sinais de comunidades, somente dentro do escopo comercial aprovado." : source?.delivers ?? spec.availabilityNote;
  return {
    spec, state, purpose, authorization: AUTH_KIND[spec.authKind], nextAction: actions[state],
    lastSync: spec.id === "reddit" ? null : lastSync, rows: spec.id === "reddit" ? null : rows,
    evidenceSource: reportValid ? "OBSERVADO · resposta oficial nesta sessão; linhas das listas do relatório, não eventos totais."
      : last ? "OBSERVADO · radar_collections.rows_written da última execução no histórico carregado (até 60 coletas globais); não é total acumulado."
        : "INDISPONÍVEL · sem contagem verificada no histórico carregado; ausência não significa zero.",
    limitation: configuration?.note ?? (source ? `${source.coverage}. Coletor: ${source.collector_status === "pronto" ? "disponível" : "pendente ou sem coleta automática"}.` : spec.availabilityNote),
    error, stale,
  };
}

export function authorizationProgress(items: readonly AuthorizationItem[], verified: boolean) {
  if (!verified) return null;
  const counts: Record<AuthorizationState, number> = { validated: 0, configured: 0, approval: 0, credentials: 0, collector: 0, unavailable: 0 };
  for (const item of items) counts[item.state] += 1;
  return { counts, validated: counts.validated, total: items.length };
}