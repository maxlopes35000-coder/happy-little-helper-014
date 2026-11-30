/**
 * Radar de Mercado — source catalog helpers (pure).
 * The catalog rows live in the radar_sources table; this module only explains them in plain Portuguese,
 * computes freshness ("Atualizado há X · atualiza a cada Y") and decides the evidence badge.
 * Rule: "AO VIVO" only for a source that really updates in real time AND delivered data in the last 15 minutes.
 */

export type SourceKind = "api_oficial" | "aprovacao" | "assistido" | "manual" | "interno";
export type SourceState =
  | "aguardando_primeira_coleta" | "aguardando_credenciais" | "aguardando_aprovacao" | "conectada"
  | "erro" | "expirada" | "cota_esgotada" | "assistido" | "planejado";
export type CollectorStatus = "pronto" | "planejado" | "sem_coleta";

/** Presentation only: a connected label without a successful collection is not verified. */
export function sourceIndicator(source: { state: SourceState; last_ok_at: string | null }): "ok" | "erro" | "aviso" | "desligado" | "espera" {
  if (source.state === "conectada" && source.last_ok_at && Number.isFinite(Date.parse(source.last_ok_at))) return "ok";
  if (source.state === "erro" || source.state === "expirada") return "erro";
  if (source.state === "cota_esgotada") return "aviso";
  if (source.state === "planejado" || source.state === "assistido") return "desligado";
  return "espera";
}

export type RadarSource = {
  id: string;
  slug: string;
  name: string;
  kind: SourceKind;
  delivers: string;
  coverage: string;
  doc_url: string | null;
  site_url: string | null;
  doc_confirmed: boolean;
  cadence_minutes: number | null;
  daily_quota: number | null;
  quota_unit: string | null;
  credential_env: string[];
  collector_status: CollectorStatus;
  state: SourceState;
  last_ok_at: string | null;
  last_error: string | null;
  next_run_at: string | null;
  quota_day: string | null;
  quota_used_today: number;
  sort_order: number;
};

export const KIND_LABEL: Record<SourceKind, string> = {
  api_oficial: "API oficial",
  aprovacao: "Depende de aprovação",
  assistido: "Modo assistido",
  manual: "Entrada manual",
  interno: "Dado da própria plataforma",
};

export const STATE_LABEL: Record<SourceState, string> = {
  aguardando_primeira_coleta: "Aguardando primeira coleta",
  aguardando_credenciais: "Aguardando credenciais",
  aguardando_aprovacao: "Aguardando aprovação",
  conectada: "Conectada",
  erro: "Erro",
  expirada: "Credencial expirada",
  cota_esgotada: "Cota do dia esgotada",
  assistido: "Modo assistido (sem coleta automática)",
  planejado: "Planejado",
};

export type StateTone = "positivo" | "atencao" | "perigo" | "info" | "neutro";

export const STATE_TONE: Record<SourceState, StateTone> = {
  aguardando_primeira_coleta: "info",
  aguardando_credenciais: "atencao",
  aguardando_aprovacao: "atencao",
  conectada: "positivo",
  erro: "perigo",
  expirada: "perigo",
  cota_esgotada: "atencao",
  assistido: "neutro",
  planejado: "neutro",
};

/** Sources whose data arrives as events (webhooks). Only these may ever show "AO VIVO". */
export const REALTIME_SOURCES = new Set(["minhas_vendas"]);
export const LIVE_WINDOW_MINUTES = 15;

export type FreshnessState = "ao_vivo" | "recente" | "desatualizado" | "sem_coleta";

export type Freshness = {
  state: FreshnessState;
  ageMinutes: number | null;
  /** 0.35–1: drives the point brightness on the globe. 0 when stale (point turns off). */
  brightness: number;
};

export function freshness(input: { lastCollectedAt: string | null; cadenceMinutes: number | null; sourceSlug?: string | undefined; now: Date }): Freshness {
  if (!input.lastCollectedAt) return { state: "sem_coleta", ageMinutes: null, brightness: 0 };
  const t = new Date(input.lastCollectedAt).getTime();
  if (!Number.isFinite(t)) return { state: "sem_coleta", ageMinutes: null, brightness: 0 };
  const ageMinutes = Math.max(0, (input.now.getTime() - t) / 60_000);
  const cadence = input.cadenceMinutes;
  if (cadence && ageMinutes > 2 * cadence) return { state: "desatualizado", ageMinutes, brightness: 0 };
  const live = Boolean(input.sourceSlug && REALTIME_SOURCES.has(input.sourceSlug)) && ageMinutes <= LIVE_WINDOW_MINUTES;
  const brightness = cadence ? 1 - 0.65 * Math.min(1, ageMinutes / (2 * cadence)) : 1;
  return { state: live ? "ao_vivo" : "recente", ageMinutes, brightness: Math.max(0.35, Math.min(1, brightness)) };
}

