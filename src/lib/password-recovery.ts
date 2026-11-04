// Regras puras do fluxo de recuperação de senha (testáveis sem rede).
export const MIN_PASSWORD_LENGTH = 8;
export const RESET_PATH = "/reset-password";

export const GENERIC_RESET_NOTICE =
  "Se houver uma conta com este e-mail, enviaremos as instruções de recuperação. Confira também Spam/Promoções.";

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function buildResetRedirect(origin: string): string {
  return new URL(RESET_PATH, origin).toString();
}

export function validateNewPassword(password: string, confirmation: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `A nova senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  if (password !== confirmation) return "As senhas não coincidem.";
  return null;
}

/** Lê erro devolvido pelo provedor no hash/query do link (ex.: otp_expired). */
export function readRecoveryLinkError(hash: string, search: string): string | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const query = new URLSearchParams(search);
  const code = params.get("error_code") || query.get("error_code") || params.get("error") || query.get("error");
  if (!code) return null;
  return "O link de recuperação expirou ou não é mais válido. Solicite um novo link.";
}

export const INVALID_RECOVERY_LINK = "O link de recuperação expirou ou não é mais válido. Solicite um novo link.";

/** Verdadeiro só quando a URL traz sinais de um link de recovery (implicit hash ou code PKCE). */
export function isRecoveryLink(hash: string, search: string): boolean {
  const h = new URLSearchParams(hash.replace(/^#/, ""));
  const q = new URLSearchParams(search);
  if (h.get("type") === "recovery" && h.get("access_token")) return true;
  if (q.get("type") === "recovery" && q.get("token_hash")) return true;
  return Boolean(q.get("code"));
}

/** Traduz erros do provedor para mensagens seguras, sem detalhes internos. */
export function mapUpdatePasswordError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("different from the old")) return "A nova senha precisa ser diferente da senha atual.";
  if (m.includes("weak") || m.includes("pwned") || m.includes("at least")) return "Senha fraca ou já exposta em vazamentos. Escolha outra senha.";
  if (m.includes("session") || m.includes("jwt") || m.includes("expired")) return INVALID_RECOVERY_LINK;
  return "Não foi possível atualizar sua senha: o servidor de login recusou sem dizer o motivo. Saia, entre de novo e repita; se continuar, use \"Esqueci a senha\".";
}

/** Troca de senha com a sessão aberta: exige a senha atual e uma nova diferente dela. */
export function validatePasswordChange(current: string, password: string, confirmation: string): string | null {
  if (!current) return "Informe a senha atual.";
  const base = validateNewPassword(password, confirmation);
  if (base) return base;
  if (password === current) return "A nova senha precisa ser diferente da senha atual.";
  return null;
}
