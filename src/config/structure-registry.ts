export type StructurePanelStatus = "live" | "partial" | "soon";
export type StructurePanel = {
  id: string;
  space: string;
  route: string;
  layer: "command" | "visual" | "data" | "governance";
  status: StructurePanelStatus;
  source: string;
  notes: string;
};

export const STRUCTURE_REGISTRY: StructurePanel[] = [
  { id:"command-center", space:"Visão Geral", route:"/dashboard", layer:"command", status:"live", source:"LiveMetrics + command trend", notes:"KPIs, tendência, reator, gauge e estados honestos." },
  { id:"daily-plan", space:"Visão Geral", route:"/dashboard", layer:"command", status:"live", source:"LiveMetrics", notes:"Prioridades derivadas do estado observado; sem tarefas fictícias persistidas." },
  { id:"funnel-attribution", space:"Visão Geral", route:"/dashboard", layer:"data", status:"live", source:"LiveMetrics", notes:"Visitas/conversões/pedidos somente quando observados." },
  { id:"market-radar", space:"Radar de Mercado", route:"/radar", layer:"visual", status:"live", source:"Radar snapshots + MarketGlobe", notes:"Globo vivo e painéis de rede; ausência de fonte permanece explícita." },
  { id:"ninja-ai-control-room", space:"Ninja AI", route:"/intelligence", layer:"command", status:"live", source:"LiveMetrics + automation executions", notes:"Fluxo, módulos, log, fila e saúde fail-closed." },
  { id:"campaign-operations", space:"Campanhas", route:"/campaigns", layer:"command", status:"live", source:"LiveMetrics + campaigns + ad sync", notes:"Métricas e guardrails; ações externas exigem evidência/controle." },
  { id:"live-operation-map", space:"Campanhas", route:"/campaigns", layer:"visual", status:"partial", source:"Campaign records", notes:"Estrutura pronta; geolocalização permanece indisponível sem campo real." },
  { id:"automation-hub", space:"Distribuição e Automação", route:"/automation", layer:"command", status:"live", source:"automation workflows + executions", notes:"Hub de fluxos e execução observada." },
  { id:"data-control-room", space:"Dados e Métricas", route:"/data", layer:"data", status:"live", source:"LiveMetrics + data pipeline", notes:"Ingestão, validação, normalização, atribuição e decisão." },
  { id:"sales-command-center", space:"Vendas", route:"/sales", layer:"command", status:"live", source:"Sales/commerce records", notes:"Central comercial existente; sem métricas decorativas." },
  { id:"integration-center", space:"Integrações", route:"/integrations", layer:"governance", status:"live", source:"integration connections + readiness + audit", notes:"OAuth, contas, sincronização e auditoria." },
  { id:"security-governance", space:"Segurança e Auditoria", route:"/core", layer:"governance", status:"live", source:"project/org/RLS/audit contracts", notes:"Governança e papéis." },
  { id:"platform-status", space:"Configurações", route:"/core", layer:"governance", status:"partial", source:"Native telemetry", notes:"Métricas ficam em espera até instrumentação própria real." },
];

export const STRUCTURE_SPACES = [
  "Visão Geral","Ninja AI","Radar de Mercado","Biblioteca de Anúncios","Campanhas",
  "Criativos e Editor","Sites e SEO","Vendas","Dados e Métricas","Distribuição e Automação",
  "Integrações","Segurança e Auditoria","Configurações","Ajuda",
] as const;
