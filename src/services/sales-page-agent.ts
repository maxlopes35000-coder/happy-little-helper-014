import { z } from "zod";
import { buildNinjaPageBlueprint } from "./ninja-page-engine";

const text = z.string().trim().min(1).max(2000);
export const SalesDocument = z.object({
  schema: z.literal(1), name: z.string().trim().min(2).max(120),
  headline: z.string().trim().min(2).max(180), description: text.min(20),
  sections: z.array(z.object({ id: z.string().regex(/^[a-z0-9-]+$/).max(40), title: text.max(180), body: text })).max(12),
  priceCents: z.number().int().positive().nullable(), currency: z.enum(["BRL", "USD", "EUR", "GBP", "CAD", "MXN"]).nullable(),
  checkoutUrl: z.string().nullable(), imageUrl: z.string().nullable(),
  rightsConfirmed: z.boolean(), conditions: z.string().max(2000),
  contact: z.string().max(200), source: z.enum(["MANUAL", "PRODUCT"]),
  appearance: z.enum(["original", "premium", "impacto"]),
  quiz: z.array(z.object({ question: z.string().trim().min(3).max(160), options: z.array(z.string().trim().min(1).max(80)).min(2).max(4) }).strict()).max(5).optional(),
}).strict();
export type SalesPageDocument = z.infer<typeof SalesDocument>;
export type PageIntent = "create" | "edit" | "duplicate" | "preview" | "publish" | "unpublish" | "auto_on" | "auto_off";
export function normalizeCommand(t: string) { return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
export function pageIntent(t: string, hasPage = false): PageIntent | null {
  const s = normalizeCommand(t);
  if (/\b(desativ|revog|deslig)\w*.*publicacao automatica/.test(s)) return "auto_off";
  if (/\b(autoriz|ativ|habilit)\w*.*publicacao automatica/.test(s)) return "auto_on";
  if (/\b(despublic|retir)\w*.*pagina/.test(s)) return "unpublish";
  if (/\bpubli(qu|c)\w*.*pagina/.test(s)) return "publish";
  if (/\b(duplic|outra versao|nova versao)/.test(s) && (hasPage || s.includes("pagina"))) return "duplicate";
  if (/\b(troq|troc|alter|edit|adicion|melhor|fac)\w*/.test(s) && (hasPage || /pagina|headline/.test(s))) return "edit";
  if (/\b(previa|mostr\w*.*(?:link|pagina)|ver.*pagina)/.test(s) && (hasPage || s.includes("pagina"))) return "preview";
  if (/\b(cri|ger|mont)\w*.*pagina/.test(s)) return "create";
  return null;
}
export function safeSalesUrl(v: string | null): string | null {
  if (!v) return null;
  try { const u = new URL(v); return u.protocol === "https:" && !u.username && !u.password && !/^(localhost|127\.|0\.|10\.|192\.168\.|169\.254\.|\[)/i.test(u.hostname) ? u.toString() : null; } catch { return null; }
}
export function publicationGaps(d: SalesPageDocument): string[] {
  const gaps: string[] = [];
  if (!d.rightsConfirmed) gaps.push("confirmação dos direitos de venda");
  if (d.priceCents === null || d.currency === null) gaps.push("preço e moeda");
  if (!safeSalesUrl(d.checkoutUrl)) gaps.push("endereço HTTPS do checkout");
  if (!d.conditions.trim()) gaps.push("condições comerciais");
  if (!d.contact.trim()) gaps.push("contato comercial público");
  if (d.imageUrl && !safeSalesUrl(d.imageUrl)) gaps.push("imagem com endereço seguro");
  return gaps;
}
export function makeSalesDocument(p: { name: string; description: string; priceCents?: number | null; currency?: string | null; source: "MANUAL" | "PRODUCT" }): SalesPageDocument {
  const bp = buildNinjaPageBlueprint({ productName: p.name, description: p.description });
  return SalesDocument.parse({ schema: 1, name: p.name, headline: bp.sections[0]?.title ?? p.name, description: p.description,
    sections: [], priceCents: p.priceCents && p.priceCents > 0 ? p.priceCents : null,
    currency: ["BRL", "USD", "EUR", "GBP", "CAD", "MXN"].includes(p.currency ?? "") ? p.currency : null,
    checkoutUrl: null, imageUrl: null, rightsConfirmed: false, conditions: "", contact: "", source: p.source, appearance: "original" });
}
/** Only explicitly supplied fields are changed; AI never supplies commercial facts. */
export function applyPageCommand(d: SalesPageDocument, command: string): SalesPageDocument {
  const next = structuredClone(d), s = normalizeCommand(command);
  const field = (label: string) => command.match(new RegExp(`(?:^|\\n|;)\\s*(?:${label})\\s*:\\s*([^\\n;]+)`, "i"))?.[1]?.trim();
  const headline = field("headline|título|titulo"); if (headline) next.headline = headline;
  const naturalHeadline = command.match(/(?:troque|altere|mude)\s+(?:a\s+)?headline\s+(?:para|por)\s+["“]?([^\n]+?)["”]?$/i)?.[1];
  if (naturalHeadline) next.headline = naturalHeadline;
  const description = field("descrição|descricao"); if (description) next.description = description;
  const checkout = field("checkout"); if (checkout) next.checkoutUrl = safeSalesUrl(checkout);
  const image = field("imagem"); if (image) next.imageUrl = safeSalesUrl(image);
  const conditions = field("condições|condicoes"); if (conditions) next.conditions = conditions;
  const contact = field("contato"); if (contact) next.contact = contact;
  const price = field("preço|preco");
  if (price) { const m = price.match(/^(?:R\$\s*)?(\d+(?:[,.]\d{1,2})?)\s*(BRL|USD|EUR|GBP|CAD|MXN)?$/i); if (m) { next.priceCents = Math.round(Number(m[1]?.replace(",", ".")) * 100); next.currency = (m[2]?.toUpperCase() ?? "BRL") as SalesPageDocument["currency"]; } }
  if (/confirmo (?:que tenho )?(?:os )?direitos de venda/.test(s)) next.rightsConfirmed = true;
  if (/premium/.test(s)) next.appearance = "premium";
  if (/agressiva|impacto/.test(s)) next.appearance = "impacto";
  const benefit = field("benefícios|beneficios");
  if (benefit) next.sections = [...next.sections.filter(x => x.id !== "beneficios"), { id: "beneficios", title: "O que você recebe", body: benefit }];
  if (/remov\w* (?:o )?quiz/.test(s)) delete next.quiz;
  const quizLines = [...command.matchAll(/(?:^|\n|;)\s*quiz\s*:\s*([^\n;]+)/gi)].map(m => parseQuizLine(m[1] ?? "")).filter((q): q is QuizQuestion => q !== null);
  if (quizLines.length) next.quiz = [...(next.quiz ?? []), ...quizLines].slice(-5);
  return SalesDocument.parse(next);
}
export type QuizQuestion = { question: string; options: string[] };
/** "Pergunta? | opção A | opção B" — 2 a 4 opções escritas pela pessoa; o quiz não pontua nem promete resultado. */
export function parseQuizLine(line: string): QuizQuestion | null {
  const [q, ...opts] = line.split("|").map(x => x.trim()).filter(Boolean);
  if (!q || q.length < 3 || q.length > 160 || opts.length < 2 || opts.length > 4 || opts.some(o => o.length > 80)) return null;
  return { question: q, options: opts };
}