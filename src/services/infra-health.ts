/**
 * A9 · Saúde da plataforma — regras puras (sem rede, sem banco).
 * - Catálogo das fontes de desenvolvimento/infraestrutura (o que lê, o que NÃO permite, custo informado).
 * - Classificação da auditoria interna do banco em linguagem simples.
 * - Assinatura de estado: evento só nasce quando o estado MUDA (nunca a cada coleta).
 * - Teto de gasto (80%), chave perto de expirar e limpeza de texto externo (redigir + instrução suspeita).
 */
import { detectarInstrucaoSuspeita, redigir } from "./project-brain";

export type Selo = "OBSERVADO" | "MANUAL" | "ESTIMADO" | "DEMONSTRAÇÃO" | "AGUARDANDO CONEXÃO" | "INDISPONÍVEL" | "DESATUALIZADO";

export type InfraSourceId =
  | "github" | "banco" | "monitor" | "sentry" | "vercel" | "railway" | "cloudflare" | "google_sc_ga4" | "drive_notion" | "stripe_restrita";

export type InfraSource = {
  id: InfraSourceId;
  ordem: number;
  nome: string;
  oQueE: string;
  le: string[];
  naoPermite: string[];
  custo: string;
  /** Segredo(s) do servidor que indicam a chave cadastrada. Vazio = não precisa de chave. */
  segredos: string[];
  passos: string[];
  /** "pronto" = existe leitura real no app; "planejado" = cartão e passo a passo, coleta ainda não construída. */
  coleta: "pronto" | "planejado";
  href?: string;
  docOficial: string;
};

/** Custos: informados pelo dono em 08/11/2026. Sempre conferir de novo na doc oficial antes de assinar. */
export const CUSTO_CONFERIDO_EM = "08/11/2026 (informado por você — confira na doc oficial antes de assinar)";

