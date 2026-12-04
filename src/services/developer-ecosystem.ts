/**
 * NINJA DEVELOPER ECOSYSTEM (prompt-309, Fases 1–3).
 * Pure rules: which module/agent is VERDE, AMARELO, VERMELHO or CINZA.
 * VERDE only when the part exists, has a test and — when it needs a connection — the connection
 * was verified. A secret that is merely present is never "connected". Nothing here executes code.
 */
export type EcoStatus = "verde" | "amarelo" | "vermelho" | "cinza";

export const ECO_STATUS_LABEL: Record<EcoStatus, string> = {
  verde: "VERDE · implementado e testado",
  amarelo: "AMARELO · parcial ou aguardando conexão",
  vermelho: "VERMELHO · ausente",
  cinza: "CINZA · não testado / não verificado",
};

/** Live signals read by the screen. `nao_verificado` = the read failed or the person cannot read it. */
export type GithubBrainSignal = "conectado" | "nao_conectado" | "nao_verificado";
export type EcoSignals = {
  githubBrain: GithubBrainSignal;
  /** Names of server secrets that are set (values never leave the server). null = not checked. */
  secretsPresent: readonly string[] | null;
};

export type EcoLink = { label: string; to: string };

export type EcoModule = {
  id: string;
  name: string;
  purpose: string;
  /** Existing screens reused — never duplicated. */
  reuses: readonly EcoLink[];
  implemented: readonly string[];
  missing: readonly string[];
  /** Test files that cover what is implemented (paths from repo root). */
  tests: readonly string[];
  dependsOn: "nada" | "github_brain" | "externo";
  externalNote?: string;
  phase: number;
};

