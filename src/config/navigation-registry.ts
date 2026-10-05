export type ModuleStatus = "live" | "beta" | "soon";
export type ModuleItem = {
  id: string;
  label: string;
  group: string;
  status: ModuleStatus;
  to?: string;
  description: string;
  tabs?: { id: string; label: string; to?: string }[];
};

export const navigationRegistry: ModuleItem[] = [
  { id:"overview", label:"Visão Geral", group:"Visão Geral", status:"live", to:"/dashboard", description:"Resumo operacional, alertas, recomendações e atividade.", tabs:[
    {id:"resumo",label:"Resumo",to:"/dashboard"},{id:"alertas",label:"Alertas",to:"/alerts"},{id:"notificacoes",label:"Notificações",to:"/alerts"},{id:"atividade",label:"Atividade recente",to:"/reports"}
  ]},
  { id:"ai", label:"Ninja AI", group:"Ninja AI", status:"live", to:"/intelligence", description:"Mentor de negócios e inteligência contextual.", tabs:[
    {id:"conversa",label:"Conversa",to:"/intelligence"},{id:"diagnosticos",label:"Diagnósticos",to:"/intelligence"},{id:"recomendacoes",label:"Recomendações",to:"/intelligence"}
  ]},
  { id:"radar", label:"Radar de Mercado", group:"Radar de Mercado", status:"live", to:"/radar", description:"Mercados, oportunidades e descoberta de demanda.", tabs:[
    {id:"globo",label:"Globo de mercados",to:"/radar"},{id:"ofertas",label:"Ofertas",to:"/offer-mining"},{id:"demanda",label:"Demanda",to:"/demand-finder"}
  ]},
  { id:"ads-library", label:"Biblioteca de Anúncios", group:"Biblioteca de Anúncios", status:"live", to:"/ad-library", description:"Pesquisa e organização de referências de anúncios.", tabs:[
    {id:"em-alta",label:"Em alta",to:"/ad-library"},{id:"salvos",label:"Coleções salvas",to:"/ad-library"},{id:"modelar",label:"Modelar",to:"/ad-library"}
  ]},
  { id:"campaigns", label:"Campanhas", group:"Campanhas", status:"live", to:"/campaigns", description:"Campanhas, canais, anúncios, orçamento e histórico.", tabs:[
    {id:"visao",label:"Visão geral",to:"/campaigns"},{id:"criar",label:"Criar campanha",to:"/campaigns"},{id:"orcamento",label:"Orçamento e teto",to:"/media-amplifier"},{id:"publicacao-gratuita",label:"Publicação gratuita",to:"/campaigns?aba=publicacao-gratuita"},{id:"historico",label:"Histórico",to:"/reports"}
  ]},
  { id:"creator", label:"Criativos e Editor", group:"Criativos e Editor", status:"live", to:"/creator", description:"Produção criativa e projetos.", tabs:[
    {id:"editor",label:"Editor",to:"/creator"},{id:"biblioteca",label:"Biblioteca",to:"/ad-library"},{id:"projetos",label:"Projetos",to:"/creator"}
  ]},
  { id:"seo", label:"Sites e SEO", group:"Sites e SEO", status:"live", to:"/seo-auto", description:"SEO, indexação e operação de sites.", tabs:[
    {id:"seo-auto",label:"SEO e indexação",to:"/seo-auto"},{id:"sites",label:"Meus sites",to:"/seo-auto"},{id:"palavras-chave",label:"Palavras-chave",to:"/demand-finder"}
  ]},
  { id:"sales", label:"Vendas", group:"Vendas", status:"live", to:"/sales", description:"Produtos, checkout, pedidos, clientes e membros.", tabs:[
    {id:"produtos",label:"Produtos",to:"/commerce"},{id:"checkout",label:"Checkout",to:"/checkout"},{id:"pedidos",label:"Pedidos",to:"/sales"},{id:"clientes",label:"Clientes",to:"/crm"},{id:"assinaturas",label:"Assinaturas",to:"/sales"},{id:"afiliados",label:"Afiliados",to:"/sales"},{id:"membros",label:"Área de membros",to:"/members"}
  ]},
  { id:"data", label:"Dados e Métricas", group:"Dados e Métricas", status:"live", to:"/data", description:"Dados, rastreamento, atribuição e relatórios.", tabs:[
    {id:"dados",label:"Dados",to:"/data"},{id:"rastreamento",label:"Rastreamento",to:"/track"},{id:"funil",label:"Funil",to:"/reports"},{id:"relatorios",label:"Relatórios",to:"/reports"}
  ]},
  { id:"automation", label:"Distribuição e Automação", group:"Distribuição e Automação", status:"live", to:"/automation", description:"Distribuição, CRM e automações.", tabs:[
    {id:"crm",label:"CRM",to:"/crm"},{id:"funil",label:"Funis",to:"/funnels"},{id:"automacoes",label:"Automações",to:"/automation"},{id:"experimentos",label:"Experimentos",to:"/experiments"},{id:"fila",label:"Fila de publicação",to:"/automation"}
  ]},
  { id:"integrations", label:"Integrações", group:"Integrações", status:"live", to:"/integrations", description:"Fontes, contas, webhooks e sincronização.", tabs:[
    {id:"fontes",label:"Todas as fontes",to:"/integrations"},{id:"contas",label:"Contas conectadas",to:"/integrations"},{id:"registros",label:"Registros de sincronização",to:"/integrations"},{id:"api",label:"Chaves de API",to:"/api-keys"}
  ]},
  { id:"security", label:"Segurança e Auditoria", group:"Segurança e Auditoria", status:"live", to:"/core", description:"Conta, organização, permissões e segurança.", tabs:[
    {id:"organizacao",label:"Organização",to:"/core"},{id:"permissoes",label:"Papéis e permissões",to:"/core"},{id:"auditoria",label:"Auditoria",to:"/alerts"}
  ]},
  { id:"settings", label:"Configurações", group:"Configurações", status:"live", to:"/core", description:"Preferências da conta e plataforma.", tabs:[
    {id:"conta",label:"Conta",to:"/core"},{id:"aparencia",label:"Aparência",to:"/core"},{id:"seguranca",label:"Segurança",to:"/core"},{id:"legal",label:"Legal e LGPD",to:"/privacy"}
  ]},
  { id:"help", label:"Ajuda", group:"Ajuda", status:"soon", description:"Primeiros passos, glossário, novidades e suporte."}
];

export const navigationGroups = [
  "Visão Geral","Ninja AI","Radar de Mercado","Biblioteca de Anúncios","Campanhas","Criativos e Editor","Sites e SEO","Vendas","Dados e Métricas","Distribuição e Automação","Integrações","Segurança e Auditoria","Configurações","Ajuda"
] as const;

export const liveModules = navigationRegistry.filter((m) => m.status !== "soon");
