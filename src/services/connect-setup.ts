/**
 * Decides, per integration card, whether its "Conectar" button can really work right now — and,
 * when it cannot, exactly what is missing. A button is only offered when the server has the app keys,
 * a login flow exists for the provider and (for Google) the return address is accepted.
 * Pure: the server gathers the facts, this function only decides.
 */

export type ConnectSetup =
  /** The login flow can start: the button is shown. */
  | { kind: "pronto" }
  /** Already reached through the platform's own connection (no per-project login needed). */
  | { kind: "plataforma"; verified: "verificado" | "nao_verificado" | "falhou"; usedIn: { label: string; to: string }[] }
  /** The provider's app keys are not on the server yet. */
  | { kind: "faltam_chaves"; keys: string[] }
  /** Google refuses the login because this return address is not registered in the Google app. */
  | { kind: "endereco_retorno"; redirectUri: string }
  /** No login flow is built for this provider yet. */
  | { kind: "sem_fluxo" }
  /** Not a login-based integration (server keys, webhooks) or listed as "em breve". */
  | { kind: "nao_se_aplica" };

export type ConnectFacts = {
  auth: "oauth" | "server_secret" | "webhook" | "api_key" | "none";
  soon: boolean;
  /** Provider has a server-side login flow. */
  flowExists: boolean;
  /** Env names the login flow needs, and which of them are missing. */
  missingKeys: string[];
  /** Platform-level connection (Lovable connector) for this provider, if any. */
  platform?: { present: boolean; verified: "verificado" | "nao_verificado" | "falhou"; usedIn: { label: string; to: string }[] } | undefined;
  /** Result of asking Google whether it accepts the return address ("desconhecido" when not checked). */
  redirectCheck: "aceito" | "recusado" | "desconhecido";
  redirectUri: string;
};

export function decideConnectSetup(f: ConnectFacts): ConnectSetup {
  if (f.platform?.present) return { kind: "plataforma", verified: f.platform.verified, usedIn: f.platform.usedIn };
  if (f.soon || f.auth !== "oauth") return { kind: "nao_se_aplica" };
  if (!f.flowExists) return { kind: "sem_fluxo" };
  if (f.missingKeys.length) return { kind: "faltam_chaves", keys: [...f.missingKeys] };
  if (f.redirectCheck === "recusado") return { kind: "endereco_retorno", redirectUri: f.redirectUri };
  return { kind: "pronto" };
}

/** Whether the card may show a working "Conectar"/"Reautorizar" button. */
export function canStartLogin(setup: ConnectSetup): boolean {
  return setup.kind === "pronto";
}

/** Reads Google's answer to an authorization request: an error page naming the return address means refused. */
export function googleRedirectVerdict(finalUrl: string, body: string): "aceito" | "recusado" | "desconhecido" {
  if (/redirect_uri_mismatch/i.test(body) || /redirect_uri_mismatch/i.test(finalUrl)) return "recusado";
  // Google's error page carries the reason base64-encoded in the authError parameter.
  if (/redirect_uri_mismatch/i.test(decodeAuthError(finalUrl))) return "recusado";
  if (/\/signin\/oauth\/error/i.test(finalUrl)) return "desconhecido";
  if (/accounts\.google\.com/i.test(finalUrl)) return "aceito";
  return "desconhecido";
}

function decodeAuthError(finalUrl: string): string {
  try {
    const raw = new URL(finalUrl).searchParams.get("authError");
    if (!raw) return "";
    const b64 = raw.replace(/-/g, "+").replace(/_/g, "/");
    return atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  } catch {
    return "";
  }
}
