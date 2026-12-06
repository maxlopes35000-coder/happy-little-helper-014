/**
 * Central de pendências e ações do dono (prompt-310, seções 2 e 15).
 * Regras puras: o estado de cada pendência vem de uma verificação real (conexões, nível do GitHub)
 * ou fica AMARELO/CINZA. Nada aqui executa ação, pede senha ou marca algo como feito sem evidência.
 */
import type { EcoStatus } from "./developer-ecosystem";

export type PendingPriority = "alta" | "media" | "baixa";
export type PendingOwner = "dono" | "sistema" | "provedor";
export type IntegrationState = "connected" | "configured" | "not_connected" | "error" | "soon";

export type PendingCheck =
  | { kind: "integration"; id: string }
  | { kind: "github_level"; level: 2 }
  | { kind: "manual" }
  | { kind: "planned" };

export type PendingItem = {
  id: string;
  title: string;
  moduleId: string;
  module: string;
  /** Agrupa ações que se resolvem no mesmo lugar, para o dono não repetir configurações. */
  group: string;
  priority: PendingPriority;
  owner: PendingOwner;
  external: boolean;
  service: string;
  reason: string;
  where: { label: string; to: string; search?: Readonly<Record<string, string>> };
  steps: readonly string[];
  permissions: string;
  risk: string;
  howToTest: string;
  expected: string;
  check: PendingCheck;
};

export const PENDING_MODULES: Record<string, string> = {
  campanhas: "Campanhas e anúncios",
  dados: "Dados e métricas",
  vendas: "Vendas e pagamentos",
  engenharia: "Centro de engenharia",
  infraestrutura: "Independência e infraestrutura",
  seguranca: "Segurança",
  radar: "Radar e fontes",
  criacao: "Criação e páginas",
};

const GOOGLE_STEPS = [
  "Abra Conexões e escolha Google.",
  "Entre com a conta Google dona das contas de anúncio e das propriedades.",
  "Aceite somente as permissões de leitura pedidas na tela oficial do Google.",
  "Volte ao app e escolha a conta/propriedade certa.",
] as const;