export function formatDuration(minutes: number): string {
  if (minutes < 1) return "menos de 1 min";
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const hours = minutes / 60;
  if (hours < 24) return `${Math.round(hours)} h`;
  const days = hours / 24;
  return `${Math.round(days)} ${Math.round(days) === 1 ? "dia" : "dias"}`;
}

export function cadenceLabel(cadenceMinutes: number | null): string {
  if (!cadenceMinutes) return "sem coleta automática";
  if (cadenceMinutes === 1440) return "todo dia";
  if (cadenceMinutes === 10080) return "toda semana";
  return `a cada ${formatDuration(cadenceMinutes)}`;
}

/** "Atualizado há X · atualiza a cada Y" — never "ao vivo" for external sources. */
export function freshnessLabel(input: { lastCollectedAt: string | null; cadenceMinutes: number | null; sourceSlug?: string | undefined; now: Date }): string {
  const f = freshness(input);
  if (f.state === "sem_coleta" || f.ageMinutes == null) return "Nenhuma coleta ainda";
  if (f.state === "ao_vivo") return "AO VIVO";
  const prefix = f.state === "desatualizado" ? "DESATUALIZADO · " : "";
  return `${prefix}Atualizado há ${formatDuration(f.ageMinutes)} · atualiza ${cadenceLabel(input.cadenceMinutes)}`;
}

export type EvidenceBadge = "OBSERVADO" | "MANUAL" | "ESTIMADO" | "DEMONSTRAÇÃO" | "AGUARDANDO CONEXÃO" | "INDISPONÍVEL" | "DESATUALIZADO";

export function badgeFor(input: { sourceType?: "observado" | "manual" | "estimado" | null; demo?: boolean; stale?: boolean; hasData: boolean; unavailable?: boolean }): EvidenceBadge {
  if (input.demo) return "DEMONSTRAÇÃO";
  if (input.unavailable) return "INDISPONÍVEL";
  if (!input.hasData) return "AGUARDANDO CONEXÃO";
  if (input.stale) return "DESATUALIZADO";
  if (input.sourceType === "manual") return "MANUAL";
  if (input.sourceType === "estimado") return "ESTIMADO";
  return "OBSERVADO";
}

/** Missing secret names for a source (names only — values never leave the server). */
export function missingCredentials(source: Pick<RadarSource, "credential_env">, present: (name: string) => boolean): string[] {
  return source.credential_env.filter((name) => !present(name));
}

/** Manual "Coletar agora" is refused while the last run started less than this many minutes ago (protects quotas). */
export const MANUAL_COOLDOWN_MINUTES = 10;

export function manualCollectBlockReason(input: { source: Pick<RadarSource, "collector_status" | "state" | "daily_quota" | "quota_used_today" | "quota_day">; lastStartedAt: string | null; running: boolean; now: Date }): string | null {
  const { source } = input;
  if (source.collector_status !== "pronto") return "A coleta automática desta fonte ainda não existe (planejada).";
  if (source.state === "aguardando_credenciais") return "Falta a credencial desta fonte. Veja \"Como conectar\".";
  if (input.running) return "Já existe uma coleta em andamento para esta fonte.";
  const today = input.now.toISOString().slice(0, 10);
  if (source.daily_quota && source.quota_day === today && source.quota_used_today >= source.daily_quota) return "A cota de hoje acabou. A coleta volta amanhã.";
  if (input.lastStartedAt) {
    const minutes = (input.now.getTime() - new Date(input.lastStartedAt).getTime()) / 60_000;
    if (minutes < MANUAL_COOLDOWN_MINUTES) return `Espere ${Math.ceil(MANUAL_COOLDOWN_MINUTES - minutes)} min para coletar de novo (protege a cota).`;
  }
  return null;
}

export type ConnectionGuide = { steps: string[]; secretNames: string[]; cost: string; note?: string };