export const ECO_MODULES: readonly EcoModule[] = [
  {
    id: "agentes", name: "Central de agentes de programação", phase: 6,
    purpose: "Ver quais agentes existem, o que cada um faz e como conectar de forma oficial.",
    reuses: [{ label: "Cérebro do Projeto", to: "/cerebro-projeto" }],
    implemented: ["Catálogo de agentes com modo real (servidor ou assistido)", "Escolha de agente só entre os realmente disponíveis"],
    missing: ["Adaptador de servidor para Codex (OpenAI) e Claude (Anthropic) — sem chave configurada", "Ponte local autorizada para CLIs"],
    tests: ["src/services/developer-ecosystem.test.ts"], dependsOn: "externo",
    externalNote: "Codex CLI, Claude Code CLI e extensões rodam no computador; o site não os alcança sem uma ponte instalada e autorizada.",
  },
  {
    id: "repositorios", name: "Central de repositórios", phase: 5,
    purpose: "Repositório, commits, issues e índice do código, lidos com chave cifrada no servidor.",
    reuses: [{ label: "Cérebro do Projeto", to: "/cerebro-projeto" }],
    implemented: ["Conexão GitHub cifrada (só Owner)", "Índice do código, perguntas, mapa do PROGRESS e briefing", "Commits das últimas 24 h e issues abertas", "Central GitHub: branches × principal, PRs com conflito/checks e GitHub Actions (leitura)"],
    missing: ["Criar branch e PR pelo app (exige chave Nível 2 e sua confirmação)", "Logs detalhados de CI e comparação de alterações por arquivo"],
    tests: ["src/services/project-brain.test.ts", "src/services/github-central.test.ts"], dependsOn: "github_brain",
  },
  {
    id: "graphify", name: "Graphify Architecture Intelligence", phase: 4,
    purpose: "Mapa de símbolos, chamadas e impacto de mudanças pelo servidor MCP oficial do Graphify.",
    reuses: [],
    implemented: [],
    missing: ["Conexão ao MCP hospedado (api.graphify.com/mcp) — exige login OAuth do dono ou token de API para uso sem navegador", "Painel de nós, relações e impacto"],
    tests: [], dependsOn: "externo",
    externalNote: "Hoje o Graphify se conecta ao agente de programação do dono (Claude Code, Codex, Cursor, VS Code). Não há conexão dentro do app — nada é simulado.",
  },
  {
    id: "mcp", name: "Central MCP", phase: 7,
    purpose: "Servidores MCP: o próprio NINJA PROMAX e os de terceiros, com transporte, escopos e estado.",
    reuses: [],
    implemented: ["Servidor MCP próprio em /mcp com 3 ferramentas de leitura (produtos, pedidos, campanhas) e login OAuth", "Catálogo de servidores com documentação oficial"],
    missing: ["Teste ao vivo do endereço publicado", "Adicionar/autenticar servidores de terceiros dentro do app"],
    tests: ["src/services/developer-ecosystem.test.ts"], dependsOn: "externo",
    externalNote: "Conectar um MCP no ChatGPT ou no Claude não o conecta ao NINJA PROMAX.",
  },
  {
    id: "integracoes", name: "Central de integrações técnicas", phase: 5,
    purpose: "Registro universal de fornecedores com autenticação, limites e fallback.",
    reuses: [{ label: "Todas as fontes", to: "/integrations" }, { label: "Testar conexões", to: "/diagnostico/conexoes" }],
    implemented: ["Registro universal de provedores com fallback por categoria", "Teste real de conexões no servidor"],
    missing: ["Provedores de agentes de código no mesmo registro"],
    tests: ["src/services/integration-lifecycle.test.ts", "src/services/intelligence/exa-provider.test.ts"], dependsOn: "nada",
  },
  {
    id: "laboratorio", name: "Laboratório de desenvolvimento", phase: 9,
    purpose: "Tarefas com repositório, branch, objetivo, agente, arquivos, testes e PR.",
    reuses: [{ label: "Briefing do Cérebro", to: "/cerebro-projeto?aba=briefing" }],
    implemented: ["Briefing de tarefa e criação de issue a partir do Cérebro", "Quadro local de tarefas com etapas, histórico e aprovação explícita"],
    missing: ["Ponte autorizada para execução real por agentes", "Criação de branch/PR e isolamento por branch/worktree"],
    tests: ["src/services/project-brain.test.ts", "src/services/supervised-orchestration.test.ts"], dependsOn: "github_brain",
  },
  {
    id: "learning", name: "Learning Hub", phase: 8,
    purpose: "Trilhas curtas de marketing, criação de produtos e tráfego com prática guiada e fontes oficiais.",
    reuses: [],
    implemented: ["3 trilhas com 11 aulas, objetivos e exercícios práticos", "Links para materiais oficiais e progresso local validado"],
    missing: ["Sincronização de progresso por projeto entre dispositivos", "Importação de PDFs/links com controle de origem e licença", "Tutor contextual sobre materiais autorizados"],
    tests: ["src/services/learning-hub.test.ts"], dependsOn: "nada",
  },
  {
    id: "documentacao", name: "Biblioteca de documentação", phase: 2,
    purpose: "Documentos do cérebro, decisões e auditorias do próprio projeto.",
    reuses: [{ label: "Perguntar ao Cérebro", to: "/cerebro-projeto?aba=perguntar" }],
    implemented: ["docs/cerebro, PROGRESS.md e decisões indexados e pesquisáveis pelo Cérebro"],
    missing: ["Documentação oficial externa (MCP, Codex, Claude Code, VS Code) indexada"],
    tests: ["src/services/project-brain.test.ts"], dependsOn: "github_brain",
  },
  {
    id: "qualidade", name: "Central de testes e qualidade", phase: 10,
    purpose: "Saúde de cada tela com evidência e funções com prova.",
    reuses: [{ label: "Saúde da plataforma", to: "/diagnostico" }, { label: "Central de capacidades", to: "/capacidades" }],
    implemented: ["Diagnóstico com evidência por tela e leituras ao vivo", "Central de capacidades com estado comprovado"],
    missing: ["Histórico de cobertura de testes por commit"],
    tests: ["src/services/system-diagnostics.test.ts", "src/services/capability-registry.test.ts"], dependsOn: "nada",
  },
  {
    id: "historico", name: "Histórico de tarefas e auditorias", phase: 9,
    purpose: "O que cada ferramenta fez, quando e com qual resultado.",
    reuses: [{ label: "Auditoria e fraude", to: "/auditoria" }, { label: "Atividade recente", to: "/atividade" }],
    implemented: ["Registro de uso das ferramentas do Cérebro", "Auditoria de mudanças no banco por gatilho"],
    missing: ["Histórico unificado de tarefas de agentes externos"],
    tests: ["src/services/activity-feed.test.ts"], dependsOn: "nada",
  },
];

export function moduleStatus(m: EcoModule, s: EcoSignals): { status: EcoStatus; reason: string } {
  if (m.implemented.length === 0) return { status: "vermelho", reason: `Ausente — planejado para a Fase ${m.phase}.` };
  if (m.tests.length === 0) return { status: "cinza", reason: "Existe, mas sem teste que comprove." };
  if (m.dependsOn === "github_brain") {
    if (s.githubBrain === "nao_verificado") return { status: "cinza", reason: "Não consegui verificar a conexão com o GitHub (só o Owner lê)." };
    if (s.githubBrain === "nao_conectado") return { status: "amarelo", reason: "Aguardando conexão do GitHub no Cérebro do Projeto." };
    return m.missing.length ? { status: "amarelo", reason: "GitHub conectado; partes ainda planejadas." } : { status: "verde", reason: "GitHub conectado e testado." };
  }
  if (m.dependsOn === "externo") return { status: "amarelo", reason: m.externalNote ?? "Aguardando conexão externa." };
  return m.missing.length ? { status: "amarelo", reason: "Parcial: parte já funciona, parte planejada." } : { status: "verde", reason: "Implementado e testado." };
}

