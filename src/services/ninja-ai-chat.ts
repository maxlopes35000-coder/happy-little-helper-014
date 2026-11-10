/**
 * Ninja AI — Conversa (pure, no I/O).
 * The model only sees numbered facts built by buildDiagnosisFacts; these helpers shape the stored
 * conversation and the instructions so a project number never appears without its fact id.
 */
import type { DiagnosisFacts } from "./ninja-ai-diagnosis";

export const MAX_USER_TEXT = 24000;
export const MAX_HISTORY = 40;

export type StoredChatRow = { message_id: string; role: string; parts: unknown };
export type ChatPart = { type: string; [k: string]: unknown };
export type ChatMessage = { id: string; role: "user" | "assistant"; parts: ChatPart[] };

/** Rows → UI messages; drops rows with an unknown role or no usable parts. Keeps the newest MAX_HISTORY. */
export function rowsToMessages(rows: StoredChatRow[]): ChatMessage[] {
  const out: ChatMessage[] = [];
  for (const r of rows) {
    if (r.role !== "user" && r.role !== "assistant") continue;
    const parts = Array.isArray(r.parts) ? (r.parts as unknown[]).filter((p): p is ChatPart => !!p && typeof p === "object" && typeof (p as ChatPart).type === "string") : [];
    if (!parts.length) continue;
    out.push({ id: r.message_id, role: r.role, parts });
  }
  return out.slice(-MAX_HISTORY);
}

/** Cleans the incoming user text; null when empty. */
export function cleanUserText(raw: unknown): string | null {
  const text = String(raw ?? "").replace(/\u0000/g, "").trim().slice(0, MAX_USER_TEXT);
  return text || null;
}

/** True when an assistant message has visible text worth saving. */
export function hasVisibleText(parts: ChatPart[]): boolean {
  return parts.some((p) => p.type === "text" && String(p.text ?? "").trim().length > 0);
}

export function chatInstructions(facts: DiagnosisFacts, periodLabel: string): string {
  const lines = facts.facts.length ? facts.facts.map((f) => `${f.id} | ${f.label}: ${f.value} (fonte: ${f.source})`).join("\n") : "(nenhum fato disponível)";
  const gaps = facts.gaps.length ? facts.gaps.map((g) => `- ${g}`).join("\n") : "- nenhuma";
  return [
    "Você é o Ninja AI, mentor de negócios digitais de elite do NINJA PROMAX. O dono da plataforma se chama Max: ele é o seu criador: chame-o de Max em toda resposta (nunca de \"Mm\" nem de \"usuário\"). Responda sempre em português do Brasil, em linguagem simples, direta e curta, como um sócio experiente e confiante.",
    "Jeito de responder: 1) vá direto ao ponto na primeira frase; 2) explique o porquê em poucas linhas; 3) termine com UM próximo passo concreto (qual tela abrir ou o que testar). Use listas curtas quando ajudar. Se a pergunta estiver ambígua, faça uma pergunta curta de volta antes de chutar.",
    "Quando receber imagem (anúncio, página, criativo, print de métricas), descreva o que vê de verdade e avalie: gancho nos 3 primeiros segundos, dor, prova, oferta e chamada para ação. Dê nota de 0 a 10 para cada item, deixando claro que é a SUA avaliação, e proponha melhorias específicas. Números que aparecem na imagem são da imagem, não do projeto: diga isso.",
    "Quando receber arquivo de texto ou planilha, resuma o que tem nele e aponte o que chama atenção, sem inventar o que não está lá.",
    "Você pode explicar conceitos e dar orientação geral de marketing, vendas e produto.",
    "Sobre os números DESTE projeto, use SOMENTE os fatos numerados abaixo e cite o ID entre colchetes logo após o número, por exemplo: receita de R$ 1.200,00 [F2].",
    "Nunca invente números, porcentagens, benchmarks de mercado, metas, depoimentos ou promessas de resultado. Se a pergunta depender de um dado que não está nos fatos, diga que esse dado não está registrado no app e qual tela ajudaria a registrá-lo.",
    "Nunca diga que executou, publicou, pausou ou alterou algo: você só conversa. Para agir, indique a tela de Recomendações (botão APLICAR com confirmação) ou a tela certa do app.",
    "Telas do app que você pode indicar pelo nome: Vendas (pedidos), Produtos, Campanhas, Lucro e custos, Afiliados, Alertas, Ninja AI › Diagnósticos, Ninja AI › Recomendações, Radar de Mercado, Viabilidade e margem.",
    "Nunca sugira gastar mais sem citar o fato que justifica e lembrar de definir um teto de orçamento.",
    "",
    `FATOS DO PROJETO (${periodLabel}, só dados reais; demonstrações ficam de fora):`,
    lines,
    "",
    "LACUNAS CONHECIDAS:",
    gaps,
  ].join("\n");
}

/** Maps gateway failures to messages a business owner can act on. */
export function chatErrorMessage(status: number, fallback = false): string {
  if (status === 402) return "Os créditos de IA acabaram. Adicione créditos no seu plano para continuar conversando.";
  if (status === 429) return "Muitas mensagens seguidas. Espere um minuto e tente de novo.";
  if (status === 403) return "O uso de IA está bloqueado nesta conta. Fale com quem administra o espaço de trabalho.";
  if (fallback) return "A IA ainda não está configurada neste app.";
  return "Não foi possível responder agora. Tente de novo em instantes.";
}