export const INFRA_SOURCES: InfraSource[] = [
  {
    id: "github", ordem: 1, nome: "GitHub (Cérebro do Projeto)",
    oQueE: "É onde mora o código da plataforma. A Ninja lê os arquivos para responder com a fonte.",
    le: ["arquivos do repositório", "mudanças (commits)", "tarefas (issues)"],
    naoPermite: ["apagar ou alterar código", "publicar nada", "ver outros repositórios não marcados"],
    custo: "Grátis para repositório privado [CONFIRMAR NA DOC OFICIAL].",
    segredos: [], coleta: "pronto", href: "/cerebro-projeto",
    passos: ["Já conectado pelo Cérebro do Projeto.", "Para revogar ou trocar a chave, abra o Cérebro do Projeto → Conexão."],
    docOficial: "https://docs.github.com/pt/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens",
  },
  {
    id: "banco", ordem: 2, nome: "Banco da plataforma (auditoria interna)",
    oQueE: "Confere se as tabelas do seu próprio banco estão protegidas. Não precisa de chave de fora.",
    le: ["lista de tabelas e regras de proteção", "funções especiais", "pastas públicas de arquivos"],
    naoPermite: ["mudar ou corrigir nada sozinha", "ler o conteúdo das tabelas"],
    custo: "Já incluído no seu backend.",
    segredos: [], coleta: "pronto",
    passos: ["Nada para fazer: clique em \"Auditar agora\"."],
    docOficial: "https://www.postgresql.org/docs/current/ddl-rowsecurity.html",
  },
  {
    id: "monitor", ordem: 3, nome: "Monitor de disponibilidade (UptimeRobot ou Better Stack)",
    oQueE: "Um serviço que visita seu site de tempos em tempos e avisa se ele cair.",
    le: ["site no ar ou fora", "tempo de resposta"],
    naoPermite: ["criar, pausar ou apagar monitores", "mudar contatos de aviso"],
    custo: "Plano grátis [CONFIRMAR NA DOC OFICIAL].",
    segredos: ["UPTIMEROBOT_READONLY_KEY"], coleta: "planejado",
    passos: [
      "Crie a conta no UptimeRobot e um monitor HTTP para o endereço do seu site.",
      "Em Integrations & API, gere a \"Read-Only API Key\". NÃO use a \"Main API Key\" (ela pode apagar monitores).",
      "Cole a chave só no formulário seguro quando ele for liberado aqui (coleta planejada).",
    ],
    docOficial: "https://uptimerobot.com/api/",
  },
  {
    id: "sentry", ordem: 4, nome: "Sentry (erros do app)",
    oQueE: "Guarda os erros que acontecem no app para a gente ver o que quebrou.",
    le: ["erros novos nas últimas 24 h, com resumo redigido"],
    naoPermite: ["apagar ou resolver erros", "mudar configurações do projeto"],
    custo: "Plano grátis para um desenvolvedor [CONFIRMAR NA DOC OFICIAL].",
    segredos: ["SENTRY_READONLY_TOKEN"], coleta: "planejado",
    passos: [
      "No Sentry: Settings → Auth Tokens (ou Internal Integration) → criar token.",
      "Marque só project:read e event:read. NÃO marque nada com write ou admin.",
      "Cole só no formulário seguro quando ele for liberado aqui (coleta planejada).",
    ],
    docOficial: "https://docs.sentry.io/api/auth/",
  },
  {
    id: "vercel", ordem: 5, nome: "Vercel",
    oQueE: "Um lugar onde sites podem ser publicados. Só vale conectar se você já tiver projeto lá.",
    le: ["projetos", "publicações (deployments)", "erro de build", "domínios"],
    naoPermite: ["publicar, apagar ou mudar projetos", "mudar domínio ou plano"],
    custo: "Hobby é grátis só para uso pessoal e NÃO comercial. Site que vende exige o Pro, a partir de US$ 20 por usuário/mês.",
    segredos: ["VERCEL_READONLY_TOKEN"], coleta: "planejado",
    passos: [
      "Só conecte se já usa a Vercel. Não publique site de venda no plano Hobby.",
      "Account Settings → Tokens → criar com validade curta e escopo só do time/projeto [CONFIRMAR NA DOC OFICIAL se há token só leitura].",
      "Cole só no formulário seguro quando ele for liberado aqui (coleta planejada).",
    ],
    docOficial: "https://vercel.com/docs/rest-api",
  },
  {
    id: "railway", ordem: 6, nome: "Railway",
    oQueE: "Roda pequenos serviços fora do backend. Só vale se algum coletor não couber aqui.",
    le: ["serviços", "publicações", "uso e custo do mês"],
    naoPermite: ["criar, parar ou apagar serviços", "mudar plano ou cartão"],
    custo: "Free com US$ 1 de crédito/mês, teste único de US$ 5, Hobby US$ 5/mês. Cobra por uso: defina um teto no próprio Railway.",
    segredos: ["RAILWAY_READONLY_TOKEN"], coleta: "planejado",
    passos: [
      "Só conecte se usar de verdade.",
      "Crie um token de projeto/time com o menor acesso possível [CONFIRMAR NA DOC OFICIAL se há token só leitura].",
      "Defina limite de gasto no Railway e digite o teto aqui para o aviso de 80%.",
    ],
    docOficial: "https://docs.railway.com/reference/public-api",
  },
  {
    id: "cloudflare", ordem: 7, nome: "Cloudflare",
    oQueE: "Cuida de domínio, segurança e tráfego dos seus sites.",
    le: ["zona (DNS e SSL)", "análises de tráfego", "projetos Pages"],
    naoPermite: ["mudar DNS", "publicar ou apagar sites"],
    custo: "Plano grátis [CONFIRMAR NA DOC OFICIAL: uso comercial no Pages].",
    segredos: ["CLOUDFLARE_READONLY_TOKEN"], coleta: "planejado",
    passos: [
      "My Profile → API Tokens → Create Token → modelo \"Read all resources\" ou personalizado só com Zone:Read e Analytics:Read.",
      "Limite à sua zona e coloque data de validade.",
      "Cole só no formulário seguro quando ele for liberado aqui (coleta planejada).",
    ],
    docOficial: "https://developers.cloudflare.com/fundamentals/api/get-started/create-token/",
  },
  {
    id: "google_sc_ga4", ordem: 8, nome: "Google Search Console e GA4",
    oQueE: "Mostram cliques, buscas e visitas dos sites que a plataforma cria.",
    le: ["cliques e impressões", "indexação", "visitas"],
    naoPermite: ["mudar sites ou propriedades", "apagar dados"],
    custo: "Grátis; autorização Google (OAuth).",
    segredos: [], coleta: "planejado", href: "/conexoes",
    passos: ["A autorização Google ficou para depois, no mesmo fluxo do Google Ads (planejado)."],
    docOficial: "https://developers.google.com/webmaster-tools",
  },
  {
    id: "drive_notion", ordem: 9, nome: "Google Drive e Notion",
    oQueE: "Base de conhecimento da Ninja: só as pastas e páginas que você escolher.",
    le: ["documentos escolhidos (só leitura)"],
    naoPermite: ["editar ou apagar documentos", "ler pastas não escolhidas"],
    custo: "Grátis (OAuth).",
    segredos: [], coleta: "planejado",
    passos: ["Planejado: depois de Search Console e GA4."],
    docOficial: "https://developers.notion.com/docs/authorization",
  },
  {
    id: "stripe_restrita", ordem: 10, nome: "Stripe (chave restrita, só leitura)",
    oQueE: "Mostra a saúde dos pagamentos: eventos recentes e falhas de aviso de venda.",
    le: ["eventos recentes", "falhas de webhook"],
    naoPermite: ["cobrar, reembolsar ou mudar preços", "ver dados completos de cartão"],
    custo: "Já é seu (modo teste até um pagamento de teste passar).",
    segredos: ["STRIPE_RESTRICTED_READ_KEY"], coleta: "planejado",
    passos: [
      "Só depois do pagamento de teste.",
      "Developers → API keys → Create restricted key → tudo em \"None\" e só Events e Webhook Endpoints em \"Read\". Nunca use a chave secreta completa (sk_live).",
    ],
    docOficial: "https://docs.stripe.com/keys#limit-access",
  },
];