export function countStatuses(s: EcoSignals): Record<EcoStatus, number> {
  const out: Record<EcoStatus, number> = { verde: 0, amarelo: 0, vermelho: 0, cinza: 0 };
  for (const m of ECO_MODULES) out[moduleStatus(m, s).status] += 1;
  return out;
}

/* ───────────── Agents ───────────── */

export type AgentMode = "servidor" | "assistido";
export type AgentAdapter = {
  id: string;
  name: string;
  vendor: string;
  /** "servidor" = the app itself may call it with a server secret; "assistido" = runs on the owner's machine. */
  mode: AgentMode;
  secretNames: readonly string[];
  /** May receive repository code (privacy rule of the Project Brain). */
  mayReceiveCode: boolean;
  capabilities: readonly AgentCapability[];
  docUrl: string;
  howToConnect: string;
};

export type AgentCapability = "arquitetura" | "pesquisa" | "codigo" | "auditoria" | "testes" | "documentacao" | "otimizacao";

export const AGENT_ADAPTERS: readonly AgentAdapter[] = [
  { id: "groq", name: "Groq (Cérebro do Projeto)", vendor: "Groq", mode: "servidor", secretNames: ["GROQ_API_KEY"], mayReceiveCode: true, capabilities: ["arquitetura", "pesquisa", "documentacao", "auditoria"], docUrl: "https://console.groq.com/docs", howToConnect: "Já usado pelo Cérebro do Projeto para responder sobre o código." },
  { id: "cloudflare", name: "Cloudflare Workers AI (Cérebro)", vendor: "Cloudflare", mode: "servidor", secretNames: ["CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN"], mayReceiveCode: true, capabilities: ["arquitetura", "documentacao"], docUrl: "https://developers.cloudflare.com/workers-ai/", howToConnect: "Reserva do Cérebro quando o Groq não responde." },
  { id: "codex", name: "OpenAI Codex", vendor: "OpenAI", mode: "assistido", secretNames: [], mayReceiveCode: false, capabilities: ["codigo", "testes", "auditoria"], docUrl: "https://developers.openai.com/codex", howToConnect: "Codex CLI/extensão no seu computador ou Codex Cloud ligado ao GitHub; mudanças sempre em branch + Pull Request." },
  { id: "claude_code", name: "Claude Code", vendor: "Anthropic", mode: "assistido", secretNames: [], mayReceiveCode: false, capabilities: ["arquitetura", "codigo", "auditoria", "documentacao"], docUrl: "https://docs.anthropic.com/en/docs/claude-code/overview", howToConnect: "Claude Code CLI ou extensão do VS Code no seu computador; mudanças em branch + Pull Request." },
  { id: "vscode", name: "Visual Studio Code", vendor: "Microsoft", mode: "assistido", secretNames: [], mayReceiveCode: false, capabilities: ["codigo"], docUrl: "https://code.visualstudio.com/docs/copilot/chat/mcp-servers", howToConnect: "Abra o repositório clonado no VS Code; o navegador não lê arquivos locais sem ponte autorizada." },
  { id: "graphify", name: "Graphify", vendor: "Graphify", mode: "assistido", secretNames: [], mayReceiveCode: false, capabilities: ["arquitetura", "auditoria"], docUrl: "https://docs.graphify.com/platform/graphify-mcp", howToConnect: "Adicione o MCP https://api.graphify.com/mcp ao seu agente (Claude Code/Codex) e entre pelo navegador." },
];

/** An adapter is usable by the app only in server mode with every secret present. Presence ≠ tested. */
export function agentAvailability(a: AgentAdapter, secretsPresent: readonly string[] | null): { status: EcoStatus; reason: string } {
  if (a.mode === "assistido") return { status: "amarelo", reason: "Assistido: roda no seu computador ou na conta do fornecedor, fora do app." };
  if (secretsPresent === null) return { status: "cinza", reason: "Não verificado." };
  const missing = a.secretNames.filter((n) => !secretsPresent.includes(n));
  if (missing.length) return { status: "amarelo", reason: "Aguardando chave no servidor." };
  return { status: "amarelo", reason: "Chave presente no servidor; teste pelo Cérebro do Projeto." };
}

