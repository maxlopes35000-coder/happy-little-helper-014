import type { BuiltPage } from "@/services/deliverable-kit";
import type { Maze, MathSheet, WordSearch } from "@/services/kit-generators";
/** Página A4 com texto sempre como texto (nunca dentro de imagem). */
export function KitPageView({ b, answers }: { b: BuiltPage; answers?: boolean | undefined }) {
  const pg = b.page;
  return <div className="kit-page"><div className="kit-head">{b.piece}</div><h2>{pg.title}{answers ? " — gabarito" : ""}</h2>
    {!b.ok && <p>Esta atividade não passou na conferência e fica fora do kit.</p>}
    {b.ok && pg.kind === "wordsearch" && <WS ws={b.data as WordSearch} answers={answers} />}
    {b.ok && pg.kind === "maze" && <MZ m={b.data as Maze} answers={answers} />}
    {b.ok && pg.kind === "math" && <ol className="kit-math">{(b.data as MathSheet).problems.map((p, i) => <li key={i}>{p.a} {(b.data as MathSheet).op} {p.b} = {answers ? <b>{p.answer}</b> : "____"}</li>)}</ol>}
    {pg.kind === "text" && <p style={{ whiteSpace: "pre-wrap" }}>{pg.body}</p>}
  </div>;
}
function WS({ ws, answers }: { ws: WordSearch; answers?: boolean | undefined }) {
  const hit = new Set<string>(); if (answers) for (const p of ws.placements) for (let i = 0; i < p.word.length; i++) hit.add(`${p.r + p.dr * i},${p.c + p.dc * i}`);
  return <><table className="kit-grid"><tbody>{ws.grid.map((row, r) => <tr key={r}>{row.map((ch, c) => <td key={c} className={hit.has(`${r},${c}`) ? "kit-hit" : ""}>{ch}</td>)}</tr>)}</tbody></table><p className="kit-words">{ws.words.join(" · ")}</p></>;
}
function MZ({ m, answers }: { m: Maze; answers?: boolean | undefined }) {
  const s = 24;
  return <svg width={m.w * s + 4} height={m.h * s + 4} viewBox={`-2 -2 ${m.w * s + 4} ${m.h * s + 4}`} className="kit-maze">
    {answers && m.solution.map(([y, x]) => <rect key={`${y}-${x}`} x={x * s + 6} y={y * s + 6} width={s - 12} height={s - 12} fill="currentColor" opacity={0.35} />)}
    <line x1={s} y1={0} x2={m.w * s} y2={0} stroke="currentColor" strokeWidth={2} /><line x1={0} y1={0} x2={0} y2={m.h * s} stroke="currentColor" strokeWidth={2} />
    {m.walls.flatMap((row, y) => row.map((c, x) => <g key={`${y}-${x}`}>{c.right && !(y === m.h - 1 && x === m.w - 1) && <line x1={(x + 1) * s} y1={y * s} x2={(x + 1) * s} y2={(y + 1) * s} stroke="currentColor" strokeWidth={2} />}{c.down && <line x1={x * s} y1={(y + 1) * s} x2={(x + 1) * s} y2={(y + 1) * s} stroke="currentColor" strokeWidth={2} />}</g>))}
  </svg>;
}
export const KIT_PRINT_CSS = `@page{size:A4;margin:15mm}body{font-family:'Space Grotesk',Arial,sans-serif;color:#111;margin:0}.kit-page{page-break-after:always;min-height:250mm;padding:4mm}.kit-head{font-size:10px;color:#666;border-bottom:1px solid #ccc;padding-bottom:4px;margin-bottom:10px}h1{font-size:30px}h2{font-size:20px}.kit-grid{border-collapse:collapse;margin:10px 0}.kit-grid td{width:26px;height:26px;text-align:center;border:1px solid #bbb;font-weight:600}.kit-hit{background:#ddd}.kit-words{font-size:14px;letter-spacing:.05em}.kit-math{columns:2;font-size:18px;line-height:2.2}.kit-maze{color:#111}`;
/** Mesmo visual dentro da tela, sem afetar o resto do app. */
export const KIT_PREVIEW_CSS = `.kit-preview .kit-page{border-bottom:1px dashed #ccc;padding:16px 0}.kit-preview h1{font-size:28px;font-weight:600}.kit-preview h2{font-size:18px;font-weight:600;margin-bottom:8px}.kit-preview .kit-head{font-size:10px;color:#666}.kit-preview .kit-grid{border-collapse:collapse}.kit-preview .kit-grid td{width:24px;height:24px;text-align:center;border:1px solid #bbb;font-weight:600}.kit-preview .kit-hit{background:#ddd}.kit-preview .kit-math{columns:2;font-size:16px;line-height:2}.kit-preview ol{list-style:decimal;padding-left:20px}`;
