/**
 * Graphify connection state and analysis provenance — pure rules only.
 * The MCP/OAuth client itself is being built in PR #26 (src/services/graphify-mcp.server.ts,
 * graphify-oauth.server.ts); this module is the contract its UI must follow: a connection is
 * "verificado" only after an authenticated read succeeded, and every analysis separates evidence
 * (files returned by Graphify) from AI hypotheses.
 */
import type { EcoStatus } from "./developer-ecosystem";

export const GRAPHIFY_STATES = [
  "nao_conectado", "aguardando_autorizacao", "autorizacao_concluida", "conectando",
  "verificado", "desatualizado", "erro_autenticacao", "reconexao_necessaria", "indisponivel",
] as const;
export type GraphifyState = (typeof GRAPHIFY_STATES)[number];

export const GRAPHIFY_STATE_INFO: Record<GraphifyState, { label: string; status: EcoStatus; meaning: string }> = {
  nao_conectado: { label: "Não conectado", status: "vermelho", meaning: "Nenhuma autorização do Graphify para este projeto." },
  aguardando_autorizacao: { label: "Aguardando autorização", status: "amarelo", meaning: "A janela de login do Graphify foi aberta e ainda não voltou." },
  autorizacao_concluida: { label: "Autorização concluída", status: "amarelo", meaning: "O Graphify devolveu a autorização; falta testar a comunicação." },
  conectando: { label: "Conectando", status: "cinza", meaning: "Testando a comunicação com o Graphify agora." },
  verificado: { label: "Conectado e verificado", status: "verde", meaning: "Uma consulta autenticada de leitura funcionou e o índice está em dia." },
  desatualizado: { label: "Conectado, mas desatualizado", status: "amarelo", meaning: "A conexão funciona, mas o índice não corresponde ao último commit ou está velho." },
  erro_autenticacao: { label: "Erro de autenticação", status: "vermelho", meaning: "O Graphify recusou a autorização (401/403)." },
  reconexao_necessaria: { label: "Reconexão necessária", status: "amarelo", meaning: "A autorização expirou; é preciso entrar de novo." },
  indisponivel: { label: "Indisponível", status: "cinza", meaning: "O Graphify não respondeu; o estado real não pôde ser conferido." },
};

/** Facts the server can prove. Every field must come from a real check, never from configuration alone. */
export type GraphifyEvidence = {
  /** The app has a server-side Graphify client in this build. */
  clientAvailable: boolean;
  /** An OAuth transaction (state + PKCE) is open and not expired. */
  pendingAuthorization?: boolean;
  /** An encrypted token exists for this project. */
  tokenStored?: boolean;
  tokenExpired?: boolean;
  /** A check is running right now. */
  checking?: boolean;
  /** Result of the last authenticated MCP call (initialize + tools/list + a read tool). */
  lastCall?: { ok: true } | { ok: false; httpStatus?: number; timedOut?: boolean };
  /** Index freshness, when the last call succeeded. */
  freshness?: IndexFreshness;
};

export function deriveGraphifyState(e: GraphifyEvidence): GraphifyState {
  if (!e.clientAvailable) return "nao_conectado";
  if (e.checking) return "conectando";
  if (!e.tokenStored) return e.pendingAuthorization ? "aguardando_autorizacao" : "nao_conectado";
  if (e.tokenExpired) return "reconexao_necessaria";
  const call = e.lastCall;
  if (!call) return "autorizacao_concluida";
  if (!call.ok) {
    if (call.httpStatus === 401 || call.httpStatus === 403) return "erro_autenticacao";
    return "indisponivel";
  }
  if (!e.freshness || e.freshness.status !== "em_dia") return "desatualizado";
  return "verificado";
}

export type IndexFreshness = { status: "em_dia" | "commit_diferente" | "antigo" | "desconhecido"; reason: string };

/** Index is current only when it was built for the repository HEAD and is not older than maxAgeHours. */
export function indexFreshness(input: { indexedSha: string | null; headSha: string | null; indexedAt: string | null; now: Date; maxAgeHours?: number }): IndexFreshness {
  const { indexedSha, headSha, indexedAt, now } = input;
  if (!indexedSha || !headSha || !indexedAt) return { status: "desconhecido", reason: "Commit do índice, último commit ou data do índice não informados." };
  const at = Date.parse(indexedAt);
  if (Number.isNaN(at)) return { status: "desconhecido", reason: "Data do índice inválida." };
  if (indexedSha.toLowerCase() !== headSha.toLowerCase()) return { status: "commit_diferente", reason: `Índice do commit ${indexedSha.slice(0, 7)}; o repositório está em ${headSha.slice(0, 7)}.` };
  const ageH = (now.getTime() - at) / 3_600_000;
  if (ageH > (input.maxAgeHours ?? 24)) return { status: "antigo", reason: `Índice com ${Math.floor(ageH)} h.` };
  return { status: "em_dia", reason: "Índice do último commit." };
}

/* ───────────── Analysis provenance ───────────── */

export type AnalysisClaim = { text: string; files: readonly string[]; source: "graphify" | "ia" };
export type AnalysisReport = {
  repository: string;
  commitSha: string | null;
  indexedAt: string | null;
  files: string[];
  evidence: AnalysisClaim[];
  hypotheses: AnalysisClaim[];
  warnings: string[];
};

/**
 * A claim is evidence only when Graphify returned it AND it cites at least one file Graphify found.
 * Everything else — including AI text that cites files — is a hypothesis. Static analysis never proves runtime.
 */
export function buildAnalysisReport(input: { repository: string; commitSha: string | null; indexedAt: string | null; foundFiles: readonly string[]; claims: readonly AnalysisClaim[] }): AnalysisReport {
  const found = new Set(input.foundFiles);
  const evidence: AnalysisClaim[] = [];
  const hypotheses: AnalysisClaim[] = [];
  for (const c of input.claims) {
    const cited = c.files.filter((f) => found.has(f));
    if (c.source === "graphify" && cited.length > 0) evidence.push({ ...c, files: cited });
    else hypotheses.push(c);
  }
  const warnings = ["Análise estática do código indexado: não comprova o comportamento em produção."];
  if (!input.commitSha) warnings.push("Commit analisado não informado.");
  if (!input.indexedAt) warnings.push("Data do índice não informada.");
  return { repository: input.repository, commitSha: input.commitSha, indexedAt: input.indexedAt, files: [...found].sort(), evidence, hypotheses, warnings };
}

/** Read-only tools may run in phase 1; shared-write tools need an explicit approval policy first. */
export const GRAPHIFY_BLOCKED_TOOLS = ["remember", "set_workspace"] as const;
export function graphifyToolAllowed(name: string, readOnlyAllowlist: readonly string[]): boolean {
  if ((GRAPHIFY_BLOCKED_TOOLS as readonly string[]).includes(name)) return false;
  return readOnlyAllowlist.includes(name);
}

/** What this build of the app can prove today. Kept here so the screen and tests agree. */
export const GRAPHIFY_MAIN_EVIDENCE: GraphifyEvidence = { clientAvailable: false };
export const GRAPHIFY_CLIENT_PR = { number: 26, url: "https://github.com/maxlopes35000-coder/happy-little-helper-014/pull/26", branch: "feat/graphify-mcp-readonly-client" } as const;
