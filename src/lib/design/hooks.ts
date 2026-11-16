import { useSyncExternalStore } from "react";
import { useRouterState } from "@tanstack/react-router";
import { secaoDe, type Secao } from "./secoes";

/** Seção visual da rota atual. Passe o id do módulo quando já for conhecido. */
export function useSecao(moduleId?: string): Secao {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return secaoDe(pathname, moduleId);
}

function assinar(cb: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/** true quando o aparelho pede menos movimento. Servidor: false. */
export function useMovimentoReduzido(): boolean {
  return useSyncExternalStore(assinar, () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false, () => false);
}

import { useShellPreferences } from "@/lib/shell-preferences";
import { escolherQualidade, type Qualidade } from "./qualidade";

/** Nível gráfico atual (aparelho + preferência de efeitos). Servidor: "estatica" até hidratar. */
export function useQualidade(): Qualidade {
  const reduzido = useMovimentoReduzido();
  const { effects } = useShellPreferences();
  const nav = typeof navigator === "undefined" ? undefined : (navigator as Navigator & { deviceMemory?: number });
  return escolherQualidade({ movimentoReduzido: reduzido, efeitos: effects === "reduced" ? "low" : effects, nucleos: nav?.hardwareConcurrency, memoriaGb: nav?.deviceMemory });
}
