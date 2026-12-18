/**
 * NINJA Quality Gate (pure): for every screen in the module registry, states what evidence exists
 * that it works — its data tables, records in the current project, latest record and the automated
 * test file that covers its rules. A screen is never reported as "com dados" when a reading failed,
 * when it is a demonstration, or when it is still "Em breve".
 */
import { navigationRegistry, tabStatus, type ModuleStatus } from "../config/navigation-registry";

/**
 * project = rows filtered by project_id; organization = filtered by organization_id;
 * global = shared public-market rows (Radar) read as a whole.
 */
export type TableScope = "project" | "organization" | "global";
export type TableSpec = { name: string; timeColumn: string | null; scope?: TableScope };
export type EvidenceSpec = {
  tables: TableSpec[];
  /** Test files (relative to project root) that cover this screen's rules. */
  tests: string[];
  /** Screen shows only an illustration/simulation, with no data of its own yet. */
  demo?: boolean;
  note?: string;
};

const t = (name: string, timeColumn: string | null = "created_at"): TableSpec => ({ name, timeColumn, scope: TABLE_SCOPE[name] ?? "project" });
const s = (file: string) => `src/services/${file}`;

/** Tables that have no project_id column; filtering them by project made every read fail. */
export const TABLE_SCOPE: Record<string, TableScope> = {
  radar_signals: "global",
  radar_dates: "global",
  radar_sources: "global",
  radar_collections: "global",
  organization_members: "organization",
  organization_invitations: "organization",
};

