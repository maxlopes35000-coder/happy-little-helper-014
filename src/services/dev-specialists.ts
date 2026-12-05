/**
 * The 9 engineering specialists of the Developer Ecosystem — pure catalog + availability.
 * A specialist is "operacional" only when the app has a real executor for it (a server bridge that
 * runs it and records results). Today none exists, so every specialist is "assistido" (the owner runs
 * the suggested tool by hand) and has no recorded runs — a text answer is never a completed task.
 */
import { AGENT_ADAPTERS, type EcoStatus } from "./developer-ecosystem";

export type Specialist = {
  id: string;
  name: string;
  /** Adapter ids from AGENT_ADAPTERS that can do this work. */
  tools: readonly string[];
  permissions: string;
  tasks: readonly string[];
  limitations: string;
  /** Sensitive work that always needs the owner's approval before running. */
  needsApproval: readonly string[];
  /** True only when the app itself runs this specialist and stores its results. */
  hasExecutor: boolean;
};

const BRANCH = "Mudanças só em branch + Pull Request, nunca direto na principal.";

export const DEV_SPECIALISTS: readonly Specialist[] = [
  { id: "arquitetura", name: "Arquitetura", tools: ["claude_code", "codex", "groq", "graphify"], permissions: "Leitura do repositório.", tasks: ["Mapear módulos e dependências", "Propor divisão de uma mudança grande"], limitations: "Sem Graphify conectado ao app, o mapa vem do Cérebro do Projeto e da busca no código.", needsApproval: ["Reorganizar pastas", "Trocar biblioteca central"], hasExecutor: false },
  { id: "seguranca", name: "Segurança", tools: ["claude_code", "codex"], permissions: "Leitura do repositório; nunca lê valores de segredos.", tasks: ["Revisar proteção por projeto (RLS)", "Procurar segredo exposto", "Revisar rotas públicas"], limitations: "Não altera regras do banco em produção.", needsApproval: ["Mudar regras de acesso do banco", "Trocar chaves"], hasExecutor: false },
  { id: "frontend", name: "Frontend", tools: ["claude_code", "codex", "vscode"], permissions: "Escrita em branch.", tasks: ["Criar ou ajustar telas", "Corrigir rolagem lateral no celular"], limitations: BRANCH, needsApproval: ["Mesclar na principal"], hasExecutor: false },
  { id: "backend", name: "Backend", tools: ["claude_code", "codex"], permissions: "Escrita em branch.", tasks: ["Funções de servidor", "Rotas de webhook com assinatura"], limitations: BRANCH, needsApproval: ["Mesclar na principal", "Novo segredo"], hasExecutor: false },
  { id: "banco", name: "Banco de dados", tools: ["claude_code", "codex"], permissions: "Propor migrações; nunca aplicar.", tasks: ["Desenhar tabela com RLS", "Revisar avisos do banco"], limitations: "Migração só com aprovação explícita do dono.", needsApproval: ["Aplicar migração", "Excluir dados"], hasExecutor: false },
  { id: "testes", name: "Testes", tools: ["codex", "claude_code"], permissions: "Escrita de testes em branch.", tasks: ["Criar testes de regra", "Rodar a suíte e anexar o resultado"], limitations: "Resultado só vale com a saída real dos testes.", needsApproval: [], hasExecutor: false },
  { id: "integracoes", name: "Integrações", tools: ["claude_code", "codex"], permissions: "Leitura de nomes de segredos, nunca valores.", tasks: ["Conectar API oficial", "Testar conexão real"], limitations: "Chave presente não é conexão funcionando.", needsApproval: ["Iniciar login OAuth real", "Operação paga"], hasExecutor: false },
  { id: "performance", name: "Performance", tools: ["codex", "claude_code", "cloudflare"], permissions: "Leitura do repositório e do relatório de tamanho.", tasks: ["Analisar tamanho do pacote", "Apontar telas lentas"], limitations: "Nunca remove arquivos ou recursos para reduzir MB.", needsApproval: [], hasExecutor: false },
  { id: "auditoria", name: "Auditoria", tools: ["groq", "claude_code", "codex"], permissions: "Leitura do repositório e do histórico.", tasks: ["Conferir o que está marcado como pronto", "Comparar branches e PRs"], limitations: "Não muda status para verde sem evidência.", needsApproval: [], hasExecutor: false },
];

export type SpecialistAvailability = { status: EcoStatus; label: string; reason: string; tools: string[] };

export function specialistAvailability(s: Specialist): SpecialistAvailability {
  const tools = s.tools.map((id) => AGENT_ADAPTERS.find((a) => a.id === id)?.name).filter((n): n is string => !!n);
  if (tools.length === 0) return { status: "vermelho", label: "Sem ferramenta", reason: "Nenhuma ferramenta cadastrada faz este trabalho.", tools };
  if (!s.hasExecutor) return { status: "amarelo", label: "Assistido", reason: "O app ainda não executa este especialista: você roda a ferramenta sugerida e anexa a evidência.", tools };
  return { status: "cinza", label: "Executor sem teste", reason: "Há executor, mas nenhuma execução registrada comprova o funcionamento.", tools };
}
