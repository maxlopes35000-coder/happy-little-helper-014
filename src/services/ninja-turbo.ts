/** Office contracts are navigation-only; they do not grant execution permissions. */
import type { ActivityEvent } from "./activity-feed";

export type TurboAgent = {
  id: string;
  name: string;
  sector: string;
  responsibility: string;
  input: string;
  output: string;
  sources: readonly string[];
  tools: readonly { label: string; href: string }[];
  execution: "guided";
  limit: string;
};

export const TURBO_AGENTS: readonly TurboAgent[] = [
  { id: "strategist", name: "PROMAX STRATEGIST", sector: "Estratégia", responsibility: "Planejar a próxima ação com evidências do projeto.", input: "Objetivo e contexto do projeto", output: "Plano para revisão", sources: ["Fatos citados da Ninja AI"], tools: [{ label: "Ninja AI", href: "/conversa-ia" }, { label: "Recomendações", href: "/recomendacoes-ia" }], execution: "guided", limit: "Apenas as ações já validadas pela Ninja AI podem ser aplicadas, com confirmação." },
  { id: "radar", name: "PROMAX RADAR", sector: "Oportunidades", responsibility: "Examinar sinais e oportunidades por país e fonte.", input: "País, termo e período", output: "Sinais com origem e cobertura", sources: ["Sinais do Radar", "Ofertas de mercado"], tools: [{ label: "Radar", href: "/radar" }], execution: "guided", limit: "Interesse não comprova vendas; não inicia coleta externa nesta tela." },
  { id: "research", name: "PROMAX RESEARCH", sector: "Pesquisa", responsibility: "Comparar referências e identificar lacunas nas evidências.", input: "Mercado e referências autorizadas", output: "Hipóteses e limitações", sources: ["Referências de anúncios", "Ofertas observadas"], tools: [{ label: "Concorrência", href: "/radar?aba=concorrencia" }, { label: "Biblioteca de anúncios", href: "/ad-library" }], execution: "guided", limit: "Sem scraping, reprodução de materiais ou acesso a fontes não autorizadas." },
  { id: "product", name: "PROMAX PRODUCT", sector: "Produtos", responsibility: "Desenvolver produtos com direitos e viabilidade conferidos.", input: "Ideia, público e evidências de direitos", output: "Produto privado e revisão de qualidade", sources: ["Candidatos e direitos", "Versões da Fábrica"], tools: [{ label: "Fábrica", href: "/fabrica" }, { label: "Ninja Produtora", href: "/ninja-produtora" }], execution: "guided", limit: "Aprovação de venda depende dos portões existentes; nenhuma venda é garantida." },
  { id: "creative", name: "PROMAX CREATIVE", sector: "Criação", responsibility: "Preparar mídia a partir de um briefing aprovado.", input: "Briefing e materiais autorizados", output: "Mídia privada para revisão", sources: ["Projetos do editor", "Cofre de mídia"], tools: [{ label: "Editor", href: "/creator" }, { label: "AI Factory", href: "/ai-factory" }], execution: "guided", limit: "Geração exige a confirmação e os provedores disponíveis no editor; vídeo IA pode estar indisponível." },
  { id: "copy", name: "PROMAX COPY", sector: "Oferta", responsibility: "Estruturar ofertas e páginas sem prova inventada.", input: "Produto revisado e condições comerciais", output: "Oferta e página privadas", sources: ["Planos de oferta", "Versões de páginas"], tools: [{ label: "Minhas ofertas", href: "/minhas-ofertas" }, { label: "Ninja AI", href: "/conversa-ia" }], execution: "guided", limit: "Não publica sem consentimento; não inventa escassez, depoimentos ou garantias." },
  { id: "traffic", name: "PROMAX TRAFFIC", sector: "Campanhas", responsibility: "Planejar campanhas dentro dos limites aprovados.", input: "Produto, canal e teto de orçamento", output: "Rascunho de campanha", sources: ["Campanhas", "Rascunhos e limites"], tools: [{ label: "Campanhas", href: "/campaigns" }, { label: "Criar campanha", href: "/criar-campanha" }], execution: "guided", limit: "Não envia anúncios nem aumenta gastos; conta conectada não autoriza publicação." },
  { id: "sales", name: "PROMAX SALES", sector: "Vendas", responsibility: "Analisar pedidos e conversões com origem comprovada.", input: "Período e pedidos observados", output: "Análise comercial rastreável", sources: ["Pedidos", "Origem das vendas"], tools: [{ label: "Vendas", href: "/sales" }, { label: "Funil", href: "/funnels" }], execution: "guided", limit: "Sem movimentação financeira, alteração de checkout ou mistura com demonstração." },
  { id: "analyst", name: "PROMAX ANALYST", sector: "Dados", responsibility: "Revisar métricas, cobertura e sincronizações.", input: "Fonte, propriedade e período", output: "Relatório com limitações", sources: ["Métricas do projeto", "Relatórios autorizados"], tools: [{ label: "Dados", href: "/data" }, { label: "Fontes e saúde", href: "/radar?aba=fontes" }], execution: "guided", limit: "Sem fonte não há número; nenhuma propriedade externa é selecionada automaticamente." },
  { id: "automation", name: "PROMAX AUTOMATION", sector: "Operações", responsibility: "Revisar regras, aprovações e falhas operacionais.", input: "Regra e revisão humana", output: "Decisão registrada no módulo de automações", sources: ["Regras de automação", "Execuções existentes"], tools: [{ label: "Automações", href: "/automation" }, { label: "Atividade", href: "/atividade" }], execution: "guided", limit: "Não encadeia agentes nem envia mensagens nesta tela; regras existentes continuam autoritativas." },
];

/** Even an approval cannot create an executor that does not exist. */
export function canTurboExecute(_agentId: string, _approved: boolean): false {
  return false;
}

const OPERATIONAL_CATEGORIES = new Set(["campanhas", "alertas", "ia", "criativos", "publicacao", "integracoes"]);

export function turboActivity(events: readonly ActivityEvent[]): ActivityEvent[] {
  return events.filter((event) => OPERATIONAL_CATEGORIES.has(event.category))
    .filter((event) => Number.isFinite(Date.parse(event.at)))
    .filter((event, index, rows) => rows.findIndex((other) => other.id === event.id) === index)
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

export function filterTurboAgents(search: string): readonly TurboAgent[] {
  const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const term = normalize(search);
  return TURBO_AGENTS.filter((agent) => normalize([agent.name, agent.sector, agent.responsibility, ...agent.sources].join(" ")).includes(term));
}

export function turboReadCoverage(status: readonly { ok: boolean; capped: boolean }[]) {
  return {
    state: status.length === 0 ? "unverified" : status.some((source) => !source.ok) ? "partial" : "observed",
    capped: status.some((source) => source.capped),
  } as const;
}