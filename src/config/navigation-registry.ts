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
  { id: "turbo", label: "NINJA TURBO", group: "NINJA TURBO", status: "beta", to: "/ninja-turbo", description: "Escritório de inteligência: estações guiadas, responsabilidades e atividade real do projeto." },
  { id: "overview", label: "Visão Geral", group: "Visão Geral", status: "live", to: "/dashboard", description: "Resumo operacional, alertas, recomendações e atividade.", tabs: [
    { id: "resumo", label: "Resumo", to: "/dashboard" },
    { id: "hoje", label: "Hoje", to: "/hoje" },
    { id: "saude", label: "Saúde da plataforma", to: "/diagnostico" },
    { id: "infraestrutura", label: "Infraestrutura", to: "/infraestrutura" },
    { id: "caixa-ninja", label: "Caixa Ninja", to: "/caixa-ninja" },
    { id: "vpn-ninja", label: "VPN Ninja", to: "/vpn-ninja" },
    { id: "teste-microfone", label: "Teste de microfone", to: "/teste-microfone" },
    { id: "alertas", label: "Alertas", to: "/alerts" },
    { id: "capacidades", label: "Central de capacidades", to: "/capacidades" },
    { id: "pendencias", label: "Pendências e ações do dono", to: "/pendencias" },
    { id: "notificacoes", label: "Notificações", to: "/notificacoes" },
    { id: "atividade", label: "Atividade recente", to: "/atividade" },
  ] },
  { id: "ai", label: "Ninja AI", group: "Ninja AI", status: "live", to: "/conversa-ia", description: "Mentor de negócios e inteligência contextual.", tabs: [
    { id: "conversa", label: "Conversa", to: "/conversa-ia" },
    { id: "diagnosticos", label: "Diagnósticos", to: "/diagnostico-ia" },
    { id: "recomendacoes", label: "Recomendações", to: "/recomendacoes-ia" },
    { id: "cerebro", label: "Cérebro do Projeto", to: "/cerebro-projeto" },
    { id: "controle", label: "Sala de controle", to: "/intelligence" },
  ] },
  { id: "radar", label: "Radar de Mercado", group: "Radar de Mercado", status: "live", to: "/radar", description: "Mercados, oportunidades e descoberta de demanda.", tabs: [
    { id: "globo", label: "Globo de mercados", to: "/radar" },
    { id: "fontes", label: "Fontes e saúde", to: "/radar?aba=fontes" },
    { id: "ofertas", label: "Ofertas", to: "/offer-mining" },
    { id: "demanda", label: "Demanda", to: "/demand-finder" },
    { id: "viabilidade", label: "Viabilidade e margem", to: "/viabilidade" },
    { id: "renda", label: "Oportunidades de renda", to: "/oportunidades-renda" },
    { id: "laboratorio", label: "Laboratório de testes", to: "/laboratorio" },
  ] },
  { id: "offers", label: "Ofertas", group: "Ofertas", status: "live", to: "/ofertas", description: "Centro comercial: sazonalidade, Ninja Produtora, suas ofertas e ofertas de equipes parceiras.", tabs: [
    { id: "central", label: "Central de ofertas", to: "/ofertas" },
    { id: "sazonalidade", label: "Sazonalidade", to: "/sazonalidade" },
    { id: "ninja-produtora", label: "Ninja Produtora", to: "/ninja-produtora" },
    { id: "minhas-ofertas", label: "Minhas ofertas", to: "/minhas-ofertas" },
    { id: "trip-angle", label: "Trip Angle", to: "/ofertas?aba=trip-angle" },
  ] },
  { id: "gateways", label: "Plataformas gateway", group: "Plataformas gateway", status: "live", to: "/plataformas-gateway", description: "Plataformas onde você vende seus infoprodutos, abertas dentro do app.", tabs: [
    { id: "zypher", label: "Zypher", to: "/plataformas-gateway" },
  ] },
  { id: "ads-library", label: "Biblioteca de Anúncios", group: "Biblioteca de Anúncios", status: "live", to: "/ad-library", description: "Pesquisa e organização de referências de anúncios.", tabs: [
    { id: "em-alta", label: "Em alta", to: "/ad-library" },
    { id: "salvos", label: "Coleções salvas", to: "/ad-library?aba=colecoes" },
    { id: "modelar", label: "Modelar", to: "/ad-library?aba=modelar" },
  ] },
  { id: "campaigns", label: "Campanhas", group: "Campanhas", status: "live", to: "/campaigns", description: "Campanhas, canais, anúncios, orçamento e histórico.", tabs: [
    { id: "visao", label: "Visão geral", to: "/campaigns" },
    { id: "criar", label: "Criar campanha", to: "/criar-campanha" },
    { id: "disparo", label: "Central de disparo", to: "/campanhas-disparo" },
    { id: "orcamento", label: "Orçamento e teto", to: "/media-amplifier" },
    { id: "publicacao-gratuita", label: "Publicação gratuita", to: "/campaigns?aba=publicacao-gratuita" },
    { id: "organica", label: "Ninja Orgânica", to: "/ninja-organica" },
    { id: "postador-automatico", label: "Postador automático", to: "/postador-automatico" },
    { id: "historico", label: "Histórico", to: "/reports" },
  ] },
  { id: "creator", label: "Criativos e Editor", group: "Criativos e Editor", status: "live", to: "/creator", description: "Produção criativa e projetos.", tabs: [
    { id: "editor", label: "Editor", to: "/creator" },
    { id: "inteligencia-criativa", label: "Inteligência Criativa & Páginas", to: "/inteligencia-criativa" },
    { id: "biblioteca", label: "Cofre de mídia", to: "/creator?aba=biblioteca" },
    { id: "projetos", label: "Projetos", to: "/creator?aba=projetos" },
    { id: "ai-factory", label: "PROMAX AI Factory", to: "/ai-factory" },
  ] },
  { id: "factory", label: "Fábrica de Produtos", group: "Fábrica de Produtos", status: "live", to: "/fabrica", description: "Encontrar, analisar, criar e lançar produtos digitais originais com direitos conferidos.", tabs: [
    { id: "cacador", label: "Caçador", to: "/fabrica" },
    { id: "candidatos", label: "Candidatos e direitos", to: "/fabrica?aba=candidatos" },
    { id: "criar", label: "Criar e lançar", to: "/fabrica?aba=criar" },
  ] },
  { id: "seo", label: "Sites e SEO", group: "Sites e SEO", status: "live", to: "/seo-auto", description: "SEO, indexação e operação de sites.", tabs: [
    { id: "seo-auto", label: "SEO e indexação", to: "/seo-auto" },
    { id: "organico", label: "Motor orgânico", to: "/organico" },
    { id: "sites", label: "Meus sites", to: "/meus-sites" },
    { id: "palavras-chave", label: "Palavras-chave", to: "/demand-finder" },
  ] },
  { id: "sales", label: "Vendas", group: "Vendas", status: "live", to: "/sales", description: "Produtos, checkout, pedidos, clientes e membros.", tabs: [
    { id: "produtos", label: "Produtos", to: "/commerce" },
    { id: "checkout", label: "Checkout", to: "/checkout" },
    { id: "pedidos", label: "Pedidos", to: "/sales" },
    { id: "clientes", label: "Clientes", to: "/crm" },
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
    { id: "funil", label: "Funil", to: "/funnels" },
    { id: "relatorios", label: "Relatórios", to: "/reports" },
  ] },
  { id: "automation", label: "Distribuição e Automação", group: "Distribuição e Automação", status: "live", to: "/automation", block: "B6", description: "Automações com aprovação, mensagens do CRM, funis, testes A/B e fila de publicação.", tabs: [
    { id: "automacoes", label: "Automações", to: "/automation" },
    { id: "crm", label: "Mensagens do CRM", to: "/crm-mensagens" },
    { id: "funil", label: "Funis", to: "/meus-funis" },
    { id: "experimentos", label: "Experimentos", to: "/experiments" },
    { id: "fila", label: "Fila de publicação", to: "/fila-publicacao" },
  ] },
  { id: "integrations", label: "Integrações", group: "Integrações", status: "live", to: "/integrations", description: "Fontes, contas, webhooks e sincronização.", tabs: [
    { id: "fontes", label: "Todas as fontes", to: "/integrations" },
    { id: "contas", label: "Contas conectadas", to: "/conexoes" },
    { id: "registros", label: "Registros de sincronização", to: "/sincronizacoes" },
    { id: "teste", label: "Testar conexões", to: "/diagnostico/conexoes" },
    { id: "api", label: "Chaves de API", to: "/api-keys" },
  ] },
  { id: "dev", label: "Developer Ecosystem", group: "Developer Ecosystem", status: "beta", to: "/dev-ecosistema", description: "Centro de engenharia: agentes de programação, repositórios, MCP, integrações técnicas, testes e aprendizado, com estado real de cada parte." },
  { id: "security", label: "Segurança e Auditoria", group: "Segurança e Auditoria", status: "live", to: "/core", description: "Conta, organização, permissões e segurança.", tabs: [
    { id: "organizacao", label: "Organização", to: "/core" },
    { id: "permissoes", label: "Papéis e permissões", to: "/permissoes" },
    { id: "auditoria", label: "Auditoria e fraude", to: "/auditoria" },
  ] },
  { id: "settings", label: "Configurações", group: "Configurações", status: "live", to: "/settings/appearance", description: "Preferências da conta e plataforma.", tabs: [
    { id: "aparencia", label: "Aparência", to: "/settings/appearance" },
    { id: "conta", label: "Conta", to: "/core" },
    { id: "seguranca", label: "Segurança", to: "/settings/security" },
    { id: "legal", label: "Legal e LGPD", to: "/privacy" },
  ] },
  { id: "help", label: "Ajuda", group: "Ajuda", status: "live", to: "/help", description: "Primeiros passos, como ler os números e glossário." },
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
