import type { LucideIcon } from "lucide-react";
import {
  Activity,
  Bot,
  ChartNoAxesCombined,
  CircleDollarSign,
  Database,
  FileImage,
  Funnel,
  Gauge,
  Globe2,
  LayoutDashboard,
  Megaphone,
  Package,
  Radar,
  Search,
  Settings2,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Tags,
  Target,
  Users,
  Workflow,
  Wrench,
  Zap,
} from "lucide-react";

export type ModuleStatus = "live" | "beta" | "soon";

export type NinjaModule = {
  id: string;
  name: string;
  shortName: string;
  group: string;
  description: string;
  status: ModuleStatus;
  order: number;
  to: string;
  icon: LucideIcon;
  tabs?: string[];
};

export type NinjaSpace = {
  id: string;
  name: string;
  shortName: string;
  description: string;
  order: number;
  modules: NinjaModule[];
};

const define = (
  group: string,
  id: string,
  name: string,
  shortName: string,
  description: string,
  to: string,
  icon: LucideIcon,
  status: ModuleStatus = "live",
  order = 0,
): NinjaModule => ({ id, name, shortName, group, description, status, order, to, icon });

export const NINJA_SPACES: NinjaSpace[] = [
  {
    id: "overview",
    name: "Visão Geral",
    shortName: "Visão Geral",
    description: "Comando central, alertas e visão consolidada da operação.",
    order: 1,
    modules: [
      define("overview", "command-center", "Central de Comando", "Central", "Visão operacional consolidada.", "/dashboard", LayoutDashboard, "live", 1),
      define("overview", "alerts", "Alertas", "Alertas", "Sinais e estados que precisam de atenção.", "/alerts", ShieldCheck, "live", 2),
      define("overview", "reports", "Relatórios", "Relatórios", "Relatórios operacionais e financeiros.", "/reports", ChartNoAxesCombined, "live", 3),
    ],
  },
  {
    id: "ai",
    name: "Ninja AI",
    shortName: "IA",
    description: "Inteligência, diagnóstico e recomendações baseadas em evidências.",
    order: 2,
    modules: [
      define("ai", "ninja-ai", "Ninja AI", "Mentor", "Núcleo de inteligência da operação.", "/intelligence", Bot, "live", 1),
      define("ai", "ai-diagnostics", "Diagnósticos", "Diagnósticos", "Leitura de evidências e gargalos.", "/intelligence", Sparkles, "beta", 2),
      define("ai", "ai-actions", "Ações assistidas", "Ações", "Fluxos assistidos com confirmação humana.", "/intelligence", Wrench, "beta", 3),
      define("ai", "ai-agents", "Agentes", "Agentes", "Execução por agentes com permissões explícitas.", "/intelligence", Bot, "soon", 4),
    ],
  },
  {
    id: "radar",
    name: "Radar de Mercado",
    shortName: "Radar",
    description: "Mercados, demanda, ofertas e sinais por país.",
    order: 3,
    modules: [
      define("radar", "market-radar", "Radar de Mercado", "Radar", "Leitura geográfica e de mercado.", "/radar", Radar, "live", 1),
      define("radar", "demand-finder", "Demand Finder", "Demanda", "Descoberta de demanda com fontes explícitas.", "/demand-finder", Search, "live", 2),
      define("radar", "offer-mining", "Radar de Ofertas", "Ofertas", "Pesquisa e comparação de ofertas.", "/offer-mining", Tags, "live", 3),
      define("radar", "trend-engine", "Tendências", "Tendências", "Sinais de tendência separados de volume real.", "/radar", Activity, "beta", 4),
    ],
  },
  {
    id: "ads",
    name: "Biblioteca de Anúncios",
    shortName: "Anúncios",
    description: "Pesquisa, criativos e referências de publicidade.",
    order: 4,
    modules: [
      define("ads", "ad-library", "Biblioteca de Criativos", "Biblioteca", "Acervo e pesquisa de criativos.", "/ad-library", FileImage, "live", 1),
      define("ads", "ad-research", "Pesquisa de anúncios", "Pesquisa", "Pesquisa estruturada por canal.", "/ad-library", Search, "beta", 2),
      define("ads", "creative-intelligence", "Inteligência criativa", "Inteligência", "Leitura de padrões de criativos.", "/ad-library", Sparkles, "soon", 3),
    ],
  },
  {
    id: "campaigns",
    name: "Campanhas",
    shortName: "Campanhas",
    description: "Tráfego pago, campanhas e controle de investimento.",
    order: 5,
    modules: [
      define("campaigns", "campaigns", "Campanhas", "Campanhas", "Gestão de campanhas e métricas.", "/campaigns", Megaphone, "live", 1),
      define("campaigns", "media-amplifier", "Media Amplifier", "Amplificador", "Escala controlada com teto de investimento.", "/media-amplifier", Gauge, "live", 2),
      define("campaigns", "campaign-builder", "Criador de campanhas", "Criador", "Criação assistida de campanhas.", "/campaigns", Funnel, "beta", 3),
      define("campaigns", "dispatch", "Central de disparo", "Disparo", "Campanha em massa por WhatsApp, Telegram, e-mail e anúncios.", "/campanhas-disparo", Zap, "live", 5),
      define("campaigns", "scaling", "Escala automática", "Escala", "Escala condicionada a sinais reais.", "/campaigns", Target, "soon", 4),
    ],
  },
  {
    id: "creative",
    name: "Criativos e Editor",
    shortName: "Criativos",
    description: "Produção, organização e edição de materiais.",
    order: 6,
    modules: [
      define("creative", "creator", "Creator Studio", "Creator", "Criação e organização de peças.", "/creator", Sparkles, "live", 1),
      define("creative", "creative-library", "Biblioteca de criativos", "Biblioteca", "Organização dos materiais.", "/ad-library", FileImage, "live", 2),
      define("creative", "editor", "Editor avançado", "Editor", "Editor visual avançado.", "/creator", Wrench, "soon", 3),
    ],
  },
  {
    id: "seo",
    name: "Sites e SEO",
    shortName: "Sites & SEO",
    description: "SEO técnico, publicação e presença orgânica.",
    order: 7,
    modules: [
      define("seo", "seo-auto", "SEO Auto", "SEO Auto", "Sitemap, canonical, schema e publicação.", "/seo-auto", Search, "live", 1),
      define("seo", "organic-engine", "Motor orgânico", "Orgânico", "Páginas de busca, conteúdo curto e calendário sem mídia paga.", "/organico", Globe2, "live", 4),
      define("seo", "sites", "Sites", "Sites", "Estrutura e presença de sites.", "/seo-auto", Globe2, "beta", 2),
      define("seo", "indexing", "Indexação", "Indexação", "Envio e acompanhamento de indexação.", "/seo-auto", Activity, "soon", 3),
    ],
  },
  {
    id: "sales",
    name: "Vendas",
    shortName: "Vendas",
    description: "Produtos, checkout, clientes e receita.",
    order: 8,
    modules: [
      define("sales", "commerce", "Produtos e Ofertas", "Produtos", "Catálogo, ofertas e pedidos.", "/commerce", ShoppingCart, "live", 1),
      define("sales", "checkout", "Checkout", "Checkout", "Fluxo de compra e pagamentos.", "/checkout", Package, "live", 2),
      define("sales", "members", "Área do Cliente", "Membros", "Acesso e memberships.", "/members", Users, "live", 3),
      define("sales", "crm", "CRM", "CRM", "Leads e relacionamento comercial.", "/crm", Users, "live", 4),
      define("sales", "sales-center", "Central de Vendas", "Central", "Operação comercial consolidada.", "/sales", CircleDollarSign, "live", 5),
    ],
  },
  {
    id: "data",
    name: "Dados e Métricas",
    shortName: "Dados",
    description: "Dados, tracking, analytics e atribuição.",
    order: 9,
    modules: [
      define("data", "data", "Ninja Data", "Dados", "Ingestão e normalização de dados.", "/data", Database, "live", 1),
      define("data", "track", "Ninja Track", "Tracking", "Eventos, UTMs e conversões.", "/track", Activity, "live", 2),
      define("data", "analytics", "Analytics", "Analytics", "Análise de métricas e jornadas.", "/analytics", ChartNoAxesCombined, "live", 3),
      define("data", "attribution", "Atribuição", "Atribuição", "Crédito por canal e jornada.", "/analytics", Target, "beta", 4),
    ],
  },
  {
    id: "automation",
    name: "Distribuição e Automação",
    shortName: "Automação",
    description: "Fluxos, distribuição e operações recorrentes.",
    order: 10,
    modules: [
      define("automation", "crm", "Ninja CRM", "CRM", "Base unificada de leads e clientes.", "/crm", Users, "live", 1),
      define("automation", "funnels", "Ninja Funnels", "Funis", "Etapas reais por contato.", "/funnels", Funnel, "live", 2),
      define("automation", "automation", "Ninja Automation", "Automação", "Regras SE → ENTÃO com guardrails.", "/automation", Workflow, "live", 3),
      define("automation", "alerts", "Alertas", "Alertas", "Central unificada de sinais.", "/alerts", ShieldCheck, "live", 4),
      define("automation", "experiments", "Experimentos", "A/B", "Testes com gate estatístico.", "/experiments", Target, "live", 5),
      define("automation", "distribution", "Distribuição", "Distribuição", "Distribuição multicanal.", "/automation", Megaphone, "beta", 6),
      define("automation", "schedulers", "Agendadores", "Agendadores", "Execução recorrente e controlada.", "/automation", Gauge, "soon", 3),
    ],
  },
  {
    id: "integrations",
    name: "Integrações",
    shortName: "Integrações",
    description: "Conexões, contas, sincronização e fontes.",
    order: 11,
    modules: [
      define("integrations", "integrations", "Integrações", "Integrações", "Provedores e conexões.", "/integrations", Zap, "live", 1),
      define("integrations", "plugins", "Plugins", "Plugins", "Cubinhos de fontes e serviços com permissões granulares.", "/plugins", Zap, "live", 2),
      define("integrations", "api-keys", "Chaves de API", "API", "Credenciais e chaves da operação.", "/api-keys", ShieldCheck, "live", 3),
      define("integrations", "webhooks", "Webhooks", "Webhooks", "Entradas e saídas por webhook.", "/integrations", Workflow, "beta", 4),
    ],
  },
  {
    id: "security",
    name: "Segurança e Auditoria",
    shortName: "Segurança",
    description: "Permissões, organização e proteção de ações críticas.",
    order: 12,
    modules: [
      define("security", "security", "Segurança", "Segurança", "Proteções e permissões.", "/core", ShieldCheck, "live", 1),
      define("security", "audit", "Auditoria", "Auditoria", "Registro e rastreabilidade de ações.", "/core", Activity, "beta", 2),
      define("security", "roles", "Papéis e permissões", "Permissões", "Controle de acesso por função.", "/core", Users, "beta", 3),
    ],
  },
  {
    id: "settings",
    name: "Configurações",
    shortName: "Configurações",
    description: "Preferências, organização e comportamento do sistema.",
    order: 13,
    modules: [
      define("settings", "organization", "Organização", "Organização", "Conta, projeto e preferências.", "/core", Settings2, "live", 1),
      define("settings", "preferences", "Preferências", "Preferências", "Preferências da experiência.", "/core", Settings2, "beta", 2),
      define("settings", "ninja-ai-governance", "Ninja AI", "Ninja AI", "Autopilot, permissões, segurança, fontes e custo da IA.", "/intelligence", Bot, "live", 3),
      define("settings", "billing", "Faturamento", "Faturamento", "Planos e faturamento da plataforma.", "/finance", CircleDollarSign, "soon", 3),
    ],
  },
  {
    id: "help",
    name: "Ajuda",
    shortName: "Ajuda",
    description: "Primeiros passos, suporte e documentação.",
    order: 14,
    modules: [
      define("help", "getting-started", "Primeiros passos", "Primeiros passos", "Guia inicial da plataforma.", "/core", Sparkles, "live", 1),
      define("help", "support", "Suporte interno", "Suporte", "Chamados sobre a própria plataforma.", "/help", Users, "live", 2),
      define("help", "knowledge-base", "Base de conhecimento", "Base", "Glossário e orientações internas.", "/help", Activity, "live", 3),
      define("help", "whats-new", "Novidades", "Novidades", "Histórico de melhorias da plataforma.", "/core", Activity, "soon", 4),
    ],
  },
];


export const NINJA_MODULES = NINJA_SPACES.flatMap((space) => space.modules).sort((a, b) => a.order - b.order);

export const MODULE_REGISTRY = Object.fromEntries(NINJA_MODULES.map((module) => [module.id, module])) as Record<string, NinjaModule>;

export const SPACE_REGISTRY = Object.fromEntries(NINJA_SPACES.map((space) => [space.id, space])) as Record<string, NinjaSpace>;

export function getModuleByPath(pathname: string) {
  return NINJA_MODULES.find((module) => module.to === pathname);
}

export function getSpaceForPath(pathname: string) {
  return NINJA_SPACES.find((space) => space.modules.some((module) => module.to === pathname));
}