export const PENDING_ITEMS: readonly PendingItem[] = [
  {
    id: "google-ads", title: "Autorizar Google Ads", moduleId: "campanhas", module: PENDING_MODULES["campanhas"]!, group: "Google — uma autorização",
    priority: "alta", owner: "dono", external: true, service: "Google Ads",
    reason: "Sem a sua autorização o app não lê gastos, cliques e conversões reais das campanhas.",
    where: { label: "Conexões", to: "/conexoes" }, steps: GOOGLE_STEPS,
    permissions: "Leitura de relatórios do Google Ads; token de desenvolvedor aprovado pelo Google.",
    risk: "Baixo — só leitura. Nenhuma campanha é criada ou alterada.",
    howToTest: "Em Saúde da plataforma → Testar conexões, rode o teste do Google Ads.",
    expected: "Cartão do Google Ads como Conectado, com o nome da conta.",
    check: { kind: "integration", id: "google-ads" },
  },
  {
    id: "google-analytics", title: "Autorizar Google Analytics (GA4)", moduleId: "dados", module: PENDING_MODULES["dados"]!, group: "Google — uma autorização",
    priority: "media", owner: "dono", external: true, service: "Google Analytics",
    reason: "Visitas e conversões do site só aparecem como OBSERVADO depois da autorização.",
    where: { label: "Conexões", to: "/conexoes" }, steps: GOOGLE_STEPS,
    permissions: "Leitura da propriedade GA4.", risk: "Baixo — só leitura.",
    howToTest: "Testar conexões → Google Analytics.", expected: "Propriedade GA4 listada e última leitura com data.",
    check: { kind: "integration", id: "google-analytics" },
  },
  {
    id: "search-console", title: "Autorizar Google Search Console", moduleId: "dados", module: PENDING_MODULES["dados"]!, group: "Google — uma autorização",
    priority: "media", owner: "dono", external: true, service: "Google Search Console",
    reason: "Buscas e posições reais dos seus sites dependem desta permissão.",
    where: { label: "Conexões", to: "/conexoes" }, steps: GOOGLE_STEPS,
    permissions: "Leitura do Search Console do site.", risk: "Baixo — só leitura; o app nunca promete indexação.",
    howToTest: "Testar conexões → Search Console.", expected: "Site verificado listado.",
    check: { kind: "integration", id: "search-console" },
  },
  {
    id: "meta-ads", title: "Autorizar Meta Ads (Facebook e Instagram)", moduleId: "campanhas", module: PENDING_MODULES["campanhas"]!, group: "Meta",
    priority: "alta", owner: "dono", external: true, service: "Meta Ads",
    reason: "Comparação Google × Meta e teto de risco precisam dos números reais da conta de anúncios.",
    where: { label: "Conexões", to: "/conexoes" },
    steps: ["Abra Conexões e escolha Meta.", "Entre com o perfil que administra a conta de anúncios.", "Aceite as permissões de leitura de anúncios.", "Escolha a conta de anúncios."],
    permissions: "ads_read na conta de anúncios.", risk: "Baixo — só leitura; nada é publicado.",
    howToTest: "Testar conexões → Meta Ads.", expected: "Conta de anúncios conectada com nome visível.",
    check: { kind: "integration", id: "meta-ads" },
  },
  {
    id: "tiktok-ads", title: "Autorizar TikTok Ads", moduleId: "campanhas", module: PENDING_MODULES["campanhas"]!, group: "TikTok",
    priority: "baixa", owner: "dono", external: true, service: "TikTok Ads",
    reason: "Métricas do TikTok só entram depois da autorização oficial do anunciante.",
    where: { label: "Conexões", to: "/conexoes" },
    steps: ["Abra Conexões e escolha TikTok.", "Autorize a conta de anunciante na tela oficial do TikTok.", "Volte ao app e confirme a conta."],
    permissions: "Leitura de relatórios do anunciante.", risk: "Baixo — só leitura.",
    howToTest: "Testar conexões → TikTok Ads.", expected: "Anunciante conectado.",
    check: { kind: "integration", id: "tiktok-ads" },
  },
  {
    id: "stripe", title: "Conectar Stripe para vendas reais", moduleId: "vendas", module: PENDING_MODULES["vendas"]!, group: "Pagamentos",
    priority: "media", owner: "dono", external: true, service: "Stripe",
    reason: "Pedidos só contam como OBSERVADO quando chegam por aviso assinado do provedor de pagamento.",
    where: { label: "Integrações", to: "/integrations" },
    steps: ["Abra Integrações → Stripe.", "Siga a conexão oficial (a chave vai direto para o cofre do servidor, nunca pelo chat).", "Cadastre o endereço de aviso mostrado na tela no painel da Stripe."],
    permissions: "Chave secreta restrita e segredo do aviso (webhook).", risk: "Médio — envolve dinheiro; o app não cobra nada sozinho.",
    howToTest: "Faça um pagamento de teste no modo teste da Stripe.", expected: "Pedido aparece em Vendas com selo OBSERVADO.",
    check: { kind: "integration", id: "stripe" },
  },
  {
    id: "hotmart", title: "Ligar avisos de venda da Hotmart", moduleId: "vendas", module: PENDING_MODULES["vendas"]!, group: "Plataformas de venda",
    priority: "media", owner: "dono", external: true, service: "Hotmart",
    reason: "Vendas da Hotmart só entram quando o primeiro aviso real chega (o evento de teste não conta).",
    where: { label: "Integrações", to: "/integrations" },
    steps: ["Em Integrações → Hotmart, crie o endereço de aviso.", "Cole o endereço no painel da Hotmart (Webhook).", "Aguarde a primeira venda real."],
    permissions: "Acesso de produtor à configuração de webhook.", risk: "Baixo.",
    howToTest: "Veja o cartão da Hotmart após a primeira venda.", expected: "AVISO REAL RECEBIDO com data.",
    check: { kind: "integration", id: "hotmart" },
  },
  {
    id: "kiwify", title: "Ligar avisos de venda da Kiwify", moduleId: "vendas", module: PENDING_MODULES["vendas"]!, group: "Plataformas de venda",
    priority: "media", owner: "dono", external: true, service: "Kiwify",
    reason: "Vendas da Kiwify só entram quando o primeiro aviso real chega.",
    where: { label: "Integrações", to: "/integrations" },
    steps: ["Em Integrações → Kiwify, crie o endereço de aviso.", "Cole no painel da Kiwify (Webhooks).", "Aguarde a primeira venda real."],
    permissions: "Acesso de produtor à configuração de webhook.", risk: "Baixo.",
    howToTest: "Veja o cartão da Kiwify após a primeira venda.", expected: "AVISO REAL RECEBIDO com data.",
    check: { kind: "integration", id: "kiwify" },
  },
  {
    id: "github-nivel2", title: "Liberar Nível 2 do GitHub (criar branches e PRs pelo app)", moduleId: "engenharia", module: PENDING_MODULES["engenharia"]!, group: "GitHub",
    priority: "media", owner: "dono", external: true, service: "GitHub",
    reason: "Hoje a chave é só de leitura (Nível 1). Criar branch, preparar alteração e abrir PR exige permissão de escrita.",
    where: { label: "Cérebro do Projeto", to: "/cerebro-projeto" },
    steps: ["No GitHub, crie uma chave de acesso fina só para este repositório com Contents, Pull requests e Issues em leitura e escrita.", "Em Cérebro do Projeto, troque a chave e escolha Nível 2.", "Clique em Testar conexão."],
    permissions: "Contents, Pull requests e Issues: leitura e escrita no repositório do app.",
    risk: "Médio — permite escrever no repositório; merge e publicação continuam exigindo sua confirmação.",
    howToTest: "Testar conexão no Cérebro do Projeto.", expected: "Nível 2 confirmado e central GitHub mostrando branches e PRs.",
    check: { kind: "github_level", level: 2 },
  },
  {
    id: "graphify-conta", title: "Entrar no Graphify com a sua conta", moduleId: "engenharia", module: PENDING_MODULES["engenharia"]!, group: "Agentes de programação",
    priority: "baixa", owner: "dono", external: true, service: "Graphify",
    reason: "O Graphify ligado ao seu agente de programação não está ligado ao app; a conexão do app exige login oficial seu.",
    where: { label: "Centro de engenharia", to: "/dev-ecosistema" },
    steps: ["Crie ou acesse sua conta no Graphify.", "Indexe o repositório do app no Graphify.", "Quando o cliente do app existir, autorize pela tela oficial (OAuth)."],
    permissions: "Leitura do índice do repositório no Graphify.", risk: "Baixo — o app não envia senha nem reaproveita credenciais de outros serviços.",
    howToTest: "No Centro de engenharia, o módulo Graphify passa a mostrar o commit indexado.", expected: "Commit indexado e data de atualização visíveis.",
    check: { kind: "manual" },
  },
  {
    id: "agentes-chave", title: "Decidir como conectar Codex e Claude Code", moduleId: "engenharia", module: PENDING_MODULES["engenharia"]!, group: "Agentes de programação",
    priority: "baixa", owner: "dono", external: true, service: "OpenAI / Anthropic",
    reason: "Executar tarefas desses agentes pelo app exige chave paga oficial ou uma ponte instalada no seu computador. Sem isso, eles ficam no modo assistido.",
    where: { label: "Centro de engenharia", to: "/dev-ecosistema" },
    steps: ["Escolha: chave oficial no servidor (uso pago) ou continuar no modo assistido.", "Se escolher chave, cadastre-a no cofre de segredos do projeto, nunca no chat."],
    permissions: "Chave de API do fornecedor escolhido.", risk: "Médio — gera custo por uso; nada roda sem sua autorização.",
    howToTest: "Centro de engenharia → Agentes de programação.", expected: "Agente aparece como disponível pelo servidor.",
    check: { kind: "manual" },
  },
  {
    id: "backup-origem", title: "Conferir o backup antes de qualquer migração", moduleId: "infraestrutura", module: PENDING_MODULES["infraestrutura"]!, group: "Independência (migração)",
    priority: "alta", owner: "dono", external: false, service: "Seu computador",
    reason: "Nenhuma mudança de banco acontece sem backup conferido e restaurável.",
    where: { label: "Infraestrutura", to: "/infraestrutura" },
    steps: ["Rode o verificador do backup no seu computador (guia COMO_CONFERIR_BACKUP em docs/migracao).", "Envie a saída do verificador na conversa (ela não contém senhas)."],
    permissions: "Nenhuma conta nova.", risk: "Nenhum — só leitura do arquivo.",
    howToTest: "A saída do verificador lista as tabelas encontradas.", expected: "Tabelas do backup batem com as da origem.",
    check: { kind: "manual" },
  },
  {
    id: "raio-x-destino", title: "Rodar o Raio-X do banco de destino", moduleId: "infraestrutura", module: PENDING_MODULES["infraestrutura"]!, group: "Independência (migração)",
    priority: "alta", owner: "dono", external: true, service: "Banco de destino",
    reason: "Sem o inventário do destino não dá para planejar a migração com segurança.",
    where: { label: "Infraestrutura", to: "/infraestrutura" },
    steps: ["Abra o editor SQL do banco de destino.", "Rode o script raio-x-destino.sql (só leitura).", "Envie o resultado na conversa."],
    permissions: "Acesso de leitura ao banco de destino.", risk: "Nenhum — o script só lê.",
    howToTest: "O resultado traz a lista de tabelas e políticas do destino.", expected: "Inventário do destino registrado no plano.",
    check: { kind: "manual" },
  },
  {
    id: "avisos-banco", title: "Aprovar correções revisadas dos avisos do banco", moduleId: "seguranca", module: PENDING_MODULES["seguranca"]!, group: "Segurança",
    priority: "media", owner: "dono", external: false, service: "Banco do app",
    reason: "Avisos de desempenho e proteção de senha vazada exigem mudança revisada, uma política por vez, com sua aprovação.",
    where: { label: "Saúde da plataforma", to: "/diagnostico" },
    steps: ["Leia cada proposta (política atual × proposta e testes de acesso).", "Aprove na conversa só as que concordar."],
    permissions: "Aprovação do dono.", risk: "Médio — mudanças de permissão podem bloquear telas se feitas sem teste.",
    howToTest: "Testes de acesso permitido/negado rodam depois de cada mudança.", expected: "Aviso some e nenhuma tela perde acesso.",
    check: { kind: "manual" },
  },
  {
    id: "reddit", title: "Aprovação comercial do Reddit", moduleId: "radar", module: PENDING_MODULES["radar"]!, group: "Fontes do Radar",
    priority: "baixa", owner: "provedor", external: true, service: "Reddit",
    reason: "O uso comercial da API do Reddit depende de aprovação do próprio Reddit.",
    where: { label: "Fontes e saúde", to: "/radar", search: { aba: "fontes" } },
    steps: ["Solicite acesso comercial no portal oficial de desenvolvedores do Reddit.", "Quando aprovado, conecte em Fontes e saúde."],
    permissions: "Aplicativo aprovado pelo Reddit.", risk: "Baixo.",
    howToTest: "Fontes e saúde → Reddit.", expected: "Fonte respondendo com data da última coleta.",
    check: { kind: "manual" },
  },
  {
    id: "provas-checkout", title: "Cadastrar provas sociais autorizadas e links de checkout", moduleId: "criacao", module: PENDING_MODULES["criacao"]!, group: "Criação e páginas",
    priority: "media", owner: "dono", external: false, service: "Inteligência Criativa",
    reason: "Páginas e criativos bloqueiam depoimentos sem autorização e botões sem link HTTPS de checkout.",
    where: { label: "Inteligência Criativa", to: "/inteligencia-criativa" },
    steps: ["Cadastre só depoimentos com autorização de uso.", "Informe o link HTTPS do checkout de cada oferta."],
    permissions: "Autorização de quem deu o depoimento.", risk: "Baixo.",
    howToTest: "Gere a arquitetura de página da oferta.", expected: "Página sem bloqueio de prova ou checkout.",
    check: { kind: "manual" },
  },
  {
    id: "graphify-cliente", title: "Cliente MCP do Graphify dentro do app", moduleId: "engenharia", module: PENDING_MODULES["engenharia"]!, group: "Construção técnica",
    priority: "media", owner: "sistema", external: true, service: "Graphify",
    reason: "Ainda não construído: falta o fluxo OAuth/PKCE oficial e o cliente Streamable HTTP.",
    where: { label: "Centro de engenharia", to: "/dev-ecosistema" },
    steps: ["Construção técnica — não depende de você até a etapa de autorizar."], permissions: "—", risk: "—",
    howToTest: "Handshake real e lista de ferramentas.", expected: "Ferramentas do Graphify listadas no Centro de engenharia.",
    check: { kind: "planned" },
  },
  {
    id: "learning-sync", title: "Sincronizar progresso do Learning Hub", moduleId: "engenharia", module: PENDING_MODULES["engenharia"]!, group: "Construção técnica",
    priority: "baixa", owner: "sistema", external: false, service: "NINJA PROMAX",
    reason: "O MVP já permite estudar e marcar aulas neste navegador; falta persistência por projeto e sincronização entre dispositivos.",
    where: { label: "Learning Hub", to: "/dev-ecosistema" },
    steps: ["Desenhar tabela e RLS por projeto.", "Criar migration revisável e testes de isolamento.", "Aplicar somente após backup validado e aprovação do dono."], permissions: "Acesso autenticado ao projeto; leitura e escrita por papel, sem acesso cruzado.", risk: "Médio — envolve dados de progresso; migration não deve ser aplicada sem validação.",
    howToTest: "Marcar uma aula em dois dispositivos e confirmar sincronização no mesmo projeto, sem vazamento entre projetos.", expected: "Progresso sincronizado e isolado por projeto.",
    check: { kind: "planned" },
  },
  {
    id: "orquestracao", title: "Conectar ponte de execução multiagente", moduleId: "engenharia", module: PENDING_MODULES["engenharia"]!, group: "Construção técnica",
    priority: "baixa", owner: "sistema", external: true, service: "NINJA PROMAX + agente autorizado",
    reason: "O quadro local de planejamento, etapas e aprovações já existe; falta a ponte oficial para executar tarefas em agentes reais com isolamento de arquivos.",
    where: { label: "Orquestração supervisionada", to: "/dev-ecosistema" },
    steps: ["Definir o agente e o ambiente autorizados.", "Implementar ponte com escopos mínimos e isolamento por branch/worktree.", "Exigir aprovação antes de qualquer escrita e validar o resultado por testes."], permissions: "Acesso explicitamente autorizado ao repositório e aos arquivos selecionados.", risk: "Alto — execução pode alterar código; exige branch isolada, revisão e confirmação.",
    howToTest: "Executar uma tarefa de teste em branch descartável, verificar arquivos tocados, logs e PR sem merge.", expected: "Agente real executa apenas a tarefa aprovada e entrega evidência auditável.",
    check: { kind: "planned" },
  },
];

