/**
 * Single module registry: feeds the sidebar, mobile menu, command search and the "Em breve" page.
 * Rule: a tab only points to a real route when that screen has its own content and its data
 * tables exist. Otherwise it is `soon` and opens /em-breve explaining what it will do.
 */
export type ModuleStatus = "live" | "beta" | "soon";

export type ModuleTab = {
  id: string;
  label: string;
  to?: string;
  status?: ModuleStatus;
  /** What this tab will do once ready (shown on the "Em breve" page). */
  soonNote?: string;
  /** Block of the reform plan that delivers it (e.g. "B6"). */
  block?: string;
};

export type ModuleItem = {
  id: string;
  label: string;
  group: string;
  status: ModuleStatus;
  to?: string;
  description: string;
  soonNote?: string;
  block?: string;
  tabs?: ModuleTab[];
};

export const navigationRegistry: ModuleItem[] = [
  { id: "overview", label: "Visão Geral", group: "Visão Geral", status: "live", to: "/dashboard", description: "Resumo operacional, alertas, recomendações e atividade.", tabs: [
    { id: "resumo", label: "Resumo", to: "/dashboard" },
    { id: "alertas", label: "Alertas", to: "/alerts" },
    { id: "capacidades", label: "Central de capacidades", to: "/capacidades" },
    { id: "notificacoes", label: "Notificações", status: "soon", block: "B6", soonNote: "Escolher por qual canal (painel, e-mail) cada tipo de alerta chega até você." },
    { id: "atividade", label: "Atividade recente", status: "soon", block: "B5", soonNote: "Linha do tempo com o que aconteceu na conta: vendas confirmadas, campanhas enviadas, automações executadas." },
  ] },
  { id: "ai", label: "Ninja AI", group: "Ninja AI", status: "live", to: "/conversa-ia", description: "Mentor de negócios e inteligência contextual.", tabs: [
    { id: "conversa", label: "Conversa", to: "/conversa-ia" },
    { id: "diagnosticos", label: "Diagnósticos", to: "/diagnostico-ia" },
    { id: "recomendacoes", label: "Recomendações", to: "/recomendacoes-ia" },
    { id: "controle", label: "Sala de controle", to: "/intelligence" },
  ] },
  { id: "radar", label: "Radar de Mercado", group: "Radar de Mercado", status: "live", to: "/radar", description: "Mercados, oportunidades e descoberta de demanda.", tabs: [
    { id: "globo", label: "Globo de mercados", to: "/radar" },
    { id: "fontes", label: "Fontes e saúde", to: "/radar?aba=fontes" },
    { id: "ofertas", label: "Ofertas", to: "/offer-mining" },
    { id: "demanda", label: "Demanda", to: "/demand-finder" },
    { id: "viabilidade", label: "Viabilidade e margem", to: "/viabilidade" },
    { id: "renda", label: "Oportunidades de renda", to: "/oportunidades-renda" },
  ] },
  { id: "ads-library", label: "Biblioteca de Anúncios", group: "Biblioteca de Anúncios", status: "live", to: "/ad-library", description: "Pesquisa e organização de referências de anúncios.", tabs: [
    { id: "em-alta", label: "Em alta", to: "/ad-library" },
    { id: "salvos", label: "Coleções salvas", to: "/ad-library?aba=colecoes" },
    { id: "modelar", label: "Modelar", to: "/ad-library?aba=modelar" },
  ] },
  { id: "campaigns", label: "Campanhas", group: "Campanhas", status: "live", to: "/campaigns", description: "Campanhas, canais, anúncios, orçamento e histórico.", tabs: [
    { id: "visao", label: "Visão geral", to: "/campaigns" },
    { id: "criar", label: "Criar campanha", status: "soon", block: "B8", soonNote: "Assistente passo a passo para montar a campanha, com nota de qualidade PREVISTA antes de enviar pela API oficial." },
    { id: "orcamento", label: "Orçamento e teto", to: "/media-amplifier" },
    { id: "publicacao-gratuita", label: "Publicação gratuita", to: "/campaigns?aba=publicacao-gratuita" },
    { id: "historico", label: "Histórico", to: "/reports" },
  ] },
  { id: "creator", label: "Criativos e Editor", group: "Criativos e Editor", status: "live", to: "/creator", description: "Produção criativa e projetos.", tabs: [
    { id: "editor", label: "Editor", to: "/creator" },
    { id: "biblioteca", label: "Cofre de mídia", status: "soon", block: "B9", soonNote: "Cofre com suas fotos e vídeos para anunciar, organizados por produto." },
    { id: "projetos", label: "Projetos", status: "soon", block: "B9", soonNote: "Lista dos seus projetos de criativo, com versões salvas." },
  ] },
  { id: "seo", label: "Sites e SEO", group: "Sites e SEO", status: "live", to: "/seo-auto", description: "SEO, indexação e operação de sites.", tabs: [
    { id: "seo-auto", label: "SEO e indexação", to: "/seo-auto" },
    { id: "sites", label: "Meus sites", status: "soon", block: "B8", soonNote: "Seus sites publicados, com sitemap e status no Search Console." },
    { id: "palavras-chave", label: "Palavras-chave", to: "/demand-finder" },
  ] },
  { id: "sales", label: "Vendas", group: "Vendas", status: "live", to: "/sales", description: "Produtos, checkout, pedidos, clientes e membros.", tabs: [
    { id: "produtos", label: "Produtos", to: "/commerce" },
    { id: "checkout", label: "Checkout", to: "/checkout" },
    { id: "pedidos", label: "Pedidos", to: "/sales" },
    { id: "clientes", label: "Clientes", status: "soon", block: "B6", soonNote: "Seus contatos e clientes (CRM), com histórico de conversas e consentimento registrado." },
    { id: "assinaturas", label: "Assinaturas", status: "soon", block: "B11", soonNote: "Assinaturas ativas e canceladas em uma aba própria. Hoje aparecem resumidas dentro de Pedidos." },
    { id: "afiliados", label: "Afiliados", to: "/afiliados" },
    { id: "conectores", label: "Conectores externos", status: "soon", block: "B11", soonNote: "Cadastrar por produto o link de checkout que você já usa (Hotmart, Eduzz, Kiwify, Monetizze, Braip). O botão Comprar passa a apontar para esse link." },
    { id: "membros", label: "Área de membros", to: "/members" },
    { id: "lucro", label: "Lucro e custos", to: "/finance" },
  ] },
  { id: "data", label: "Dados e Métricas", group: "Dados e Métricas", status: "live", to: "/data", description: "Dados, rastreamento, atribuição e relatórios.", tabs: [
    { id: "dados", label: "Dados", to: "/data" },
    { id: "rastreamento", label: "Rastreamento", to: "/track" },
    { id: "origem", label: "Origem das vendas", to: "/origem-vendas" },
    { id: "funil", label: "Funil", status: "soon", block: "B6", soonNote: "Funil por etapa a partir dos contatos registrados no CRM." },
    { id: "relatorios", label: "Relatórios", to: "/reports" },
  ] },
  { id: "automation", label: "Distribuição e Automação", group: "Distribuição e Automação", status: "soon", block: "B6", description: "Distribuição, CRM e automações.", soonNote: "Automações com gatilho, regra e aprovação, ligadas ao CRM. As tabelas de automação ainda não existem no banco, então a tela fica fechada até o bloco B6.", tabs: [
    { id: "automacoes", label: "Automações", status: "soon", block: "B6", soonNote: "Criar fluxos (gatilho → condição → ação) que só executam ações de baixo risco e pedem aprovação para o resto." },
    { id: "crm", label: "CRM", status: "soon", block: "B6", soonNote: "Contatos, etapas e histórico de interações, com opt-in obrigatório antes de qualquer mensagem." },
    { id: "funil", label: "Funis", status: "soon", block: "B6", soonNote: "Montar funis com etapas e ver quantos contatos estão em cada uma." },
    { id: "experimentos", label: "Experimentos", status: "soon", block: "B12", soonNote: "Teste A/B com amostra mínima e significância estatística. Sem evidência suficiente, não declara vencedor." },
    { id: "fila", label: "Fila de publicação", status: "soon", block: "B8", soonNote: "Fila de posts para os seus canais próprios. Posts em grupos de terceiros ficam para você enviar manualmente." },
  ] },
  { id: "integrations", label: "Integrações", group: "Integrações", status: "live", to: "/integrations", description: "Fontes, contas, webhooks e sincronização.", tabs: [
    { id: "fontes", label: "Todas as fontes", to: "/integrations" },
    { id: "contas", label: "Contas conectadas", status: "soon", block: "B8", soonNote: "Lista das contas que você conectou (Meta, Google etc.), com validade de cada acesso." },
    { id: "registros", label: "Registros de sincronização", status: "soon", block: "B8", soonNote: "Histórico de cada sincronização: quando rodou, o que trouxe e se deu erro." },
    { id: "api", label: "Chaves de API", status: "soon", block: "B6", soonNote: "Criar chaves para outros sistemas acessarem seus dados. A chave aparece completa uma única vez; guardamos só um resumo seguro." },
  ] },
  { id: "security", label: "Segurança e Auditoria", group: "Segurança e Auditoria", status: "live", to: "/core", description: "Conta, organização, permissões e segurança.", tabs: [
    { id: "organizacao", label: "Organização", to: "/core" },
    { id: "permissoes", label: "Papéis e permissões", status: "soon", block: "B10", soonNote: "Convidar pessoas e definir o que cada papel pode ver e fazer." },
    { id: "auditoria", label: "Auditoria e fraude", status: "soon", block: "B6", soonNote: "Registro de ações críticas e alertas de possível fraude para revisão humana. Nada é bloqueado automaticamente." },
    { id: "diagnostico", label: "Diagnóstico do sistema", to: "/diagnostico" },
  ] },
  { id: "settings", label: "Configurações", group: "Configurações", status: "live", to: "/settings/appearance", description: "Preferências da conta e plataforma.", tabs: [
    { id: "aparencia", label: "Aparência", to: "/settings/appearance" },
    { id: "conta", label: "Conta", to: "/core" },
    { id: "seguranca", label: "Segurança", status: "soon", block: "B10", soonNote: "Sessões abertas, troca de senha e verificação em duas etapas." },
    { id: "legal", label: "Legal e LGPD", to: "/privacy" },
  ] },
  { id: "help", label: "Ajuda", group: "Ajuda", status: "soon", block: "B10", description: "Primeiros passos, glossário, novidades e suporte.", soonNote: "Base de conhecimento da NINJA PROMAX, glossário para iniciantes e abertura de chamado de suporte da própria plataforma." },
];

