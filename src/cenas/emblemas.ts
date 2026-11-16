/** D5 · emblemas 3D (CSS) de cabeçalho: um por seção, exceto "visao", que tem a História 3D. Puro e testado. */
import type { Secao } from "@/lib/design/secoes";

export type FormaEmblema = "alvo" | "diamante" | "radar" | "elo" | "cubo" | "shuriken" | "escudo" | "engrenagem";
export const EMBLEMAS: Readonly<Record<Exclude<Secao, "visao">, { forma: FormaEmblema; nome: string }>> = {
  campanhas: { forma: "alvo", nome: "Alvo" },
  oferta: { forma: "diamante", nome: "Diamante" },
  radar: { forma: "radar", nome: "Varredura" },
  integracoes: { forma: "elo", nome: "Elos" },
  sites: { forma: "cubo", nome: "Cubo" },
  ninja: { forma: "shuriken", nome: "Shuriken" },
  sistema: { forma: "escudo", nome: "Escudo" },
  config: { forma: "engrenagem", nome: "Engrenagem" },
};
export function emblemaDe(s: Secao): FormaEmblema | null { return s === "visao" ? null : EMBLEMAS[s].forma; }

/** Ponto de ancoragem da linha HUD: lado do painel virado para o núcleo (em px relativos ao palco). */
export function ancoraLinha(painel: { left: number; top: number; width: number; height: number }, palco: { width: number; height: number }) {
  const cx = palco.width / 2, cy = palco.height / 2;
  const x = painel.left + painel.width / 2 < cx ? painel.left + painel.width : painel.left;
  const y = Math.min(Math.max(cy, painel.top + 16), painel.top + painel.height - 16);
  return { x1: cx, y1: cy, x2: x, y2: y };
}
