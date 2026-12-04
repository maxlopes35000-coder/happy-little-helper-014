/**
 * Central GitHub (prompt-310, Fase E) — regras puras sobre o que o GitHub devolveu.
 * Só leitura: nada aqui cria branch, mescla ou publica. Estado desconhecido vira "desconhecido", nunca "ok".
 */
import type { EcoStatus } from "./developer-ecosystem";

export type RunInfo = { status: string | null; conclusion: string | null };

/** Resultado de um workflow do GitHub Actions em VERDE/AMARELO/VERMELHO/CINZA. */
export function runStatus(run: RunInfo): { status: EcoStatus; label: string } {
  if (run.status !== "completed") {
    if (run.status === null) return { status: "cinza", label: "Estado não informado" };
    return { status: "amarelo", label: run.status === "queued" ? "Na fila" : "Rodando" };
  }
  switch (run.conclusion) {
    case "success": return { status: "verde", label: "Passou" };
    case "failure": return { status: "vermelho", label: "Falhou" };
    case "timed_out": return { status: "vermelho", label: "Tempo esgotado" };
    case "startup_failure": return { status: "vermelho", label: "Não iniciou" };
    case "cancelled": return { status: "cinza", label: "Cancelado" };
    case "skipped": return { status: "cinza", label: "Pulado" };
    case "neutral": return { status: "cinza", label: "Neutro" };
    case "action_required": return { status: "amarelo", label: "Precisa de aprovação" };
    default: return { status: "cinza", label: "Sem resultado" };
  }
}

export type PrMergeState = "conflito" | "pronto" | "checks_falhando" | "bloqueado" | "desatualizado" | "rascunho" | "desconhecido";

/** Situação de mesclagem de um PR. `mergeable: null` = o GitHub ainda está calculando. */
export function prMergeState(pr: { draft: boolean; mergeable: boolean | null; mergeableState: string | null }): { state: PrMergeState; status: EcoStatus; label: string } {
  if (pr.mergeable === false || pr.mergeableState === "dirty") return { state: "conflito", status: "vermelho", label: "Conflito com a branch de destino" };
  if (pr.draft || pr.mergeableState === "draft") return { state: "rascunho", status: "cinza", label: "Rascunho" };
  switch (pr.mergeableState) {
    case "clean":
    case "has_hooks": return { state: "pronto", status: "verde", label: "Sem conflito; GitHub informa estado limpo" };
    case "unstable": return { state: "checks_falhando", status: "amarelo", label: "Sem conflito, mas checks falhando" };
    case "blocked": return { state: "bloqueado", status: "amarelo", label: "Bloqueado por revisão ou regra da branch" };
    case "behind": return { state: "desatualizado", status: "amarelo", label: "Atrás da branch de destino" };
    default: return { state: "desconhecido", status: "cinza", label: "GitHub ainda calculando" };
  }
}

/** Quão longe uma branch está da principal. `null` = comparação não disponível. */
export function branchDrift(c: { aheadBy: number; behindBy: number } | null): { status: EcoStatus; label: string } {
  if (!c) return { status: "cinza", label: "Comparação indisponível" };
  if (c.aheadBy === 0 && c.behindBy === 0) return { status: "verde", label: "Igual à principal" };
  if (c.aheadBy === 0) return { status: "cinza", label: `Já incorporada (${c.behindBy} atrás)` };
  if (c.behindBy > 50) return { status: "vermelho", label: `${c.aheadBy} à frente · ${c.behindBy} atrás — muito desatualizada` };
  if (c.behindBy > 0) return { status: "amarelo", label: `${c.aheadBy} à frente · ${c.behindBy} atrás` };
  return { status: "verde", label: `${c.aheadBy} à frente · em dia com a principal` };
}

/** Explica por que uma seção não pôde ser lida (sem detalhes técnicos do provedor). */
export function sectionFailure(httpStatus: number): string {
  if (httpStatus === 401) return "A chave do GitHub foi recusada — salve uma nova no Cérebro do Projeto.";
  if (httpStatus === 403) return "A chave não tem permissão para esta parte (ou o limite de uso do GitHub foi atingido).";
  if (httpStatus === 404) return "Não encontrado ou sem permissão de leitura para esta parte.";
  if (httpStatus === 0) return "O GitHub não respondeu a tempo.";
  return `O GitHub respondeu com erro ${httpStatus}.`;
}

export type CentralSummary = { prsConflict: number; prsReady: number; runsFailed: number; runsOk: number; branchesStale: number };
export function summarizeCentral(input: {
  prs: readonly { state: PrMergeState }[];
  runs: readonly { status: EcoStatus }[];
  branches: readonly { status: EcoStatus }[];
}): CentralSummary {
  return {
    prsConflict: input.prs.filter((p) => p.state === "conflito").length,
    prsReady: input.prs.filter((p) => p.state === "pronto").length,
    runsFailed: input.runs.filter((r) => r.status === "vermelho").length,
    runsOk: input.runs.filter((r) => r.status === "verde").length,
    branchesStale: input.branches.filter((b) => b.status === "vermelho").length,
  };
}
