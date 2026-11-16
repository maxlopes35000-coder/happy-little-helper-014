/** D4 · viagem pelas trilhas (puro). Nunca cruza o centro: vai pela borda. */
import type { Ponto } from './zonas';

export type Meio = 'teleporte' | 'corrida' | 'rolamento' | 'parede' | 'pendulo';

/** Duração proporcional à distância, entre 0,6 s e 2,5 s. */
export const duracaoViagem = (a: Ponto, b: Ponto) => Math.round(Math.min(2500, Math.max(600, Math.hypot(b.x - a.x, b.y - a.y) * 2)));

/** Chance de viajar sobe com o tempo parado: 30 % até 60 % (aos 60 s). */
export const chanceViagem = (paradoMs: number) => 0.3 + 0.3 * Math.min(1, Math.max(0, paradoMs) / 60000);

/** Caminho em L pela borda: primeiro na vertical até a faixa de baixo, depois na horizontal. */
export function caminho(a: Ponto, b: Ponto, tela: { w: number; h: number }, corpo: { w: number; h: number }, m = 10): Ponto[] {
  if (a.x === b.x || a.y === b.y) return [a, b];
  const fundo = tela.h - corpo.h - m;
  return [a, { x: a.x, y: fundo }, { x: b.x, y: fundo }, b];
}

/** Quais meios são permitidos neste nível gráfico. Estático / movimento reduzido / fixado: nenhum. */
export function meiosPermitidos(q: 'alta' | 'media' | 'baixa' | 'estatica', fixado: boolean): Meio[] {
  if (fixado || q === 'estatica') return [];
  if (q === 'baixa') return ['teleporte'];
  return ['teleporte', 'corrida', 'rolamento', 'parede', 'pendulo'];
}