export type PendingSignals = {
  /** Estado por id de conexão, lido agora. null = leitura falhou (não verificado). */
  integrations: Readonly<Record<string, IntegrationState>> | null;
  /** Nível da chave do GitHub (0 = sem conexão). null = não verificado. */
  githubLevel: 0 | 1 | 2 | null;
};

export type PendingEvaluation = { status: EcoStatus; reason: string; done: boolean };

export function evaluatePending(item: PendingItem, s: PendingSignals): PendingEvaluation {
  const c = item.check;
  if (c.kind === "planned") return { status: "vermelho", reason: "Ausente — ainda não construído.", done: false };
  if (c.kind === "manual") return { status: "amarelo", reason: "Aguardando — o app não consegue confirmar isso sozinho.", done: false };
  if (c.kind === "github_level") {
    if (s.githubLevel === null) return { status: "cinza", reason: "Não verificado (só o Owner lê a conexão do GitHub).", done: false };
    if (s.githubLevel >= c.level) return { status: "verde", reason: `Nível ${s.githubLevel} confirmado.`, done: true };
    return { status: "amarelo", reason: s.githubLevel === 0 ? "GitHub não conectado." : `Chave atual é Nível ${s.githubLevel} (só leitura).`, done: false };
  }
  if (s.integrations === null) return { status: "cinza", reason: "Não verificado — a leitura das conexões falhou.", done: false };
  const st = s.integrations[c.id];
  switch (st) {
    case "connected": return { status: "verde", reason: "Conectado e verificado agora.", done: true };
    case "error": return { status: "vermelho", reason: "A última verificação falhou — reconecte.", done: false };
    case "configured": return { status: "amarelo", reason: "Credenciais presentes; falta a autorização ou a primeira leitura real.", done: false };
    case "not_connected": return { status: "amarelo", reason: "Aguardando a sua conexão.", done: false };
    case "soon": return { status: "vermelho", reason: "Integração ainda não implementada.", done: false };
    default: return { status: "cinza", reason: "Sem informação desta conexão.", done: false };
  }
}

