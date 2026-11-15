/** A23 · geradores de atividades POR CÓDIGO, cada um com gabarito conferido. A IA só daria tema/palavras; quem monta e confere é o código. */
export function rng(seed: number) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const norm = (w: string) => w.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z]/g, "");

export type WordSearch = { size: number; grid: string[][]; words: string[]; placements: { word: string; r: number; c: number; dr: number; dc: number }[] };
const DIRS = [[0, 1], [1, 0], [1, 1], [-1, 1]] as const;
export function makeWordSearch(input: string[], size: number, seed: number): WordSearch | null {
  const words = [...new Set(input.map(norm).filter(w => w.length >= 3 && w.length <= size))].sort((a, b) => b.length - a.length);
  if (words.length < 3) return null;
  const r = rng(seed);
  for (let attempt = 0; attempt < 50; attempt++) {
    const grid: string[][] = Array.from({ length: size }, () => Array(size).fill(""));
    const placements: WordSearch["placements"] = []; let ok = true;
    for (const w of words) {
      let placed = false;
      for (let t = 0; t < 300 && !placed; t++) {
        const [dr, dc] = DIRS[Math.floor(r() * DIRS.length)]!; const row = Math.floor(r() * size), col = Math.floor(r() * size);
        const er = row + dr * (w.length - 1), ec = col + dc * (w.length - 1);
        if (er < 0 || er >= size || ec < 0 || ec >= size) continue;
        if ([...w].every((ch, i) => { const cell = grid[row + dr * i]![col + dc * i]; return cell === "" || cell === ch; })) {
          [...w].forEach((ch, i) => { grid[row + dr * i]![col + dc * i] = ch; }); placements.push({ word: w, r: row, c: col, dr, dc }); placed = true;
        }
      }
      if (!placed) { ok = false; break; }
    }
    if (!ok) continue;
    const A = "ABCDEFGHIJLMNOPRSTUV";
    for (const row of grid) for (let c = 0; c < size; c++) if (row[c] === "") row[c] = A[Math.floor(r() * A.length)]!;
    const ws = { size, grid, words, placements };
    if (verifyWordSearch(ws)) return ws;
  }
  return null;
}
/** Toda palavra da lista precisa estar na grade exatamente onde o gabarito diz. */
export function verifyWordSearch(ws: WordSearch): boolean {
  return ws.words.every(w => ws.placements.some(p => p.word === w && [...w].every((ch, i) => ws.grid[p.r + p.dr * i]?.[p.c + p.dc * i] === ch)));
}

export type Maze = { w: number; h: number; walls: { right: boolean; down: boolean }[][]; solution: [number, number][] };
export function makeMaze(w: number, h: number, seed: number): Maze {
  const r = rng(seed), walls = Array.from({ length: h }, () => Array.from({ length: w }, () => ({ right: true, down: true })));
  const seen = Array.from({ length: h }, () => Array(w).fill(false)); const stack: [number, number][] = [[0, 0]]; seen[0]![0] = true;
  while (stack.length) {
    const [y, x] = stack[stack.length - 1]!;
    const n = ([[0, 1], [1, 0], [0, -1], [-1, 0]] as const).map(([dy, dx]) => [y + dy, x + dx] as [number, number]).filter(([ny, nx]) => ny >= 0 && ny < h && nx >= 0 && nx < w && !seen[ny]![nx]);
    if (!n.length) { stack.pop(); continue; }
    const [ny, nx] = n[Math.floor(r() * n.length)]!;
    if (ny === y) walls[y]![Math.min(x, nx)]!.right = false; else walls[Math.min(y, ny)]![x]!.down = false;
    seen[ny]![nx] = true; stack.push([ny, nx]);
  }
  return { w, h, walls, solution: solveMaze({ w, h, walls, solution: [] }) ?? [] };
}
/** Caminho da entrada (0,0) à saída (h-1,w-1) por busca em largura; null = sem solução. */
export function solveMaze(m: Maze): [number, number][] | null {
  const prev = new Map<string, string>(), q: [number, number][] = [[0, 0]]; prev.set("0,0", "");
  const open = (y: number, x: number, ny: number, nx: number) => ny === y ? !m.walls[y]![Math.min(x, nx)]!.right : !m.walls[Math.min(y, ny)]![x]!.down;
  while (q.length) {
    const [y, x] = q.shift()!;
    if (y === m.h - 1 && x === m.w - 1) { const path: [number, number][] = []; let k = `${y},${x}`; while (k) { const [a, b] = k.split(",").map(Number); path.unshift([a!, b!]); k = prev.get(k)!; } return path; }
    for (const [dy, dx] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const ny = y + dy!, nx = x + dx!; if (ny < 0 || nx < 0 || ny >= m.h || nx >= m.w || prev.has(`${ny},${nx}`) || !open(y, x, ny, nx)) continue; prev.set(`${ny},${nx}`, `${y},${x}`); q.push([ny, nx]); }
  }
  return null;
}

export type MathOp = "+" | "-" | "×";
export type MathSheet = { op: MathOp; problems: { a: number; b: number; answer: number }[] };
export function makeMathSheet(op: MathOp, count: number, max: number, seed: number): MathSheet {
  const r = rng(seed), problems: MathSheet["problems"] = [];
  for (let i = 0; i < count; i++) { let a = 1 + Math.floor(r() * max), b = 1 + Math.floor(r() * max); if (op === "-" && b > a) [a, b] = [b, a]; problems.push({ a, b, answer: op === "+" ? a + b : op === "-" ? a - b : a * b }); }
  return { op, problems };
}
export const verifyMathSheet = (s: MathSheet) => s.problems.every(p => p.answer === (s.op === "+" ? p.a + p.b : s.op === "-" ? p.a - p.b : p.a * p.b) && p.answer >= 0);