export const navigationGroups = navigationRegistry.map((module) => module.group);

export const liveModules = navigationRegistry.filter((m) => m.status !== "soon");

export function tabStatus(module: ModuleItem, tab: ModuleTab): ModuleStatus {
  if (module.status === "soon") return "soon";
  return tab.status ?? (tab.to ? "live" : "soon");
}

export function soonHref(moduleId: string, tabId?: string) {
  return tabId ? `/em-breve/${moduleId}?aba=${encodeURIComponent(tabId)}` : `/em-breve/${moduleId}`;
}

export function moduleHref(module: ModuleItem): string {
  return module.status === "soon" || !module.to ? soonHref(module.id) : module.to;
}

export function tabHref(module: ModuleItem, tab: ModuleTab): string {
  return tabStatus(module, tab) === "soon" || !tab.to ? soonHref(module.id, tab.id) : tab.to;
}

export function findModuleByPath(pathname: string, search = ""): { module?: ModuleItem | undefined; tab?: ModuleTab | undefined } {
  const full = `${pathname}${search}`;
  for (const module of navigationRegistry) {
    const tab = module.tabs?.find((t) => tabStatus(module, t) !== "soon" && t.to === full)
      ?? module.tabs?.find((t) => tabStatus(module, t) !== "soon" && t.to === pathname);
    if (tab) return { module, tab };
  }
  const module = navigationRegistry.find((m) => m.to === pathname);
  return { module };
}