/** Plain-Portuguese "Como conectar" guides. Secrets are pasted in Lovable's secret field, never in code. */
export const CONNECTION_GUIDES: Record<string, ConnectionGuide> = {
  ibge_sidra_populacao: { steps: ["Nada a fazer: API oficial e pública do IBGE, sem chave.", "O Radar atualiza semanalmente as estimativas oficiais de população municipal."], secretNames: [], cost: "Grátis", note: "Estimativa populacional oficial; contexto territorial, não demanda nem intenção de compra." },
  bcb_sgs_contexto: { steps: ["Nada a fazer: API oficial e pública do Banco Central, sem chave.", "O Radar atualiza diariamente câmbio e indicadores de inflação."], secretNames: [], cost: "Grátis", note: "Indicadores macroeconômicos nacionais; não representam vendas ou procura por produto." },
  nager_feriados: { steps: ["Nada a fazer: fonte pública e gratuita, sem chave.", "A coleta roda sozinha uma vez por dia."], secretNames: [], cost: "Grátis" },
  banco_mundial: { steps: ["Nada a fazer: fonte pública e gratuita, sem chave.", "A coleta roda sozinha uma vez por semana (o Banco Mundial atualiza esses números poucas vezes por ano)."], secretNames: [], cost: "Grátis" },
  wikimedia_interesse: { steps: ["Nada a fazer: fonte pública e gratuita, sem chave.", "A coleta roda uma vez por dia com os dados de 2 dias atrás (a Wikimedia publica com esse atraso)."], secretNames: [], cost: "Grátis", note: "Mostra o que as pessoas de cada país estão lendo. É sinal de atenção, não de compra." },
  google_trends_rss: { steps: ["Nada a fazer: feed público oficial do Google Trends, sem conta, sem chave e sem documentos.", "A coleta roda sozinha a cada 2 horas para 20 países."], secretNames: [], cost: "Grátis", note: "Mostra o que disparou nas buscas do Google em cada país. Inclui notícias e esportes, não só produtos; o número é a faixa mínima informada pelo Google." },
  youtube_populares: {
    steps: [
      "Abra console.cloud.google.com e entre com sua conta Google.",
      "Crie um projeto (botão \"Selecionar projeto\" → \"Novo projeto\").",
      "Vá em \"APIs e serviços\" → \"Biblioteca\", procure \"YouTube Data API v3\" e clique em \"Ativar\".",
      "Vá em \"APIs e serviços\" → \"Credenciais\" → \"Criar credenciais\" → \"Chave de API\".",
      "Clique em \"Restringir chave\" e deixe só a YouTube Data API v3.",
      "Me envie no chat \"conectar YouTube\": eu abro o campo de segredo da Lovable e você cola a chave lá com o nome YOUTUBE_API_KEY.",
    ],
    secretNames: ["YOUTUBE_API_KEY"], cost: "Grátis até 10.000 unidades por dia (cada coleta usa cerca de 10).",
  },
  ml_mais_vendidos: {
    steps: [
      "Abra developers.mercadolivre.com.br e entre com sua conta do Mercado Livre.",
      "Clique em \"Minhas aplicações\" → \"Criar aplicação\" e preencha nome e descrição.",
      "Anote o App ID e a Chave secreta que aparecem no fim.",
      "Me envie \"conectar Mercado Livre\": eu preparo a autorização e o campo de segredo da Lovable.",
    ],
    secretNames: ["MERCADOLIVRE_ACCESS_TOKEN"], cost: "Grátis",
    note: "[CONFIRMAR NA DOC OFICIAL] O token do Mercado Livre vence em poucas horas e precisa ser renovado; a coleta automática só será ligada depois de confirmarmos a renovação.",
  },
  ml_tendencias: {
    steps: [
      "Abra developers.mercadolivre.com.br e entre com sua conta do Mercado Livre.",
      "Clique em \"Minhas aplicações\" → \"Criar aplicação\". Nome e descrição livres; em \"URI de redirect\" use o endereço do seu app publicado.",
      "No fim aparecem o App ID (Client ID) e a Chave secreta (Client Secret).",
      "Cole os dois nos campos de segredo da Lovable: MERCADOLIVRE_CLIENT_ID e MERCADOLIVRE_CLIENT_SECRET.",
    ],
    secretNames: ["MERCADOLIVRE_CLIENT_ID", "MERCADOLIVRE_CLIENT_SECRET"], cost: "Grátis",
    note: "Tendências de busca de AR, BR, CL, MX, CO, UY e PE (lista semanal das buscas em destaque; mostra a posição, não o volume). A autorização do app é renovada a cada coleta.",
  },
  merchant_best_sellers: {
    steps: ["Crie ou abra sua conta em merchants.google.com.", "Confira se ela cumpre os requisitos mínimos do relatório \"Mais vendidos\".", "Me envie \"conectar Merchant Center\" para eu preparar a autorização do Google."],
    secretNames: [], cost: "Grátis", note: "Usa SOMENTE a Merchant API (a antiga Content API for Shopping foi desativada).",
  },
  search_console: { steps: ["Verifique seus sites em search.google.com/search-console.", "Me envie \"conectar Search Console\" para eu preparar a autorização do Google."], secretNames: [], cost: "Grátis", note: "Mostra só buscas que levam aos SEUS sites." },
  google_ads_planejador: { steps: ["Tenha uma conta do Google Ads (só o login do Google).", "Conecte o Google Ads na Lovable (Conectores → Google Ads) e me envie \"conectar\".", "A coleta roda sozinha uma vez por semana para 20 países. Não cria anúncio e não gasta nada."], secretNames: [], cost: "Grátis (só leitura do Planejador; nenhum anúncio é criado)", note: "Mostra a média de buscas por mês dos últimos 12 meses, arredondada pelo Google. As palavras partem de categorias de produto fixas (fone, air fryer, smartwatch, skincare, suplementos, cursos, tênis, aspirador robô) no idioma de cada país." },
  meta_biblioteca_api: { steps: ["Confirme sua identidade em facebook.com/ID.", "Crie um app em developers.facebook.com.", "Me envie \"conectar Biblioteca da Meta\" para eu abrir o campo de segredo."], secretNames: ["META_AD_LIBRARY_TOKEN"], cost: "Grátis", note: "Não entrega anúncio comercial do Brasil: para isso use o site (modo assistido)." },
  google_transparencia_bq: { steps: ["Crie um projeto no Google Cloud com o BigQuery ativado.", "Me envie \"conectar BigQuery\" para eu preparar o acesso."], secretNames: ["GOOGLE_BIGQUERY_CREDENTIALS"], cost: "BigQuery tem cota grátis mensal; acima dela é pago pelo Google.", note: "Só cobre Europa (EEE) e Turquia." },
  minhas_vendas: { steps: ["Planejado: o checkout ainda não grava o país do comprador.", "Quando gravar, cada venda paga acende o país no globo."], secretNames: [], cost: "Grátis" },
  google_trends_api: { steps: ["Leia o anúncio em developers.google.com/search/blog/2025/07/trends-api.", "Clique no formulário de inscrição da versão alpha e envie seu pedido.", "Enquanto não aprovarem, use o link do trends.google.com e registre o que viu manualmente."], secretNames: [], cost: "Grátis (só por aprovação)" },
  aliexpress_afiliados: { steps: ["Cadastre-se em portals.aliexpress.com e aguarde a aprovação.", "[CONFIRMAR NA DOC OFICIAL] acesso à API depois de aprovado."], secretNames: [], cost: "Grátis" },
  amazon_afiliados: { steps: ["Cadastre-se no programa de Associados da Amazon e aguarde a aprovação.", "[CONFIRMAR NA DOC OFICIAL] a API exige vendas mínimas antes de liberar."], secretNames: [], cost: "Grátis" },
  shopee_afiliados: { steps: ["Cadastre-se no programa de afiliados da Shopee e aguarde a aprovação.", "[CONFIRMAR NA DOC OFICIAL] acesso à API."], secretNames: [], cost: "Grátis" },
  tiktok_creative_center: { steps: ["A API de pesquisa do TikTok é só para pesquisa acadêmica: não serve para uso comercial.", "Abra o Creative Center pelo link, veja o que está em alta e registre manualmente (selo MANUAL)."], secretNames: [], cost: "Grátis" },
  meta_biblioteca_site: { steps: ["Abra a Biblioteca de Anúncios pelo link, filtre por país e palavra.", "Registre a oferta manualmente (selo MANUAL). Nada é raspado."], secretNames: [], cost: "Grátis" },
  google_transparencia_site: { steps: ["Abra o site pelo link e pesquise o anunciante.", "Registre o que viu manualmente (selo MANUAL)."], secretNames: [], cost: "Grátis" },
  amazon_mais_vendidos: { steps: ["Abra os rankings pelo link.", "Registre o produto manualmente (selo MANUAL)."], secretNames: [], cost: "Grátis" },
  ml_tendencias_site: { steps: ["Abra a página pelo link.", "Registre o termo manualmente (selo MANUAL)."], secretNames: [], cost: "Grátis" },
  hotmart_mercado: { steps: ["Entre na sua conta de afiliado da Hotmart e abra o Mercado.", "Registre a oferta (nome, link, comissão, data em que viu)."], secretNames: [], cost: "Grátis" },
  clickbank_marketplace: { steps: ["Abra o Marketplace pelo link.", "Registre a oferta (nome, link, comissão, data em que viu)."], secretNames: [], cost: "Grátis" },
};
