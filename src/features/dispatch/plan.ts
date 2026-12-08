/**
 * Regras puras do disparo: quanto o limite da campanha permite enviar neste
 * disparo e qual o tamanho do próximo lote. Sem efeitos colaterais — testável
 * e reaproveitável pela tela.
 */

/** Quantas mensagens da fila podem ser processadas, respeitando o limite. */
export function dispatchBudget(queued: number, cap: number): number {
  const q = Number.isFinite(queued) ? Math.max(0, Math.floor(queued)) : 0;
  const c = Number.isFinite(cap) ? Math.max(0, Math.floor(cap)) : 0;
  return Math.min(q, c);
}

/** Tamanho do próximo lote: nunca passa do que falta nem do tamanho padrão. */
export function nextBatchSize(processed: number, budget: number, batch = 25): number {
  const done = Number.isFinite(processed) ? Math.max(0, Math.floor(processed)) : 0;
  const total = Number.isFinite(budget) ? Math.max(0, Math.floor(budget)) : 0;
  const size = Number.isFinite(batch) ? Math.max(1, Math.floor(batch)) : 25;
  return Math.max(0, Math.min(size, total - done));
}

/** Continua o loop só enquanto há orçamento e o último lote processou algo. */
export function shouldContinue(
  processed: number,
  budget: number,
  lastProcessed: number,
): boolean {
  return processed < budget && lastProcessed > 0;
}
