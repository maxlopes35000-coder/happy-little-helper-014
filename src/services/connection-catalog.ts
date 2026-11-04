/**
 * Decides what each catalog card shows (NP-INT-097 / NP-INT-104).
 * Rule: every card starts "Não configurada"; only a card linked to an integration whose live check
 * succeeded becomes "Conectado e verificado". Cards that need provider approval or are assisted
 * (no public API) can never become "Conectado". Pure.
 */
import type { CatalogAccessKind, CatalogEntry } from "@/config/connection-catalog";

export type CatalogCardState =
  | "conectado_verificado"
  | "configurada"
  | "com_erro"
  | "nao_configurada"
  | "aguardando_aprovacao"
  | "modo_assistido"
  | "em_breve"
  | "regra";

export const CATALOG_STATE_LABEL: Record<CatalogCardState, string> = {
  conectado_verificado: "Conectado e verificado",
  configurada: "Configurada (sem verificação)",
  com_erro: "Com erro",
  nao_configurada: "Não configurada",
  aguardando_aprovacao: "Depende de aprovação",
  modo_assistido: "Modo assistido",
  em_breve: "Em breve",
  regra: "Regra da central",
};

export const ACCESS_LABEL: Record<CatalogAccessKind, string> = {
  oauth: "Login na conta (OAuth)",
  chave: "Colar chave",
  webhook: "URL de webhook",
  sem_credencial: "Sem credencial",
  assistido: "Assistido (abrir busca e registrar)",
  aprovacao: "Precisa de aprovação do provedor",
  em_breve: "Em breve",
  regra: "Regra",
};

export type LiveIntegrationStatus = "connected" | "configured" | "not_connected" | "error" | "soon";

export function catalogCardState(entry: CatalogEntry, live: ReadonlyMap<string, LiveIntegrationStatus>): CatalogCardState {
  if (entry.accessKind === "regra") return "regra";
  if (entry.phase === "EM BREVE" || entry.accessKind === "em_breve") return "em_breve";
  const status = entry.integrationId ? live.get(entry.integrationId) : undefined;
  // Assisted cards (no public API) never show "Conectado" (NP-INT-104). Approval cards only do when a
  // real call through a linked integration succeeded — that call is the proof the approval exists.
  if (entry.accessKind === "assistido") return "modo_assistido";
  if (status === "connected") return "conectado_verificado";
  if (status === "error") return "com_erro";
  if (status === "configured") return "configurada";
  if (entry.accessKind === "aprovacao") return "aguardando_aprovacao";
  return "nao_configurada";
}

export type CatalogFilter = { priority?: string; section?: string; query?: string; state?: CatalogCardState | "todas" };

export function filterCatalog(entries: readonly CatalogEntry[], live: ReadonlyMap<string, LiveIntegrationStatus>, filter: CatalogFilter) {
  const q = (filter.query ?? "").trim().toLowerCase();
  return entries.filter((entry) => {
    if (filter.priority && filter.priority !== "todas" && entry.priority !== filter.priority) return false;
    if (filter.section && filter.section !== "todas" && entry.section !== filter.section) return false;
    if (filter.state && filter.state !== "todas" && catalogCardState(entry, live) !== filter.state) return false;
    if (q && !`${entry.code} ${entry.name} ${entry.text}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

/** Counts per state, for the summary line. */
export function catalogSummary(entries: readonly CatalogEntry[], live: ReadonlyMap<string, LiveIntegrationStatus>) {
  const counts = new Map<CatalogCardState, number>();
  for (const entry of entries) {
    const state = catalogCardState(entry, live);
    counts.set(state, (counts.get(state) ?? 0) + 1);
  }
  return counts;
}
