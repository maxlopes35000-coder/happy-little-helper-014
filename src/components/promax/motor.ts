// PROMAX — motor de comportamento (sem React). Escolhe o que o mascote faz, sem repetir.
export type Comp = {
  id: string; cat: string; dur: [number, number]; peso: number; recarga: number;
  noite?: number;            // multiplicador entre 23h e 5h
  rotas?: Record<string, number>; // multiplicador por parte da rota, ex.: { radar: 1.6 }
  depois?: string[];         // sugestões de encadeamento ("combo")
  ciclo?: number;            // se o movimento é em laço, duração de um ciclo (ms)
};
export type Escolha = { id: string; dur: number; vel: number; espelho: boolean };
export type Ctx = { hora: number; rota: string; ociosoMs: number };

export function mulberry32(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function sementeDaAba(): number {
  try { const a = new Uint32Array(2); crypto.getRandomValues(a); return (a[0]! ^ (Date.now() & 0xffffffff) ^ a[1]!) >>> 0; }
  catch { return (Date.now() ^ ((Math.random() * 4294967296) | 0)) >>> 0; }
}

export function criarMotor(comps: Comp[], seed: number, relogio: () => number = () => Date.now()) {
  const rnd = mulberry32(seed);
  const hist: { id: string; cat: string; t: number }[] = [];
  const JANELA = 6;            // nenhum comportamento se repete dentro dos últimos 6
  let fila: string | null = null, desdeCalma = 0, proxCalma = 8 + Math.floor(rnd() * 7);

  const entre = (a: number, b: number) => a + rnd() * (b - a);

  function pesar(c: Comp, x: Ctx): number {
    const agora = relogio();
    if (hist.slice(-JANELA).some(h => h.id === c.id)) return 0;
    const ult = [...hist].reverse().find(h => h.id === c.id);
    if (ult && agora - ult.t < c.recarga) return 0;
    if (hist.length && hist[hist.length - 1]!.cat === c.cat) return 0; // nunca a mesma categoria em seguida
    let p = c.peso;
    const noite = x.hora >= 23 || x.hora < 5;
    if (noite && c.noite) p *= c.noite;
    for (const k in c.rotas || {}) if (x.rota.includes(k)) p *= c.rotas![k]!;
    const folga = ult ? Math.min(3, 0.4 + (agora - ult.t) / (c.recarga * 2)) : 2; // quem não aparece há tempo ganha chance
    p *= folga;
    if (x.ociosoMs > 300000 && c.id === 'dormir') p *= 6;
    return p;
  }

  function escolher(x: Ctx): Escolha {
    let alvo: Comp | undefined;
    if (fila) { const c = comps.find(k => k.id === fila); fila = null; if (c && pesar(c, x) > 0) alvo = c; }
    if (!alvo) {
      const ps = comps.map(c => pesar(c, x)); const tot = ps.reduce((a, b) => a + b, 0);
      if (tot <= 0) { hist.length = Math.max(0, hist.length - 3); alvo = comps[Math.floor(rnd() * comps.length)]; }
      else { let r = rnd() * tot; for (let i = 0; i < comps.length; i++) { r -= ps[i]!; if (r <= 0) { alvo = comps[i]; break; } } alvo = alvo || comps[comps.length - 1]!; }
    }
    if (!alvo) alvo = comps[0]!;
    hist.push({ id: alvo.id, cat: alvo.cat, t: relogio() }); if (hist.length > 60) hist.shift();
    if (alvo.depois && rnd() < 0.22) fila = alvo.depois[Math.floor(rnd() * alvo.depois.length)] ?? null;
    const vel = +entre(0.85, 1.25).toFixed(2); let dur = Math.round(entre(alvo.dur[0], alvo.dur[1]));
    if (alvo.ciclo) { const n = Math.max(1, Math.round(dur * vel / alvo.ciclo)); dur = Math.round(n * alvo.ciclo / vel); } // termina no fim de um ciclo
    return { id: alvo.id, dur, vel, espelho: rnd() < 0.5 };
  }

  // espera antes do próximo: curta, às vezes longa (como quem respira de verdade)
  function pausa(): number {
    desdeCalma++;
    if (desdeCalma >= proxCalma) { desdeCalma = 0; proxCalma = 8 + Math.floor(rnd() * 7); return Math.round(entre(18000, 40000)); }
    return Math.round(2500 + (rnd() + rnd() + rnd()) / 3 * 6500);
  }
  return { escolher, pausa, rnd, historico: () => hist.map(h => h.id) };
}

// Escolhe a entrada ao abrir uma aba/tela, diferente da última usada.
export const ENTRADAS = ['cair', 'deslizar', 'fumaca', 'espiar', 'mortal', 'subir'] as const;
export function escolherEntrada(rnd: () => number, ultima: string | null) {
  const o = ENTRADAS.filter(e => e !== ultima); return o[Math.floor(rnd() * o.length)];
}
