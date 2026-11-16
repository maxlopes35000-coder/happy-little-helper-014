/** D4 · zonas onde o PROMAX não pode ficar. Geometria pura (testada) + coletor do DOM. */
export type Ret = { x: number; y: number; w: number; h: number };
export type Ponto = { x: number; y: number };
export const FOLGA = 16;
export const SELETOR_PROIBIDO = 'input:not([type=hidden]),textarea,select,[contenteditable="true"],[data-no-mascot],nav,header,[role=dialog],[role=alertdialog]';

export const cruza = (a: Ret, b: Ret) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
export const comFolga = (r: Ret, f = FOLGA): Ret => ({ x: r.x - f, y: r.y - f, w: r.w + 2 * f, h: r.h + 2 * f });

/** Quatro trilhas (baixo, direita, esquerda, topo) dentro da tela. */
export function trilhasLivres(tela: { w: number; h: number }, corpo: { w: number; h: number }, m = 10, topo = 72, baixo = 0): Ret[] {
  const { w, h } = tela;
  return [
    { x: m, y: h - corpo.h - m - baixo, w: w - 2 * m, h: corpo.h },
    { x: w - corpo.w - m, y: topo, w: corpo.w, h: h - topo - m - baixo },
    { x: m, y: topo, w: corpo.w, h: h - topo - m - baixo },
    { x: m, y: topo, w: w - 2 * m, h: corpo.h },
  ];
}

/** Candidatos em grade ao longo das trilhas (passo de 24 px). */
export function candidatos(trilhas: Ret[], corpo: { w: number; h: number }, passo = 24): Ponto[] {
  const out: Ponto[] = [];
  for (const t of trilhas) for (let x = t.x; x <= t.x + t.w - corpo.w; x += passo) for (let y = t.y; y <= t.y + t.h - corpo.h; y += passo) out.push({ x, y });
  return out;
}

/** Ponto livre mais próximo do alvo; sem nenhum, o canto inferior direito em modo discreto. */
export function posicaoSegura(alvo: Ponto, proibidas: Ret[], tela: { w: number; h: number }, corpo: { w: number; h: number }, opts: { topo?: number; baixo?: number } = {}): Ponto & { discreto: boolean } {
  const zs = proibidas.map((z) => comFolga(z));
  const livre = (p: Ponto) => !zs.some((z) => cruza({ ...p, ...corpo }, z));
  if (livre(alvo) && alvo.x >= 0 && alvo.y >= 0 && alvo.x + corpo.w <= tela.w && alvo.y + corpo.h <= tela.h) return { ...alvo, discreto: false };
  let melhor: Ponto | null = null, d = Infinity;
  for (const p of candidatos(trilhasLivres(tela, corpo, 10, opts.topo ?? 72, opts.baixo ?? 0), corpo)) {
    if (!livre(p)) continue;
    const dd = (p.x - alvo.x) ** 2 + (p.y - alvo.y) ** 2;
    if (dd < d) { d = dd; melhor = p; }
  }
  return melhor ? { ...melhor, discreto: false } : { x: tela.w - corpo.w * 0.7 - 10, y: tela.h - corpo.h * 0.7 - 10, discreto: true };
}

/** Lê do DOM as zonas proibidas visíveis, mais o elemento em foco e o formulário dele. Só navegador. */
export function zonasProibidas(ignorar?: Element | null): Ret[] {
  if (typeof document === 'undefined') return [];
  const els = new Set<Element>(document.querySelectorAll(SELETOR_PROIBIDO));
  const ativo = document.activeElement;
  if (ativo && ativo !== document.body) { els.add(ativo); const f = ativo.closest('form'); if (f) els.add(f); }
  const out: Ret[] = [];
  for (const el of els) {
    if (ignorar && (ignorar === el || ignorar.contains(el))) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1 || r.bottom < 0 || r.top > innerHeight) continue;
    out.push({ x: r.left, y: r.top, w: r.width, h: r.height });
  }
  return out;
}
