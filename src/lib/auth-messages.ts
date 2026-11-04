// Regras puras da tela de entrar e da renovação da sessão (testáveis sem rede).

export type SignInProblem = "credenciais" | "email_nao_confirmado" | "limite" | "rede" | "senha_fraca" | "ja_cadastrado" | "outro";

/** Classifica a recusa do servidor de login para mostrar uma mensagem clara em português. */
export function classifySignInError(message: string, status?: number): SignInProblem {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials") || m.includes("invalid_credentials") || m.includes("invalid grant")) return "credenciais";
  if (m.includes("email not confirmed") || m.includes("email_not_confirmed")) return "email_nao_confirmado";
  if (status === 429 || m.includes("rate limit") || m.includes("too many") || m.includes("security purposes")) return "limite";
  if (m.includes("failed to fetch") || m.includes("network") || m.includes("load failed") || m.includes("timeout")) return "rede";
  if (m.includes("weak") || m.includes("pwned") || m.includes("at least") || m.includes("password should")) return "senha_fraca";
  if (m.includes("already registered") || m.includes("already exists") || m.includes("user_already_exists")) return "ja_cadastrado";
  return "outro";
}

export const SIGN_IN_MESSAGES: Record<SignInProblem, string> = {
  credenciais: "E-mail ou senha incorretos. Confira se o Caps Lock está ligado ou use \"Esqueci minha senha\".",
  email_nao_confirmado: "Seu e-mail ainda não foi confirmado. Clique em \"Reenviar confirmação por e-mail\" logo abaixo.",
  limite: "Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.",
  rede: "Sem conexão com o servidor. Confira sua internet e tente de novo.",
  senha_fraca: "Senha fraca ou já exposta em vazamentos. Use pelo menos 8 caracteres e evite senhas comuns.",
  ja_cadastrado: "Este e-mail já tem conta. Use \"Já tem conta? Entrar\".",
  outro: "Não foi possível entrar agora. Tente de novo em instantes.",
};

export function signInErrorMessage(error: unknown): string {
  const e = error as { message?: string; status?: number } | null;
  return SIGN_IN_MESSAGES[classifySignInError(String(e?.message ?? ""), e?.status)];
}

/** Margem para renovar a sessão antes de ela vencer (o acesso dura cerca de 1 hora). */
export const REFRESH_MARGIN_SECONDS = 5 * 60;

/** Verdadeiro quando a sessão vence dentro da margem (ou já venceu) e deve ser renovada agora. */
export function needsRefresh(expiresAtSeconds: number | null | undefined, nowSeconds: number, marginSeconds = REFRESH_MARGIN_SECONDS): boolean {
  if (!expiresAtSeconds) return false;
  return expiresAtSeconds - nowSeconds <= marginSeconds;
}

/** Último e-mail usado para entrar, guardado só no próprio aparelho (nunca a senha). */
export const LAST_EMAIL_KEY = "ninja:last-sign-in-email";