export type SourceState = { id: InfraSourceId; selo: Selo; motivo: string };

/** Estado honesto do cartão: nada fica verde sem leitura real. */
export function sourceState(src: InfraSource, input: { secretsPresentes: ReadonlySet<string>; githubConectado: boolean; bancoAuditadoEm: string | null }): SourceState {
  if (src.id === "github") {
    return input.githubConectado
      ? { id: src.id, selo: "OBSERVADO", motivo: "Conexão testada pelo Cérebro do Projeto." }
      : { id: src.id, selo: "AGUARDANDO CONEXÃO", motivo: "Cole a chave no Cérebro do Projeto." };
  }
  if (src.id === "banco") {
    return input.bancoAuditadoEm
      ? { id: src.id, selo: "OBSERVADO", motivo: `Última auditoria em ${input.bancoAuditadoEm}.` }
      : { id: src.id, selo: "AGUARDANDO CONEXÃO", motivo: "Ainda não auditado. Clique em \"Auditar agora\"." };
  }
  const temChave = src.segredos.length > 0 && src.segredos.every((s) => input.secretsPresentes.has(s));
  if (src.coleta === "planejado") {
    return temChave
      ? { id: src.id, selo: "INDISPONÍVEL", motivo: "Chave guardada, mas a leitura ainda é planejada — nada é mostrado como conectado." }
      : { id: src.id, selo: "AGUARDANDO CONEXÃO", motivo: "Sem chave. Siga o passo a passo; a leitura é planejada." };
  }
  return { id: src.id, selo: temChave ? "OBSERVADO" : "AGUARDANDO CONEXÃO", motivo: temChave ? "Chave presente." : "Sem chave." };
}

// ---------------- Auditoria interna do banco ----------------