export type AgentRole = { id: string; name: string; does: string; needs: AgentCapability };
export const AGENT_ROLES: readonly AgentRole[] = [
  { id: "arquiteto", name: "Arquiteto", does: "Analisa o projeto e planeja a solução.", needs: "arquitetura" },
  { id: "pesquisador", name: "Pesquisador", does: "Consulta documentação e fontes oficiais.", needs: "pesquisa" },
  { id: "desenvolvedor", name: "Desenvolvedor", does: "Propõe ou executa alterações autorizadas, em branch.", needs: "codigo" },
  { id: "auditor", name: "Auditor", does: "Examina segurança, dependências e riscos.", needs: "auditoria" },
  { id: "testador", name: "Testador", does: "Executa testes e valida resultados.", needs: "testes" },
  { id: "documentador", name: "Documentador", does: "Atualiza documentação e histórico.", needs: "documentacao" },
  { id: "otimizador", name: "Otimizador", does: "Aponta melhorias de desempenho e arquitetura.", needs: "otimizacao" },
];

/**
 * Suggests agents for a role: first those the app can call now (server mode, secrets present),
 * then assisted ones. Never suggests an adapter lacking the capability.
 */
export function suggestAgents(role: AgentRole, secretsPresent: readonly string[] | null): { ready: AgentAdapter[]; assisted: AgentAdapter[] } {
  const able = AGENT_ADAPTERS.filter((a) => a.capabilities.includes(role.needs));
  const ready = able.filter((a) => a.mode === "servidor" && secretsPresent !== null && a.secretNames.every((n) => secretsPresent.includes(n)));
  const assisted = able.filter((a) => a.mode === "assistido");
  return { ready, assisted };
}

/** Files can only be touched by one agent at a time: a second claim on an overlapping path is refused. */
export function canClaimFiles(active: readonly { agentId: string; paths: readonly string[] }[], agentId: string, paths: readonly string[]): boolean {
  const overlaps = (a: string, b: string) => a === b || a.startsWith(`${b}/`) || b.startsWith(`${a}/`);
  return !active.some((t) => t.agentId !== agentId && t.paths.some((p) => paths.some((q) => overlaps(p, q))));
}

/* ───────────── MCP catalog ───────────── */

export type McpServerEntry = {
  id: string; name: string; vendor: string; category: string; transport: string; auth: string;
  tools: string; docUrl: string; ownedByApp: boolean; limitation: string;
};

export const MCP_CATALOG: readonly McpServerEntry[] = [
  { id: "ninja", name: "NINJA PROMAX (este app)", vendor: "Próprio", category: "Dados do negócio", transport: "Streamable HTTP em /mcp", auth: "OAuth da conta do app; cada ferramenta lê como o usuário logado", tools: "list_products, list_orders, list_campaigns (somente leitura)", docUrl: "https://modelcontextprotocol.io", ownedByApp: true, limitation: "A versão nova só vale no endereço publicado depois de publicar de novo." },
  { id: "graphify", name: "Graphify", vendor: "Graphify", category: "Desenvolvimento", transport: "Streamable HTTP (api.graphify.com/mcp)", auth: "OAuth no navegador; token de API para uso sem navegador", tools: "símbolos, chamadas, impacto, memória da equipe, status de revisão de PR", docUrl: "https://docs.graphify.com/platform/graphify-mcp", ownedByApp: false, limitation: "Conecta-se ao seu agente de programação, não ao app." },
  { id: "github", name: "GitHub MCP Server", vendor: "GitHub", category: "Repositórios", transport: "Streamable HTTP ou local", auth: "OAuth ou token pessoal do GitHub", tools: "repositórios, issues, pull requests, Actions", docUrl: "https://github.com/github/github-mcp-server", ownedByApp: false, limitation: "O app usa a conexão própria do Cérebro do Projeto, não este servidor." },
];

/** Mandatory flow around any implementation (shown on screen, followed by agents). */
export const PREFLIGHT_STEPS = [
  "Identificar a funcionalidade", "Consultar o mapa do código (Graphify quando conectado; senão Cérebro/busca)", "Localizar os arquivos envolvidos",
  "Investigar dependências", "Consultar testes relacionados", "Calcular o impacto provável", "Planejar a alteração",
] as const;
export const POSTFLIGHT_STEPS = [
  "Conferir o diff", "Executar os testes", "Consultar de novo as dependências", "Atualizar a documentação", "Confirmar o commit", "Registrar evidências",
] as const;

/** Secret names the screen may ask about (only presence is returned, never values). */
export const ECO_SECRET_NAMES = Array.from(new Set(AGENT_ADAPTERS.flatMap((a) => a.secretNames)));