/** Key: `${moduleId}/${tabId}`. Every non-"soon" tab in the registry must have an entry (enforced by test). */
export const EVIDENCE: Record<string, EvidenceSpec> = {
  "turbo/turbo": { tables: [t("campaigns"), t("alerts"), t("ninja_ai_audit"), t("creator_projects"), t("fila_publicacao_organica"), t("integration_audit_logs"), t("seo_pages")], tests: [s("ninja-turbo.test.ts"), s("activity-feed.test.ts")], note: "Escritório compacto beta: estações guiadas e atividade dos módulos existentes. Registros não comprovam execução de agentes, workflow automático ou escritório 3D; cobertura da tela é limitada por fonte/período." },
  "overview/resumo": { tables: [t("orders"), t("campaigns"), t("daily_metrics")], tests: [s("executive-overview.test.ts"), s("ninja-command-center-observed.test.ts")] },
  "overview/hoje": { tables: [t("alerts"), t("orders")], tests: [s("test-lab.test.ts")], note: "Resumo do dia montado com alertas abertos, vendas confirmadas de hoje e testes em andamento." },
  "offers/ninja-produtora": { tables: [t("offer_ideas"), t("offer_plans", "updated_at")], tests: [s("producer-workflow.test.ts"), s("deliverable-kit.test.ts"), s("offer-to-page.test.ts")], note: "Cinco etapas com a mesma oferta; sugestões são hipóteses para revisão. Registro existente não comprova produto completo nem publicação." },
  "offers/sazonalidade": { tables: [t("seasonal_dates"), t("offer_ideas")], tests: [s("seasonal-calendar.test.ts")], note: "Datas por regras determinísticas; ideias são HIPÓTESE DA IA ou MOLDE, não demanda comprovada." },
  "offers/minhas-ofertas": { tables: [t("offer_plans", "updated_at")], tests: [s("offer-plan.test.ts"), s("offer-calculator.test.ts")], note: "Planos privados separados do checkout; condições, direitos e entregável precisam de revisão antes da publicação." },
  "overview/vpn-ninja": { tables: [], tests: [s("vpn-ninja.test.ts")], note: "Mostra IP, país e provedor vistos pelo navegador (ipwho.is) e compara com a leitura sem VPN salva só neste aparelho; o site não é nem controla uma VPN." },
  "overview/teste-microfone": { tables: [], tests: [s("voice-call.test.ts")], note: "Teste local do microfone no navegador (permissão, nível, gravação e transcrição); nada é salvo." },
  "overview/infraestrutura": { tables: [], tests: [s("infra-health.test.ts")], note: "Auditoria só de leitura do banco e das fontes; fontes externas e custos oficiais ainda não verificados." },
  "overview/caixa-ninja": { tables: [t("caixa_ninja", "criado_em")], tests: [s("ninja-vigia.test.ts")], note: "Vigia de hora em hora: só tenta de novo coletas do globo; banco, código e chaves vão para o Caixa; dinheiro e apagar dados bloqueados." },
  "dev/dev": { tables: [], tests: [s("developer-ecosystem.test.ts")], note: "Estados dos 10 módulos calculados por regras puras; GitHub lido como Owner e chaves só como nomes presentes. Graphify, Codex, Claude Code e VS Code aparecem como assistidos ou ausentes — nenhuma conexão simulada." },
  "ai/cerebro": { tables: [], tests: [s("project-brain.test.ts")], note: "Leitura do repositório GitHub com chave guardada cifrada; o estado da conexão aparece na própria tela." },
  "radar/laboratorio": { tables: [t("radar_test_plans")], tests: [s("test-lab.test.ts")] },
  "offers/central": { tables: [t("offer_ideas"), t("offer_plans", "updated_at")], tests: [s("offer-plan.test.ts")], note: "Central só mostra contagens reais de ideias e ofertas do projeto e atalhos para as telas completas; nada é copiado." },
  "offers/trip-angle": { tables: [], tests: [], note: "Abre o site público da equipe parceira dentro do app; nenhum dado é salvo aqui." },
  "gateways/zypher": { tables: [], tests: [s("zypher-balance.test.ts"), s("inbound-webhooks.test.ts")], note: "Saldo só de leitura e avisos de venda assinados; sem saques nem transferências." },
  "campaigns/disparo": { tables: [], tests: [], note: "Central de disparo com tabelas próprias por user_id. O diagnóstico por projeto ainda não agrega essas tabelas com segurança; manter como sem evidência de dados até existir leitura explicitamente escopada por usuário e teste de integração." },
  "campaigns/organica": { tables: [t("distribution_posts"), t("organic_groups")], tests: [s("ninja-organica.test.ts"), s("distribution-queue.test.ts")] },
  "campaigns/postador-automatico": { tables: [], tests: [], note: "Guia para a extensão de computador; o app não publica sozinho." },
  "overview/alertas": { tables: [t("alerts")], tests: [s("ninja-alert-engine.test.ts")] },
  "overview/notificacoes": { tables: [t("notification_preferences", "updated_at"), t("alerts")], tests: [s("notifications.test.ts")], note: "Escolha por tipo de alerta do que aparece no sino; cada pessoa só vê e muda as próprias escolhas. E-mail ainda não é enviado (domínio de e-mail não configurado)." },
  "overview/atividade": { tables: [t("orders"), t("campaigns"), t("alerts"), t("ninja_ai_audit"), t("creator_projects")], tests: [s("activity-feed.test.ts")], note: "Linha do tempo montada só com registros reais do projeto (demonstração fica de fora); fonte que falhou aparece como não verificada." },
  "overview/pendencias": { tables: [t("github_brain_connections")], tests: [s("owner-actions.test.ts")], note: "Lista fixa de pendências; o estado vem do teste real das conexões e do nível da chave do GitHub — ação que o app não confirma fica amarela." },
  "overview/capacidades": { tables: [], tests: [s("capability-registry.test.ts")], note: "Lista fixa de funções; a situação de cada uma vem das evidências das telas." },
  "ai/conversa": { tables: [t("ninja_ai_chat_messages")], tests: [s("ninja-ai-chat.test.ts"), s("ninja-ai-diagnosis.test.ts")], note: "Lovable AI conversa usando só os fatos numerados do projeto (últimos 30 dias), citando cada um; uma conversa por pessoa e projeto, salva na conta. Ela só conversa: não executa nada." },
  "ai/controle": { tables: [t("ninja_ai_usage", "updated_at"), t("ninja_ai_audit")], tests: [s("ninja-ai-strategist.test.ts"), s("ninja-governance.test.ts"), s("ninja-ai-gateway.test.ts")], note: "Sala de controle: pontuação, governança do piloto automático, custo de IA e auditoria." },
  "ai/diagnosticos": { tables: [t("orders"), t("campaigns"), t("products")], tests: [s("ninja-ai-diagnosis.test.ts")], note: "Lovable AI explica apenas fatos numerados lidos do projeto; achado sem fonte é descartado e, sem venda nem anúncio no período, a IA não é acionada." },
  "ai/recomendacoes": { tables: [t("campaign_guardrails", "updated_at"), t("alerts"), t("ninja_ai_audit")], tests: [s("ninja-ai-recommendations.test.ts")], note: "Regras fixas sobre dados reais; APLICAR só executa após confirmação, o servidor reconfere se a recomendação ainda vale e registra na auditoria. Ações: salvar teto de gasto e criar alerta — nada muda na plataforma de anúncios." },
  "radar/globo": { tables: [t("radar_signals", "collected_at"), t("radar_dates", "collected_at"), t("geo_demand_index", "updated_at"), t("opportunity_scores", "calculated_at")], tests: [s("radar-overview.test.ts"), s("ninja-globe-data-contract.test.ts"), s("radar-globe.test.ts"), s("radar/globe-points.test.ts")], note: "Globo lê sinais coletados de fontes oficiais (feriados, Banco Mundial, Wikimedia) e as ofertas registradas." },
  "radar/fontes": { tables: [t("radar_sources", "updated_at"), t("radar_collections", "started_at")], tests: [s("radar/sources.test.ts"), s("radar/collectors.test.ts")], note: "Estado de cada fonte só vira Conectada depois de uma coleta real." },
  "radar/ofertas": { tables: [t("market_radar_offers", "updated_at"), t("radar_risk_ceilings", "updated_at"), t("radar_test_plans", "created_at"), t("radar_custom_dates", "created_at")], tests: [s("ninja-market-radar-offers.test.ts"), s("radar/radar-f4.test.ts")], note: "Abas Ofertas, Datas por país, Comparar países e Oportunidades; cadastro/importação entra com selo MANUAL e plano de teste nunca passa do Teto de Risco." },
  "radar/demanda": { tables: [], tests: [s("keyword-research.test.ts")], note: "Pesquisa ao vivo no Planejador do Google Ads (conexão Google Ads do projeto): buscas por mês, tendência, concorrência e lance. Só leitura; nada é gravado." },
  "radar/viabilidade": { tables: [t("product_viability_assessments")], tests: [s("ninja-viability.test.ts")] },
  "radar/renda": { tables: [t("income_opportunities")], tests: [s("income-discovery.test.ts")] },
  "ads-library/em-alta": { tables: [t("ad_reference_items")], tests: [s("ad-library-reference.test.ts"), s("meta-ad-library-intelligence.test.ts")], note: "Busca automática aguarda autorização da Meta; referências podem ser salvas à mão." },
  "ads-library/salvos": { tables: [t("ad_reference_collections")], tests: [s("ad-library-reference.test.ts")] },
  "ads-library/modelar": { tables: [t("ad_reference_items")], tests: [s("ad-library-reference.test.ts")] },
  "campaigns/criar": { tables: [t("campaign_drafts"), t("campaign_guardrails"), t("daily_metrics")], tests: [s("campaign-wizard.test.ts"), s("campaign-prequalification.test.ts")], note: "Rascunho em 4 passos; orçamento acima do teto diário é recusado; a previsão é interna, gravada só pelo servidor e apagada quando o anúncio muda. Envio bloqueado sem conta de anúncios conectada." },
  "seo/sites": { tables: [t("sites"), t("seo_pages"), t("site_search_snapshots", "refreshed_at")], tests: [s("site-health.test.ts"), s("search-console.test.ts")], note: "A verificação abre o site no momento (página inicial, robots.txt, sitemap) e grava o que viu; buscas no Google vêm do Search Console conectado, só para propriedades verificadas (últimos 28 dias, atualizado todo dia)." },
  "campaigns/visao": { tables: [t("campaigns"), t("daily_metrics")], tests: [s("campaign-prequalification.test.ts"), s("ads-metrics-unification.test.ts")] },
  "campaigns/orcamento": { tables: [t("campaigns"), t("campaign_guardrails", "updated_at")], tests: [s("budget-guard.test.ts"), s("media-guardrails.test.ts")], note: "Teto diário e total por campanha, salvos pelo servidor após conferir permissão; compara com orçamento e gasto registrados. Nada é alterado na plataforma de anúncios." },
  "campaigns/publicacao-gratuita": { tables: [t("fila_publicacao_organica")], tests: [] },
  "campaigns/historico": { tables: [t("daily_metrics")], tests: [s("daily-metrics-summary.test.ts")] },
  "creator/editor": { tables: [t("creator_projects", "updated_at"), t("creator_assets", "created_at"), t("creator_scene_jobs", "created_at")], tests: [s("video-timeline.test.ts"), s("image-doc.test.ts"), s("stage9-creator.test.ts")], note: "Editores de vídeo e de imagem salvos no projeto, arquivos no armazenamento privado; legendas, narração, imagens, recorte de fundo, melhoria de foto e cenas por IA; exportação acontece no navegador." },
  "creator/biblioteca": { tables: [t("creator_assets", "created_at"), t("products")], tests: [s("creator-library.test.ts")], note: "Cofre com os arquivos do projeto, ligados a um produto e com o direito de uso declarado pelo usuário; o app só pré-marca o que a própria IA criou e não confere licenças." },
  "factory/cacador": { tables: [t("product_research_jobs"), t("product_candidates")], tests: [s("product-rights.test.ts")], note: "Busca nas ofertas do Radar, oportunidades, sinais oficiais e Google Ads (só leitura); todo item importado começa com direitos desconhecidos e fontes com bloqueio anti-robô não são coletadas." },
  "factory/candidatos": { tables: [t("product_candidates"), t("product_rights_evidence", "updated_at"), t("product_analyses")], tests: [s("product-rights.test.ts"), s("product-intelligence.test.ts")], note: "Direitos com documento de licença e análise com evidências marcadas; a análise é gravada só pelo servidor." },
  "factory/criar": { tables: [t("product_builds", "updated_at"), t("product_build_versions"), t("product_launches", "updated_at")], tests: [s("product-doc.test.ts")], note: "Produto original escrito com IA a partir do planejamento, revisão automática + confirmações manuais, PDF igual à prévia e aprovação de venda só pelo servidor." },
  "creator/projetos": { tables: [t("creator_projects", "updated_at")], tests: [s("creator-library.test.ts"), s("video-timeline.test.ts"), s("image-doc.test.ts")], note: "Lista de projetos de vídeo e imagem; Versão salva uma cópia, e arquivos apagados do cofre aparecem como aviso no projeto." },
  "creator/inteligencia-criativa": { tables: [t("products"), t("campaigns"), t("sales_page_operations")], tests: [s("creative-offer-engine.test.ts"), s("sales-page-architect.test.ts")], note: "Formatos, prompts e arquitetura de página calculados a partir dos produtos e campanhas do projeto; o botão cria apenas rascunho privado de página. Prova social sem autorização é bloqueada e nada é publicado automaticamente." },
  "creator/ai-factory": { tables: [t("production_briefs", "updated_at"), t("factory_memory_items"), t("factory_image_runs")], tests: [s("promax-factory.test.ts"), s("promax-factory-infra.test.ts")], note: "Briefs, memória criativa e histórico de imagens do projeto; Studio reutiliza o editor. Registros não comprovam geração de vídeo nem conclusão de todas as fases; vídeo por IA permanece bloqueado sem provedor gratuito." },
  "seo/seo-auto": { tables: [t("seo_pages", "updated_at")], tests: [s("ninja-seo-pages.test.ts")], note: "Páginas do site do usuário com checagem, dados estruturados e sitemap por site. Envio ao Google depende da conta Google conectada na Publicação gratuita." },
  "seo/organico": { tables: [t("organic_offers"), t("organic_pages"), t("organic_content")], tests: [s("ninja-organica.test.ts"), s("distribution-queue.test.ts")], note: "Motor orgânico: ofertas, páginas e conteúdo gerados para revisão e agendamento. O diagnóstico conta apenas registros do projeto; geração não significa publicação automática." },
  "seo/palavras-chave": { tables: [], tests: [s("keyword-research.test.ts")], note: "Mesma tela de Demanda: Planejador do Google Ads, só leitura." },
  "sales/produtos": { tables: [t("products"), t("offers")], tests: [s("commerce-rules.test.ts")] },
  "sales/assinaturas": { tables: [t("customer_memberships")], tests: [], note: "Rota de assinaturas registrada para diagnóstico; a tabela de membros é evidência de persistência, não comprova cobrança recorrente ativa nem integração de pagamentos." },
  "sales/conectores": { tables: [t("integration_connections", "updated_at")], tests: [s("integration-readiness.server.test.ts"), s("connection-health.test.ts")], note: "Conectores externos: estado vem de conexões vinculadas ao projeto e verificações de prontidão; registro salvo não comprova que a API do provedor respondeu agora." },
  "sales/checkout": { tables: [t("checkout_sessions", "updated_at")], tests: [s("ninja-sales-payment-suite.test.ts")] },
  "sales/pedidos": { tables: [t("orders")], tests: [s("payment-order-reconciliation.test.ts")] },
  "sales/clientes": { tables: [t("customers"), t("customer_interactions")], tests: [s("crm-contacts.test.ts")], note: "Cliente só com pedido pago observado ligado ao contato; compras somadas por moeda, sem conversão; mensagens só com aceite registrado." },
  "sales/afiliados": { tables: [t("affiliate_partners"), t("affiliate_conversions")], tests: [s("affiliate-ledger.test.ts")] },
  "sales/membros": { tables: [t("customer_memberships")], tests: [] },
  "sales/lucro": { tables: [t("operating_costs"), t("orders")], tests: [s("ninja-profit.test.ts")] },
  "data/dados": { tables: [t("daily_metrics")], tests: [s("ads-metrics-normalizer.test.ts")] },
  "data/origem": { tables: [t("orders"), t("daily_metrics")], tests: [s("sales-origin.test.ts")], note: "Vendas pagas agrupadas por UTM ou campanha ligada; investimento e ROAS só por campanha com gastos sincronizados no período; outra moeda e demonstração ficam de fora." },
  "data/rastreamento": { tables: [t("tracking_events")], tests: [s("ninja-track-engine.test.ts"), s("ninja-track-ingest.test.ts")] },
  "data/funil": { tables: [t("tracking_events"), t("checkout_sessions"), t("orders")], tests: [s("funnel-lab.test.ts")], note: "Etapa sem registro fica fora da conta (não é zero); taxa sem conclusão abaixo de 30; demonstração fica de fora." },
  "data/relatorios": { tables: [t("daily_metrics")], tests: [s("daily-metrics-summary.test.ts")] },
  "automation/automacoes": { tables: [t("automation_rules"), t("automation_runs")], tests: [s("automation-rules.test.ts")], note: "Regras rodam no banco quando um contato é cadastrado, muda de etapa ou uma venda real é paga; mensagem sempre espera aprovação e o app não envia mensagens; uma automação não dispara outra." },
  "automation/crm": { tables: [t("crm_message_templates", "updated_at"), t("customer_interactions")], tests: [s("crm-messages.test.ts")], note: "Só contatos com aceite; WhatsApp exige código do país (nunca adivinhado); o app não envia: abre seu e-mail/WhatsApp e registra o envio que você marcou." },
  "automation/fila": { tables: [t("distribution_posts")], tests: [s("distribution-queue.test.ts")], note: "O app não publica: você posta e marca como publicado (canal próprio exige o endereço do post); grupos de terceiros só envio manual; links ganham UTM." },
  "automation/funil": { tables: [t("custom_funnels"), t("tracking_events")], tests: [s("custom-funnels.test.ts")], note: "Etapas em ordem por visitante; primeira etapa vazia é \"não medida\"; demonstração e eventos sem identificação ficam de fora e são contados." },
  "automation/experimentos": { tables: [t("experiments"), t("experiment_results", "recorded_at"), t("daily_metrics")], tests: [s("experiments.test.ts")], note: "Vencedor só com amostra mínima nas duas versões e 95% de confiança; campanhas reais = OBSERVED, números digitados = MANUAL; nada é aplicado sozinho." },
  "integrations/contas": { tables: [t("integration_connections", "updated_at")], tests: [s("connection-health.test.ts")], note: "Validade lida só das datas guardadas; sem data aparece \"sem data\", nunca \"válido\". Chaves cifradas não são lidas pela tela." },
  "integrations/registros": { tables: [t("radar_collections", "started_at"), t("integration_audit_logs")], tests: [s("connection-health.test.ts")], note: "Registros mostrados como gravados, inclusive erros." },
  "integrations/teste": { tables: [t("inbound_webhook_endpoints", "created_at")], tests: [s("connection-selftest.test.ts"), s("inbound-webhooks.test.ts")], note: "Autoteste roda no servidor na hora; nada fica verde sem a verificação responder." },
  "integrations/api": { tables: [t("ninja_api_keys"), t("ninja_api_audit", "occurred_at")], tests: [s("ninja-api-key-policy.test.ts"), s("ninja-public-api.server.test.ts"), s("supabase-rest-headers.test.ts")], note: "Guardamos só o resumo SHA-256 da chave; Leitores não veem chaves; cada uso fica registrado." },
  "integrations/fontes": { tables: [t("integration_connections", "updated_at")], tests: [s("integration-lifecycle.test.ts"), s("integration-readiness.server.test.ts")] },
  "security/organizacao": { tables: [], tests: [s("ninja-security-policy.test.ts")], note: "Dados da organização e do projeto; não guarda registros por projeto." },
  "security/permissoes": { tables: [t("organization_members"), t("organization_invitations")], tests: [s("team-roles.test.ts")], note: "Sempre um Dono; só Dono mexe em Dono; convite vale 7 dias, uma vez, só para o e-mail convidado." },
  "security/auditoria": { tables: [t("audit_events"), t("orders")], tests: [s("fraud-signals.test.ts")], note: "Registro gravado pelo banco (só nomes de campos); sinais de fraude por regras fixas sobre vendas reais, sem bloqueio automático." },
  "overview/saude": { tables: [], tests: [s("system-diagnostics.test.ts"), s("platform-health.test.ts"), s("connect-setup.test.ts")], note: "Esta própria tela: o que falha agora (globo, coletas, integrações, telas) e o caminho para ajustar." },
  "settings/seguranca": { tables: [], tests: ["src/lib/password-recovery.test.ts"], note: "Troca de senha confirma a senha atual; verificação em duas etapas ainda não é oferecida." },
  "settings/aparencia": { tables: [], tests: ["src/lib/shell-preferences.test.ts"], note: "Preferências guardadas neste aparelho." },
  "settings/conta": { tables: [], tests: [], note: "Mesma tela de Organização." },
  "settings/legal": { tables: [], tests: [], note: "Página de texto." },
  "help/help": { tables: [], tests: [s("help-center.test.ts")], note: "Primeiros passos, leitura dos números e glossário; textos fixos." },
};