export type DbCatalog = {
  sem_rls: string[];
  rls_sem_politica: string[];
  sem_workspace: string[];
  definer_sem_search_path: string[];
  buckets_publicos: string[];
  total_tabelas: number;
  lido_em: string;
};

export type DbFindingKind = "sem_rls" | "rls_sem_politica" | "sem_workspace" | "definer_sem_search_path" | "bucket_publico";
export type DbFinding = { kind: DbFindingKind; alvo: string; severidade: "critico" | "atencao" | "info"; motivo: string; oQueFazer: string };

/** Tabelas que só o servidor usa: RLS ligado sem política = trancada de propósito para usuários. */
const SERVER_ONLY = /(_secrets|_oauth_states|_idempotency|_webhook_events|_engine_runs)$/;

function list(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

export function parseDbCatalog(raw: unknown): DbCatalog {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    sem_rls: list(r.sem_rls),
    rls_sem_politica: list(r.rls_sem_politica),
    sem_workspace: list(r.sem_workspace),
    definer_sem_search_path: list(r.definer_sem_search_path),
    buckets_publicos: list(r.buckets_publicos),
    total_tabelas: typeof r.total_tabelas === "number" ? r.total_tabelas : Number(r.total_tabelas ?? 0) || 0,
    lido_em: typeof r.lido_em === "string" ? r.lido_em : "",
  };
}

export function classifyDbAudit(cat: DbCatalog): DbFinding[] {
  const out: DbFinding[] = [];
  for (const t of cat.sem_rls) out.push({
    kind: "sem_rls", alvo: t, severidade: "critico",
    motivo: "Esta tabela está SEM proteção por linha: qualquer pessoa com acesso ao app pode tentar ler ou mudar tudo nela.",
    oQueFazer: "Pedir à Lovable para ligar a proteção (RLS) e criar regras de quem pode ler e escrever.",
  });
  for (const t of cat.rls_sem_politica) {
    const intencional = SERVER_ONLY.test(t);
    out.push({
      kind: "rls_sem_politica", alvo: t, severidade: intencional ? "info" : "atencao",
      motivo: intencional
        ? "Trancada de propósito: só o servidor usa esta tabela, nenhum usuário consegue ler."
        : "A proteção está ligada, mas sem nenhuma regra: ninguém do app consegue ler. Pode ser de propósito ou uma tela quebrada.",
      oQueFazer: intencional ? "Nada a fazer." : "Confirmar se alguma tela precisa ler esta tabela; se sim, pedir uma regra de leitura.",
    });
  }
  for (const f of cat.definer_sem_search_path) out.push({
    kind: "definer_sem_search_path", alvo: f, severidade: "atencao",
    motivo: "Função com poder especial sem caminho fixo de busca: pode ser enganada para usar uma tabela falsa.",
    oQueFazer: "Pedir à Lovable para fixar o search_path dessa função.",
  });
  for (const b of cat.buckets_publicos) out.push({
    kind: "bucket_publico", alvo: b, severidade: "atencao",
    motivo: "Pasta de arquivos pública: qualquer pessoa com o link vê os arquivos.",
    oQueFazer: "Confirmar que só há arquivos públicos nela (ex.: imagens do site). Se houver algo privado, torná-la privada.",
  });
  for (const t of cat.sem_workspace) out.push({
    kind: "sem_workspace", alvo: t, severidade: "info",
    motivo: "Tabela sem ligação a conta/projeto. Normal para tabelas globais (catálogos, países); um problema se guardar dado de cliente.",
    oQueFazer: "Só agir se ela guardar dados de um projeto.",
  });
  return out;
}

export function dbAttentionCount(findings: readonly DbFinding[]): number {
  return findings.filter((f) => f.severidade !== "info").length;
}

/** Assinatura estável do que importa: muda só quando um ponto de atenção aparece/some. */
export function dbSignature(findings: readonly DbFinding[]): string {
  const keys = findings.filter((f) => f.severidade !== "info").map((f) => `${f.kind}:${f.alvo}`).sort();
  return keys.length ? keys.join("|") : "ok";
}

