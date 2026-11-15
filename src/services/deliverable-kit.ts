import { z } from "zod";
import { makeMathSheet, makeMaze, makeWordSearch, solveMaze, verifyMathSheet, verifyWordSearch } from "./kit-generators";

const page = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("wordsearch"), title: z.string().trim().min(2).max(80), words: z.array(z.string().trim().min(3).max(14)).min(3).max(14), size: z.number().int().min(8).max(16), seed: z.number().int() }).strict(),
  z.object({ kind: z.literal("maze"), title: z.string().trim().min(2).max(80), size: z.number().int().min(6).max(20), seed: z.number().int() }).strict(),
  z.object({ kind: z.literal("math"), title: z.string().trim().min(2).max(80), op: z.enum(["+", "-", "×"]), count: z.number().int().min(4).max(24), max: z.number().int().min(5).max(100), seed: z.number().int() }).strict(),
  z.object({ kind: z.literal("text"), title: z.string().trim().min(2).max(80), body: z.string().trim().min(1).max(4000) }).strict(),
]);
export const KitDocument = z.object({
  schema: z.literal(1), title: z.string().trim().min(2).max(120), audience: z.string().max(120), inkSaver: z.boolean(),
  pieces: z.array(z.object({ id: z.string().regex(/^[a-z0-9-]{1,40}$/), title: z.string().trim().min(2).max(80), pages: z.array(page).max(40) }).strict()).max(12),
}).strict();
export type KitDoc = z.infer<typeof KitDocument>;
export type KitPage = KitDoc["pieces"][number]["pages"][number];
export const ACTIVITY_KINDS = ["wordsearch", "maze", "math"] as const;
/** Páginas fixas de qualidade, sempre incluídas na exportação. */
export const FIXED_PAGES = ["Capa", "Sumário", "Comece por aqui", "Gabarito", "Licença de uso (texto-modelo — revise)", "Agradecimento"] as const;

export function emptyKit(title: string): KitDoc { return { schema: 1, title: title.slice(0, 120) || "Meu kit", audience: "", inkSaver: false, pieces: [] }; }

export type BuiltPage = { piece: string; page: KitPage; ok: boolean; data: unknown };
export function buildPages(k: KitDoc): BuiltPage[] {
  return k.pieces.flatMap(p => p.pages.map(pg => {
    if (pg.kind === "wordsearch") { const ws = makeWordSearch(pg.words, pg.size, pg.seed); return { piece: p.title, page: pg, ok: !!ws && verifyWordSearch(ws), data: ws }; }
    if (pg.kind === "maze") { const m = makeMaze(pg.size, pg.size, pg.seed); return { piece: p.title, page: pg, ok: !!solveMaze(m), data: m }; }
    if (pg.kind === "math") { const s = makeMathSheet(pg.op, pg.count, pg.max, pg.seed); return { piece: p.title, page: pg, ok: verifyMathSheet(s), data: s }; }
    return { piece: p.title, page: pg, ok: true, data: null };
  }));
}

/** CONTRATO: a contagem real nasce do kit. Atividade que não passou na conferência não conta. */
export type KitContract = { pieces: number; activities: number; contentPages: number; totalPages: number; answerKeys: number; failed: number };
export function kitContract(k: KitDoc, built = buildPages(k)): KitContract {
  const okActs = built.filter(b => b.ok && (ACTIVITY_KINDS as readonly string[]).includes(b.page.kind)).length;
  const okPages = built.filter(b => b.ok).length;
  return { pieces: k.pieces.filter(p => p.pages.length > 0).length, activities: okActs, contentPages: okPages, totalPages: okPages + FIXED_PAGES.length + (okActs > 0 ? Math.ceil(okActs / 2) : 0), answerKeys: okActs, failed: built.length - okPages };
}

const CLAIM = /(\d{1,4})\s*\+?\s*(atividades?|p[aá]ginas?|pe[cç]as?|jogos?|exerc[ií]cios?)/gi;
/** Números prometidos num texto (página/oferta). */
export function extractClaims(text: string): { n: number; what: "activities" | "pages" | "pieces" }[] {
  return [...text.matchAll(CLAIM)].map(m => { const w = m[2]!.toLowerCase(); return { n: Number(m[1]), what: w.startsWith("p") && /g/.test(w) ? "pages" as const : /^pe/.test(w) ? "pieces" as const : "activities" as const }; });
}
const BRANDS = /\b(disney|marvel|pokemon|pokémon|barbie|minecraft|peppa|patrulha canina|frozen|mickey|hello kitty|bluey|turma da m[oô]nica)\b/i;

export type ReviewItem = { level: "bloqueia" | "atenção" | "ok"; text: string };
/** LEITURA HUMANA: confere o kit como se fosse o comprador. Mede CONFORMIDADE, não prevê venda nem reembolso. */
export function buyerReview(k: KitDoc, promiseText: string): { items: ReviewItem[]; contract: KitContract; blocked: boolean } {
  const built = buildPages(k), c = kitContract(k, built), items: ReviewItem[] = [];
  if (c.contentPages === 0) items.push({ level: "bloqueia", text: "O kit ainda não tem nenhuma página de conteúdo." });
  if (c.failed > 0) items.push({ level: "bloqueia", text: `${c.failed} atividade(s) não passaram na conferência do gabarito e ficam fora do kit — refaça.` });
  for (const cl of extractClaims(promiseText)) {
    const real = cl.what === "pages" ? c.totalPages : cl.what === "pieces" ? c.pieces : c.activities;
    const label = cl.what === "pages" ? "páginas" : cl.what === "pieces" ? "peças" : "atividades";
    items.push(cl.n > real ? { level: "bloqueia", text: `A promessa diz ${cl.n} ${label}, mas o kit entrega ${real}.` } : { level: "ok", text: `Promessa de ${cl.n} ${label} confere (kit tem ${real}).` });
  }
  const allText = [k.title, ...k.pieces.flatMap(p => [p.title, ...p.pages.map(pg => pg.title + (pg.kind === "text" ? " " + pg.body : pg.kind === "wordsearch" ? " " + pg.words.join(" ") : ""))])].join(" ");
  if (BRANDS.test(allText) || BRANDS.test(promiseText)) items.push({ level: "bloqueia", text: "Há marca ou personagem conhecido no kit ou na promessa — troque por algo original." });
  if (!k.audience.trim()) items.push({ level: "atenção", text: "Defina o público/faixa etária para conferir se o nível combina." });
  if (c.activities > 0 && !items.some(i => i.level === "bloqueia")) items.push({ level: "ok", text: `${c.answerKeys} gabarito(s) conferidos por código.` });
  return { items, contract: c, blocked: items.some(i => i.level === "bloqueia") };
}