export type TableReading = { table: string; count: number | null; latestAt: string | null; error: string | null };

export type Verdict = "com_dados" | "sem_registros" | "nao_verificado" | "sem_tabela" | "demonstracao" | "em_breve";

export const VERDICT_LABEL: Record<Verdict, string> = {
  com_dados: "Funcionando, com registros",
  sem_registros: "Pronta, sem registros ainda",
  nao_verificado: "Não verificado (falha na leitura)",
  sem_tabela: "Sem dados próprios",
  demonstracao: "Demonstração",
  em_breve: "Em breve",
};

export const VERDICT_ORDER: Verdict[] = ["nao_verificado", "demonstracao", "sem_registros", "com_dados", "sem_tabela", "em_breve"];

export function diagnose(status: ModuleStatus, spec: EvidenceSpec | undefined, readings: TableReading[]): Verdict {
  if (status === "soon") return "em_breve";
  if (!spec) return "nao_verificado";
  if (spec.demo) return "demonstracao";
  if (spec.tables.length === 0) return "sem_tabela";
  const mine = spec.tables.map((tb) => readings.find((r) => r.table === tb.name));
  if (mine.some((r) => !r || r.error || r.count === null)) return "nao_verificado";
  return mine.some((r) => (r!.count ?? 0) > 0) ? "com_dados" : "sem_registros";
}

