/**
 * Turns any failure into the four facts every error box must show (in plain Portuguese):
 * what happened, the most likely cause, the exact next step and a technical code.
 * Also builds the "Copiar detalhes do erro" text with secrets removed, so the person can paste it in the chat.
 * Pure: no browser or network access.
 */

export type ErrorDetails = {
  what: string;
  cause: string;
  next: string;
  code: string;
};

export type ErrorInput = {
  /** What the person was trying to do, e.g. "carregar as integrações". */
  action: string;
  error?: unknown;
  /** HTTP status, when the failure came from a request. */
  status?: number;
  /** Error code returned by the server (e.g. "invalid_session"). */
  serverCode?: string;
};

function rawMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  if (error && typeof error === "object" && "message" in error && typeof (error as { message: unknown }).message === "string") {
    return (error as { message: string }).message;
  }
  return "";
}

/** Removes anything that looks like a credential before the text leaves the screen. */
export function stripSecrets(text: string): string {
  return text
    .replace(/bearer\s+[A-Za-z0-9._~+/=-]+/gi, "Bearer [removido]")
    .replace(/eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g, "[token removido]")
    .replace(/\b(sb_secret|sb_publishable|sk_live|sk_test|rk_live|rk_test|whsec|npk)_[A-Za-z0-9_-]+/g, "[chave removida]")
    .replace(/\b(access_token|refresh_token|api_key|apikey|client_secret|secret|password|senha|token)(["']?\s*[=:]\s*["']?)[^\s"',;&]+/gi, "$1$2[removido]");
}

export function describeError(input: ErrorInput): ErrorDetails {
  const message = stripSecrets(rawMessage(input.error)).trim();
  const lower = message.toLowerCase();
  const code = input.serverCode ?? (input.status ? `HTTP_${input.status}` : codeFromMessage(lower));
  const what = `Não foi possível ${input.action}.`;

  if (input.status === 401 || /invalid_session|authentication_required|jwt|sessão expirada|not authenticated|entre na sua conta|sessão autenticada/.test(lower) || code === "invalid_session" || code === "authentication_required") {
    return { what, cause: "Sua sessão expirou ou você não está conectado.", next: "Saia e entre de novo na sua conta. Depois repita a ação.", code };
  }
  if (input.status === 403 || /forbidden|permission|permissão|row-level security|rls|not allowed/.test(lower)) {
    return { what, cause: "Sua conta não tem permissão para isso neste projeto.", next: "Peça ao Dono do projeto para dar o papel de Admin ou Gerente à sua conta.", code };
  }
  if (input.status === 404 || /not found|não existe|does not exist|could not find/.test(lower)) {
    return { what, cause: "O recurso pedido não foi encontrado no servidor.", next: "Copie os detalhes e cole no chat para eu corrigir.", code };
  }
  if (input.status === 429 || /rate|too many|limit|quota|cota/.test(lower)) {
    return { what, cause: "Limite de uso do serviço atingido.", next: "Espere alguns minutos e repita. Se continuar, copie os detalhes e cole no chat.", code };
  }
  if (/failed to fetch|networkerror|network request failed|load failed|timeout|timed out/.test(lower)) {
    return { what, cause: "A internet caiu ou o servidor não respondeu a tempo.", next: "Confira sua conexão com a internet e repita a ação.", code: code === "ERRO" ? "REDE" : code };
  }
  if (/not configured|não está configurad|missing|faltam|credencia/.test(lower)) {
    return { what, cause: "Falta configurar uma chave ou credencial no servidor.", next: "Abra Integrações → \"O que falta eu fazer\" e siga o passo indicado.", code };
  }
  if (input.status && input.status >= 500) {
    return { what, cause: "O servidor teve um erro interno.", next: "Copie os detalhes e cole no chat para eu corrigir.", code };
  }
  return {
    what,
    cause: message ? message.slice(0, 240) : "O motivo não foi informado pelo servidor.",
    next: "Copie os detalhes e cole no chat para eu verificar.",
    code,
  };
}

function codeFromMessage(lower: string): string {
  const match = lower.match(/\b([a-z]+(?:_[a-z]+)+)\b/);
  return match ? match[1]! : "ERRO";
}

/** Text placed on the clipboard by "Copiar detalhes do erro". Never contains secrets. */
export function formatErrorReport(details: ErrorDetails, context: { screen: string; at: string; raw?: string | undefined }): string {
  const lines = [
    "NINJA PROMAX — detalhes do erro",
    `Tela: ${context.screen}`,
    `Quando: ${context.at}`,
    `O que aconteceu: ${details.what}`,
    `Causa provável: ${details.cause}`,
    `Próximo passo: ${details.next}`,
    `Código: ${details.code}`,
  ];
  if (context.raw) lines.push(`Mensagem técnica: ${stripSecrets(context.raw).slice(0, 500)}`);
  return lines.join("\n");
}
