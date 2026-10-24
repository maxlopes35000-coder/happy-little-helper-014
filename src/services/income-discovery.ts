/**
 * Ninja Income Discovery — rule-based anti-fraud checklist for income opportunities the user found.
 * The risk rules are mirrored in the database trigger `income_opportunities_fill` (server is authoritative).
 */

export type FlagAnswer = "sim" | "nao" | "nao_sei";
export type FlagAnswers = Partial<Record<string, FlagAnswer>>;
export type RiskLevel = "nao_avaliado" | "baixo" | "atencao" | "alto";
export type OpportunityStatus = "investigar" | "em_analise" | "aprovada" | "descartada";
export type OpportunityKind = "afiliado" | "marketplace" | "servico" | "infoproduto" | "produto_fisico" | "outro";

export type RedFlag = { key: string; severity: "critico" | "atencao"; question: string; why: string };

export const RED_FLAGS: RedFlag[] = [
  { key: "taxa_entrada", severity: "critico", question: "Pede pagamento para entrar, kit inicial ou taxa de ativação?", why: "Programas legítimos de afiliado não cobram para você começar a divulgar." },
  { key: "ganho_recrutamento", severity: "critico", question: "O ganho vem principalmente de recrutar outras pessoas?", why: "Renda baseada em recrutamento, e não em vendas reais, é o padrão de pirâmide." },
  { key: "renda_garantida", severity: "critico", question: "Promete renda garantida, fixa ou rápida?", why: "Nenhuma venda real garante resultado; promessa de ganho certo é sinal clássico de golpe." },
  { key: "dados_sensiveis", severity: "critico", question: "Pede senha, dados de cartão ou documentos antes de qualquer contrato?", why: "Dados sensíveis antes de um acordo formal expõem você a fraude e roubo de identidade." },
  { key: "sem_empresa", severity: "atencao", question: "Falta uma empresa identificável (nome, registro, endereço ou contato)?", why: "Sem empresa identificável, não há a quem cobrar comissões ou recorrer." },
  { key: "sem_termos", severity: "atencao", question: "Faltam termos de uso ou regras de comissão por escrito?", why: "Sem regras escritas, a comissão pode mudar ou não ser paga." },
  { key: "pressao", severity: "atencao", question: "Usa pressão de tempo (\"só hoje\", \"últimas vagas\") para você entrar?", why: "Pressão para decidir rápido impede que você confira a oportunidade." },
  { key: "pagamento_cripto", severity: "atencao", question: "Paga só em criptomoeda ou exige depósito em carteira?", why: "Pagamento só em cripto dificulta rastrear e contestar." },
  { key: "reclamacoes", severity: "atencao", question: "Há reclamações sem resposta em sites de reputação?", why: "Reclamações sem resposta indicam problemas de pagamento ou atendimento." },
];

export const RISK_LABEL: Record<RiskLevel, string> = {
  nao_avaliado: "Não avaliado",
  baixo: "Risco baixo",
  atencao: "Atenção",
  alto: "Risco alto",
};

export const STATUS_LABEL: Record<OpportunityStatus, string> = {
  investigar: "Para investigar",
  em_analise: "Em análise",
  aprovada: "Aprovada",
  descartada: "Descartada",
};

export const KIND_LABEL: Record<OpportunityKind, string> = {
  afiliado: "Programa de afiliados",
  marketplace: "Marketplace",
  servico: "Prestação de serviço",
  infoproduto: "Infoproduto",
  produto_fisico: "Produto físico (vitrine)",
  outro: "Outro",
};

const isAnswer = (v: unknown): v is FlagAnswer => v === "sim" || v === "nao" || v === "nao_sei";

/** Rows from the database are untrusted: keep only known keys with valid answers. */
export function sanitizeFlags(raw: unknown): FlagAnswers {
  const r = (raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  const out: FlagAnswers = {};
  for (const f of RED_FLAGS) if (isAnswer(r[f.key])) out[f.key] = r[f.key] as FlagAnswer;
  return out;
}

export type RiskResult = {
  level: RiskLevel;
  critical: RedFlag[];
  warnings: RedFlag[];
  pending: RedFlag[];
};

/**
 * Any critical "sim" → alto. Otherwise any question not answered sim/não (including "não sei") → nao_avaliado.
 * Otherwise any warning "sim" → atencao; all "não" → baixo.
 */
export function evaluateRisk(answers: FlagAnswers): RiskResult {
  const critical = RED_FLAGS.filter((f) => f.severity === "critico" && answers[f.key] === "sim");
  const warnings = RED_FLAGS.filter((f) => f.severity === "atencao" && answers[f.key] === "sim");
  const pending = RED_FLAGS.filter((f) => answers[f.key] !== "sim" && answers[f.key] !== "nao");
  const level: RiskLevel = critical.length ? "alto" : pending.length ? "nao_avaliado" : warnings.length ? "atencao" : "baixo";
  return { level, critical, warnings, pending };
}

export const canApprove = (level: RiskLevel) => level === "baixo" || level === "atencao";

export type OpportunityDraft = {
  name: string;
  kind: OpportunityKind;
  sourceUrl: string;
  commissionText: string;
  payoutTerms: string;
  notes: string;
  status: OpportunityStatus;
  flags: FlagAnswers;
};

/** Field validation shared by the form; returns messages keyed by field (empty object = valid). */
export function validateDraft(d: OpportunityDraft): Partial<Record<keyof OpportunityDraft, string>> {
  const errors: Partial<Record<keyof OpportunityDraft, string>> = {};
  const name = d.name.trim();
  if (!name) errors.name = "Dê um nome para a oportunidade.";
  else if (name.length > 120) errors.name = "Use até 120 caracteres.";
  const url = d.sourceUrl.trim();
  if (url) {
    let ok = false;
    try { ok = new URL(url).protocol === "https:"; } catch { ok = false; }
    if (!ok) errors.sourceUrl = "Use um link completo começando com https://";
    else if (url.length > 500) errors.sourceUrl = "Link longo demais.";
  }
  if (d.commissionText.length > 200) errors.commissionText = "Use até 200 caracteres.";
  if (d.payoutTerms.length > 300) errors.payoutTerms = "Use até 300 caracteres.";
  if (d.notes.length > 2000) errors.notes = "Use até 2000 caracteres.";
  if (d.status === "aprovada" && !canApprove(evaluateRisk(d.flags).level)) {
    errors.status = "Só dá para aprovar com o checklist completo e sem nenhum sinal crítico.";
  }
  return errors;
}