export type PendingFilters = {
  modulo?: string;
  prioridade?: PendingPriority;
  responsavel?: PendingOwner;
  externo?: "sim" | "nao";
  concluidas?: boolean;
};

const PRIORITY_ORDER: Record<PendingPriority, number> = { alta: 0, media: 1, baixa: 2 };

export function filterPending(items: readonly PendingItem[], s: PendingSignals, f: PendingFilters): { item: PendingItem; ev: PendingEvaluation }[] {
  return items
    .map((item) => ({ item, ev: evaluatePending(item, s) }))
    .filter(({ item, ev }) =>
      (!f.modulo || item.moduleId === f.modulo)
      && (!f.prioridade || item.priority === f.prioridade)
      && (!f.responsavel || item.owner === f.responsavel)
      && (!f.externo || item.external === (f.externo === "sim"))
      && (f.concluidas || !ev.done))
    .sort((a, b) => PRIORITY_ORDER[a.item.priority] - PRIORITY_ORDER[b.item.priority]);
}

/** Agrupa por `group`, mantendo a ordem de prioridade do primeiro item de cada grupo. */
export function groupPending<T extends { item: PendingItem }>(rows: readonly T[]): { group: string; rows: T[] }[] {
  const out: { group: string; rows: T[] }[] = [];
  for (const r of rows) {
    const g = out.find((x) => x.group === r.item.group);
    if (g) g.rows.push(r); else out.push({ group: r.item.group, rows: [r] });
  }
  return out;
}

export function countPending(items: readonly PendingItem[], s: PendingSignals): Record<EcoStatus, number> & { donoAberto: number } {
  const out = { verde: 0, amarelo: 0, vermelho: 0, cinza: 0, donoAberto: 0 };
  for (const i of items) {
    const ev = evaluatePending(i, s);
    out[ev.status] += 1;
    if (i.owner === "dono" && !ev.done) out.donoAberto += 1;
  }
  return out;
}

/** Lê os filtros do endereço sem confiar em valores desconhecidos. */
export function parsePendingSearch(search: Record<string, unknown>): PendingFilters {
  const out: PendingFilters = {};
  const m = search["modulo"];
  if (typeof m === "string" && m in PENDING_MODULES) out.modulo = m;
  const p = search["prioridade"];
  if (p === "alta" || p === "media" || p === "baixa") out.prioridade = p;
  const r = search["responsavel"];
  if (r === "dono" || r === "sistema" || r === "provedor") out.responsavel = r;
  const e = search["externo"];
  if (e === "sim" || e === "nao") out.externo = e;
  if (search["concluidas"] === true || search["concluidas"] === "true" || search["concluidas"] === "1") out.concluidas = true;
  return out;
}
