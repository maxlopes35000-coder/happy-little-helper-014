/**
 * A11 · Vigia + Caixa Ninja — regras puras (sem rede, sem banco).
 * - LEVE: a vigia resolve sozinha (só "tentar de novo" uma coleta do globo, com limite).
 * - PESADO: vai para o Caixa Ninja; o dono escolhe [Assumir o risco] ou [Mandar para a Lovable].
 * - BLOQUEADO: dinheiro ou apagar dados — nunca executado, nem com "Assumir o risco".
 */
import type { DbFinding } from "./infra-health";

export type Peso = "leve" | "pesado" | "bloqueado";
export type Area = "globo" | "banco" | "codigo" | "credencial" | "dinheiro";
/** Únicas ações que o servidor sabe executar. Qualquer outra coisa só vira proposta. */
export type Acao = "tentar_coleta_de_novo" | "abrir_tarefa_github";

export type VigiaSource = {
  slug: string; name: string; state: string; collector_status: string;
  last_error: string | null; next_run_at: string | null; last_ok_at: string | null;
  cadence_minutes: number | null; faltaChave: boolean;
};

export type Achado = {
  ref: string; area: Area; peso: Peso; titulo: string; explicacao: string; sugestao: string;
  acao: Acao | null; alvo: string | null;
};

/** No máximo esta quantidade de tentativas automáticas por fonte por dia. Depois, vira pesado. */
export const MAX_AUTO_POR_DIA = 3;
/** Teto de ações automáticas por rodada da vigia. */
export const MAX_AUTO_POR_RODADA = 5;

const PALAVRAS_PROIBIDAS = /(saque|transfer|pagamento|payout|refund|reembolso|cobran|delete|apagar|drop\s|truncate)/i;

/** Dinheiro/apagar dados é sempre bloqueado, qualquer que seja a origem. */
export function ehBloqueado(texto: string, area: Area): boolean {
  return area === "dinheiro" || PALAVRAS_PROIBIDAS.test(texto);
}

export function analisarFontes(fontes: VigiaSource[], tentativasHoje: Record<string, number>, dia: string): Achado[] {
  const out: Achado[] = [];
  for (const f of fontes) {
    if (f.collector_status !== "pronto") continue;
    if (f.faltaChave || f.state === "aguardando_credenciais") {
      out.push({
        ref: `chave:${f.slug}`, area: "credencial", peso: "pesado",
        titulo: `${f.name}: falta a chave de acesso`,
        explicacao: "A coleta desta fonte não roda sem a chave oficial. A IA não pode criar chaves por você.",
        sugestao: "Cadastre a chave oficial nos segredos do projeto ou peça para a Lovable conferir.",
        acao: null, alvo: f.slug,
      });
      continue;
    }
    if (f.state !== "erro" && f.state !== "expirada") continue;
    const usadas = tentativasHoje[f.slug] ?? 0;
    const erro = (f.last_error ?? "erro sem detalhe").slice(0, 300);
    if (f.state === "erro" && usadas < MAX_AUTO_POR_DIA) {
      out.push({
        ref: `retry:${f.slug}:${dia}:${usadas + 1}`, area: "globo", peso: "leve",
        titulo: `${f.name}: coleta falhou — tentando de novo`,
        explicacao: `Último erro: ${erro}`,
        sugestao: "Agendar uma nova tentativa na próxima rodada de coleta.",
        acao: "tentar_coleta_de_novo", alvo: f.slug,
      });
    } else {
      out.push({
        ref: `fonte:${f.slug}:${dia}`, area: "globo", peso: "pesado",
        titulo: f.state === "expirada" ? `${f.name}: acesso expirado` : `${f.name}: falhou ${usadas}x hoje`,
        explicacao: `As tentativas automáticas não resolveram. Último erro: ${erro}`,
        sugestao: "Pode ser chave vencida, mudança na API oficial ou erro no código da coleta.",
        acao: "abrir_tarefa_github", alvo: f.slug,
      });
    }
  }
  return out;
}

/** Achados do banco que precisam de mudança estrutural: sempre pesados (o banco nunca é corrigido sozinho). */
export function analisarBanco(findings: DbFinding[]): Achado[] {
  return findings.filter((f) => f.severidade !== "info").map((f) => ({
    ref: `banco:${f.kind}:${f.alvo}`, area: "banco" as const, peso: "pesado" as const,
    titulo: `Banco: ${f.alvo}`, explicacao: f.motivo, sugestao: f.oQueFazer,
    acao: "abrir_tarefa_github" as const, alvo: f.alvo,
  }));
}

/** Aplica a trava de dinheiro/apagar e o teto de ações automáticas por rodada. */
export function finalizar(achados: Achado[]): Achado[] {
  let auto = 0;
  return achados.map((a) => {
    if (ehBloqueado(`${a.titulo} ${a.sugestao}`, a.area)) return { ...a, peso: "bloqueado" as const, acao: null };
    if (a.peso === "leve") {
      if (auto >= MAX_AUTO_POR_RODADA) return { ...a, peso: "pesado" as const };
      auto++;
    }
    return a;
  });
}

/** O que cada botão do Caixa pode fazer com o item. */
export function podeAssumirRisco(a: { peso: Peso; acao: string | null; status: string }): boolean {
  return a.peso !== "bloqueado" && a.status === "aguardando" && a.acao !== null;
}

/** Texto pronto para colar no chat da Lovable. Sem segredos (o texto vem redigido). */
export function textoParaLovable(a: { titulo: string; explicacao: string; sugestao: string; area: string; alvo: string | null; criado_em?: string }): string {
  return [
    "Caixa Ninja — problema enviado pela vigia (OBSERVADO)",
    `Área: ${a.area}${a.alvo ? ` · alvo: ${a.alvo}` : ""}`,
    a.criado_em ? `Detectado em: ${a.criado_em} (UTC)` : "",
    `Problema: ${a.titulo}`,
    `Detalhe: ${a.explicacao}`,
    `Sugestão da IA: ${a.sugestao}`,
    "Por favor, investigue e corrija sem remover funcionalidades.",
  ].filter(Boolean).join("\n");
}