export type InfraEventDraft = {
  provedor: string; tipo: "banco_atencao" | "banco_ok"; severidade: "info" | "atencao" | "critico"; titulo: string; resumo: string; ref: string;
};

/** Gera evento SÓ quando o estado mudou desde a última leitura. Primeira leitura limpa não gera aviso. */
export function dbEventFor(prevSignature: string | null, findings: readonly DbFinding[]): InfraEventDraft | null {
  const sig = dbSignature(findings);
  if (prevSignature === sig) return null;
  if (sig === "ok") {
    if (prevSignature === null) return null;
    return { provedor: "banco", tipo: "banco_ok", severidade: "info", titulo: "Banco sem pontos de atenção", resumo: "Os pontos de atenção anteriores foram resolvidos.", ref: `banco:${hash(sig)}` };
  }
  const n = dbAttentionCount(findings);
  const critico = findings.some((f) => f.severidade === "critico");
  const alvos = findings.filter((f) => f.severidade !== "info").slice(0, 5).map((f) => f.alvo).join(", ");
  return {
    provedor: "banco", tipo: "banco_atencao", severidade: critico ? "critico" : "atencao",
    titulo: `Banco: ${n} ${n === 1 ? "ponto" : "pontos"} de atenção`,
    resumo: `Itens: ${alvos}${n > 5 ? "…" : ""}.`, ref: `banco:${hash(sig)}`,
  };
}

/** Hash curto e estável (FNV-1a) — só para referência de idempotência, não para segurança. */
export function hash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, "0");
}

// ---------------- Teto de gasto, validade, texto externo ----------------

export type SpendCheck = { estado: "sem_dado" | "ok" | "acima_80" | "acima_teto"; pct: number | null; selo: Selo };

/** Gasto vem da fonte (OBSERVADO) ou não existe; teto é digitado (MANUAL). Sem gasto informado, não há número. */
export function spendCheck(gastoInformado: number | null | undefined, teto: number | null | undefined): SpendCheck {
  if (gastoInformado == null || !Number.isFinite(gastoInformado) || teto == null || !(teto > 0)) return { estado: "sem_dado", pct: null, selo: "AGUARDANDO CONEXÃO" };
  const pct = Math.round((gastoInformado / teto) * 1000) / 10;
  return { estado: pct >= 100 ? "acima_teto" : pct >= 80 ? "acima_80" : "ok", pct, selo: "OBSERVADO" };
}

export function keyExpiring(expiresAt: string | null | undefined, now: Date, dias = 7): "sem_validade" | "expirada" | "expirando" | "ok" {
  if (!expiresAt) return "sem_validade";
  const t = Date.parse(expiresAt);
  if (!Number.isFinite(t)) return "sem_validade";
  const diff = t - now.getTime();
  if (diff <= 0) return "expirada";
  return diff <= dias * 86_400_000 ? "expirando" : "ok";
}

/** Texto de log/erro de fora: segredos viram [REDIGIDO] e ordens viram aviso. Nunca é executado. */
export function limparTextoExterno(text: string, max = 400): { texto: string; redigidos: number; aviso: string | null } {
  const { text: red, count } = redigir(text);
  const suspeito = detectarInstrucaoSuspeita(red) ?? (/\b(apague|delete|drop|remova|destroy)\b.{0,40}\b(servi[cç]o|service|banco|database|projeto|project|tabela|table)/i.test(red) ? "pedido de apagar algo" : null);
  return {
    texto: red.length > max ? `${red.slice(0, max)}…` : red,
    redigidos: count,
    aviso: suspeito ? "Este texto contém uma frase que parece uma ordem. Tratado só como informação; nenhuma ação foi feita." : null,
  };
}

/** Pergunta pré-pronta para a Ninja com o evento já redigido. */
export function perguntaSobreEvento(e: { titulo: string; resumo: string }): string {
  const t = limparTextoExterno(`${e.titulo}. ${e.resumo}`, 380).texto;
  return `Recebi este aviso da Saúde da plataforma: "${t}". O que isso significa e qual o próximo passo seguro?`;
}