export type ScreenDiagnosis = {
  key: string;
  moduleLabel: string;
  tabLabel: string;
  href: string | null;
  status: ModuleStatus;
  verdict: Verdict;
  spec: EvidenceSpec | undefined;
  readings: TableReading[];
  totalRecords: number | null;
  latestAt: string | null;
};

export function listScreens(): { key: string; moduleLabel: string; tabLabel: string; href: string | null; status: ModuleStatus }[] {
  const out: { key: string; moduleLabel: string; tabLabel: string; href: string | null; status: ModuleStatus }[] = [];
  for (const m of navigationRegistry) {
    if (!m.tabs?.length) {
      out.push({ key: `${m.id}/${m.id}`, moduleLabel: m.label, tabLabel: m.label, href: m.status === "soon" ? null : m.to ?? null, status: m.status });
      continue;
    }
    for (const tab of m.tabs) {
      const status = tabStatus(m, tab);
      out.push({ key: `${m.id}/${tab.id}`, moduleLabel: m.label, tabLabel: tab.label, href: status === "soon" ? null : tab.to ?? null, status });
    }
  }
  return out;
}

/** Unique tables to read for the current project. */
export function tablesToRead(): TableSpec[] {
  const seen = new Map<string, TableSpec>();
  for (const spec of Object.values(EVIDENCE)) for (const tb of spec.tables) if (!seen.has(tb.name)) seen.set(tb.name, tb);
  return [...seen.values()];
}

export function buildDiagnosis(readings: TableReading[]): { screens: ScreenDiagnosis[]; counts: Record<Verdict, number> } {
  const counts = Object.fromEntries(VERDICT_ORDER.map((v) => [v, 0])) as Record<Verdict, number>;
  const screens = listScreens().map((sc) => {
    const spec = EVIDENCE[sc.key];
    const verdict = diagnose(sc.status, spec, readings);
    counts[verdict] += 1;
    const mine = (spec?.tables ?? []).map((tb) => readings.find((r) => r.table === tb.name)).filter((r): r is TableReading => Boolean(r));
    const allRead = spec?.tables.length ? mine.length === spec.tables.length && mine.every((r) => r.count !== null && !r.error) : false;
    const latestAt = mine.map((r) => r.latestAt).filter((d): d is string => Boolean(d)).sort().at(-1) ?? null;
    return {
      ...sc, spec, verdict, readings: mine,
      totalRecords: allRead ? mine.reduce((a, r) => a + (r.count ?? 0), 0) : null,
      latestAt,
    };
  });
  return { screens, counts };
}
