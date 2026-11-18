// Product Factory — document model and automatic quality checks (pure).
// Body text uses a tiny markup: blank line = new paragraph, "- " = bullet, "> " = attention box,
// "|a|b|" = table row, "[n]" = citation of reference n. The PDF renderer reads the same model,
// so the preview and the exported file are the same artifact.

export type DocSection = { heading: string; body: string };
/** Chapter illustration stored in the project's private media (creator-media/<project_id>/...). */
export type DocIllustration = { path: string; alt: string; source: "ia" | "upload" };
export type DocChapter = { id: string; title: string; objective: string; sections: DocSection[]; exercises: string[]; illustration?: DocIllustration | undefined };
export type DocReference = { id: number; name: string; url: string; accessedAt: string; author?: string | undefined; usedFor: string; license?: string | undefined };
export type DocAttachment = { path: string; name: string; bytes: number; mime: string };

export type ProductDoc = {
  subtitle: string;
  author: string;
  audience: string;
  problem: string;
  transformation: string;
  intro: string;
  chapters: DocChapter[];
  conclusion: string;
  references: DocReference[];
  attachments: DocAttachment[];
};

export type ThemeId = "carbono" | "papel" | "oceano" | "floresta";
export type DocTheme = { id: ThemeId; label: string; primary: string; accent: string; coverText: string; serif: boolean };
export const THEMES: DocTheme[] = [
  { id: "carbono", label: "Carbono (preto e vermelho)", primary: "#0D0E12", accent: "#CC0000", coverText: "#FFFFFF", serif: false },
  { id: "papel", label: "Papel clássico", primary: "#F4EFE6", accent: "#7A3E12", coverText: "#1E1A16", serif: true },
  { id: "oceano", label: "Oceano", primary: "#0B2A4A", accent: "#1FA2C9", coverText: "#FFFFFF", serif: false },
  { id: "floresta", label: "Floresta", primary: "#14301F", accent: "#C9A227", coverText: "#FFFFFF", serif: true },
];
export const themeById = (id: unknown): DocTheme => THEMES.find((t) => t.id === id) ?? THEMES[0]!;

export const EMPTY_DOC: ProductDoc = { subtitle: "", author: "NINJA PROMAX", audience: "", problem: "", transformation: "", intro: "", chapters: [], conclusion: "", references: [], attachments: [] };

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const arr = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

/** Only same-project media paths (no traversal, image extension) survive; alt text is required for accessibility. */
export function normalizeIllustration(raw: unknown): DocIllustration | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  const path = str(r.path, 400);
  if (!/^[0-9a-f-]{36}\/[\w/-]+\.(png|jpe?g)$/i.test(path) || path.includes("..")) return undefined;
  return { path, alt: str(r.alt, 200).trim() || "Ilustração do capítulo", source: r.source === "upload" ? "upload" : "ia" };
}

/** Prompt for a free chapter illustration: derived only from the chapter's own words, never asks for text, people or brands. */
export function illustrationPrompt(c: Pick<DocChapter, "title" | "objective">, bookTitle: string): string {
  const topic = [c.title, c.objective].map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean).join(". ").slice(0, 400);
  return `Ilustração editorial limpa e minimalista para um capítulo de material digital sobre "${bookTitle.slice(0, 120)}". Tema: ${topic || "capítulo"}. Estilo flat, formas simples, poucas cores, fundo claro. Sem texto, sem letras, sem números, sem logotipos, sem pessoas reais.`;
}

/** Normalizes anything stored in product_builds.doc into a safe ProductDoc. */
export function normalizeDoc(raw: unknown): ProductDoc {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    subtitle: str(r.subtitle, 200),
    author: str(r.author, 120) || "NINJA PROMAX",
    audience: str(r.audience, 500),
    problem: str(r.problem, 800),
    transformation: str(r.transformation, 800),
    intro: str(r.intro, 8000),
    chapters: arr<Record<string, unknown>>(r.chapters).slice(0, 40).map((c, i) => ({
      id: str(c.id, 40) || `cap-${i + 1}`,
      title: str(c.title, 160),
      objective: str(c.objective, 500),
      sections: arr<Record<string, unknown>>(c.sections).slice(0, 30).map((s) => ({ heading: str(s.heading, 160), body: str(s.body, 20000) })),
      exercises: arr<unknown>(c.exercises).slice(0, 30).map((x) => str(x, 1000)).filter(Boolean),
      illustration: normalizeIllustration(c.illustration),
    })),
    conclusion: str(r.conclusion, 8000),
    references: arr<Record<string, unknown>>(r.references).slice(0, 100).map((x, i) => ({
      id: typeof x.id === "number" && x.id > 0 ? Math.floor(x.id) : i + 1,
      name: str(x.name, 200), url: str(x.url, 2000), accessedAt: str(x.accessedAt, 10), author: str(x.author, 200) || undefined,
      usedFor: str(x.usedFor, 500), license: str(x.license, 200) || undefined,
    })),
    attachments: arr<Record<string, unknown>>(r.attachments).slice(0, 50).map((a) => ({ path: str(a.path, 400), name: str(a.name, 200), bytes: typeof a.bytes === "number" ? a.bytes : 0, mime: str(a.mime, 100) })),
  };
}

export const wordCount = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);
export const chapterWords = (c: DocChapter) => c.sections.reduce((n, s) => n + wordCount(s.body), 0) + c.exercises.reduce((n, e) => n + wordCount(e), 0);
export const docWords = (d: ProductDoc) => wordCount(d.intro) + wordCount(d.conclusion) + d.chapters.reduce((n, c) => n + chapterWords(c), 0);

export type Depth = "essencial" | "completo" | "aprofundado";
export const MIN_CHAPTER_WORDS: Record<Depth, number> = { essencial: 150, completo: 300, aprofundado: 600 };
const SHORT_TYPES = new Set(["checklist", "planilha", "template", "kit", "material_apoio"]);
const EXERCISE_TYPES = new Set(["caderno_exercicios", "apostila", "curso", "minicurso"]);
export const minChapters = (type: string) => (SHORT_TYPES.has(type) ? 1 : 2);

// TODO/XXX are case-sensitive: "todo" is an ordinary Portuguese word.
export const PLACEHOLDER_RE = /lorem ipsum|\[(?:preencher|inserir|todo|completar)[^\]]*\]|\(\s*adicionar[^)]*\)/i;
const PLACEHOLDER_CASE_RE = /\bTODO\b|\bXXX\b/;
export const isPlaceholder = (t: string) => PLACEHOLDER_RE.test(t) || PLACEHOLDER_CASE_RE.test(t);
export const OVERPROMISE_RE = /(?<!\p{L})(garantid[oa]s?|resultado garantido|fique rico|renda garantida|sem esforço|100% de (?:sucesso|resultado)|enriquecer rápido|dinheiro fácil)(?!\p{L})/iu;
const STAT_RE = /(\d+(?:[.,]\d+)?\s?%|\bestudos? (?:mostra|comprova|revela)m?|\bpesquisas? (?:mostra|comprova|revela)m?|\bsegundo (?:a|o) (?:pesquisa|estudo))/i;
const CITE_RE = /\[(\d{1,3})\]/g;
const URL_RE = /\bhttps?:\/\/[^\s)\]]+/gi;

export type QualityCheck = { key: string; label: string; ok: boolean; detail: string; kind: "auto" | "manual" };
export const MANUAL_CHECKS: { key: string; label: string; help: string }[] = [
  { key: "ortografia", label: "Revisei ortografia e gramática", help: "O app ainda não tem corretor automático; leia o PDF inteiro." },
  { key: "fatos", label: "Conferi as informações e as fontes citadas", help: "Abra cada referência e confirme o que foi usado." },
  { key: "originalidade", label: "O conteúdo é original (não copiei material de terceiros)", help: "Não há verificador de plágio conectado; esta confirmação é sua." },
  { key: "imagens", label: "Tenho direito sobre imagens e fontes usadas", help: "A capa gerada pelo app usa só formas e texto." },
  { key: "celular", label: "Abri o PDF no celular e está legível", help: "Abra o arquivo exportado no seu telefone." },
];

function paragraphs(d: ProductDoc): { where: string; text: string }[] {
  const out: { where: string; text: string }[] = [];
  const push = (where: string, body: string) => body.split(/\n\s*\n/).forEach((p) => p.trim() && out.push({ where, text: p.trim() }));
  push("Introdução", d.intro);
  d.chapters.forEach((c, i) => c.sections.forEach((s) => push(`Capítulo ${i + 1} · ${s.heading || "seção"}`, s.body)));
  push("Conclusão", d.conclusion);
  return out;
}

export type PdfStats = { pages: number; emptyPages: number[]; brokenWords: number; fontsEmbedded?: boolean; illustrations?: number; missingIllustrations?: number };

export function runQualityChecks(input: { title: string; productType: string; depth: Depth; doc: ProductDoc; manual: Record<string, boolean>; pdf?: PdfStats | null }): { ok: boolean; checks: QualityCheck[] } {
  const { doc } = input;
  const checks: QualityCheck[] = [];
  const add = (key: string, label: string, ok: boolean, detail: string, kind: "auto" | "manual" = "auto") => checks.push({ key, label, ok, detail, kind });
  const paras = paragraphs(doc);
  const refIds = new Set(doc.references.map((r) => r.id));

  add("titulo", "Título e subtítulo", input.title.trim().length >= 2 && doc.subtitle.trim().length > 0, doc.subtitle.trim() ? "ok" : "Falta o subtítulo.");
  add("publico", "Público, problema e transformação definidos", Boolean(doc.audience.trim() && doc.problem.trim() && doc.transformation.trim()), "Os três campos do planejamento precisam estar preenchidos.");
  const minCh = minChapters(input.productType);
  add("capitulos", `Pelo menos ${minCh} capítulo(s)`, doc.chapters.length >= minCh, `${doc.chapters.length} capítulo(s).`);
  const minWords = MIN_CHAPTER_WORDS[input.depth];
  const short = doc.chapters.filter((c) => !c.title.trim() || chapterWords(c) < minWords).map((c, i) => c.title || `Capítulo ${i + 1}`);
  add("conteudo", `Cada capítulo com título e ao menos ${minWords} palavras`, doc.chapters.length > 0 && short.length === 0, short.length ? `Incompletos: ${short.slice(0, 5).join(", ")}` : "ok");
  const emptySections = doc.chapters.flatMap((c, i) => c.sections.filter((s) => !s.body.trim()).map((s) => `Cap. ${i + 1} · ${s.heading || "sem título"}`));
  add("secoes_vazias", "Nenhuma seção vazia", emptySections.length === 0, emptySections.length ? emptySections.slice(0, 5).join(", ") : "ok");
  add("intro_conclusao", "Introdução e conclusão escritas", Boolean(doc.intro.trim() && doc.conclusion.trim()), "Escreva a introdução e a conclusão.");
  const ph = paras.filter((p) => isPlaceholder(p.text)).map((p) => p.where);
  add("marcadores", "Sem textos provisórios (lorem ipsum, [preencher], TODO)", ph.length === 0, ph.length ? ph.slice(0, 5).join(", ") : "ok");
  const badCites = paras.flatMap((p) => [...p.text.matchAll(CITE_RE)].map((m) => Number(m[1])).filter((n) => !refIds.has(n)).map((n) => `[${n}] em ${p.where}`));
  add("citacoes", "Toda citação [n] aponta para uma referência", badCites.length === 0, badCites.length ? badCites.slice(0, 5).join(", ") : "ok");
  const unsourced = paras.filter((p) => STAT_RE.test(p.text) && !CITE_RE.test(p.text)).map((p) => p.where);
  CITE_RE.lastIndex = 0;
  add("numeros", "Números e estudos citados têm fonte", unsourced.length === 0, unsourced.length ? `Sem fonte: ${unsourced.slice(0, 5).join(", ")}` : "ok");
  const badRefs = doc.references.filter((r) => !r.name.trim() || !/^https:\/\/\S+$/.test(r.url) || !/^\d{4}-\d{2}-\d{2}$/.test(r.accessedAt)).map((r) => `#${r.id}`);
  add("referencias", "Referências com nome, endereço https e data de consulta", badRefs.length === 0, badRefs.length ? `Incompletas: ${badRefs.join(", ")}` : `${doc.references.length} referência(s)`);
  const badLinks = paras.flatMap((p) => (p.text.match(URL_RE) ?? []).filter((u) => !u.startsWith("https://")));
  add("links", "Links no texto usam https", badLinks.length === 0, badLinks.length ? badLinks.slice(0, 3).join(", ") : "ok");
  const badTables = paras.filter((p) => { const rows = p.text.split("\n").filter((l) => l.trim().startsWith("|")); if (rows.length < 2) return false; const n = rows.map((r) => r.trim().replace(/^\||\|$/g, "").split("|").length); return new Set(n).size > 1; }).map((p) => p.where);
  add("tabelas", "Tabelas com o mesmo número de colunas em todas as linhas", badTables.length === 0, badTables.length ? badTables.join(", ") : "ok");
  const seen = new Map<string, string>(); const dups: string[] = [];
  for (const p of paras) { const k = p.text.toLowerCase().replace(/\s+/g, " "); if (k.length < 60) continue; if (seen.has(k)) dups.push(p.where); else seen.set(k, p.where); }
  add("repeticao", "Sem parágrafos repetidos", dups.length === 0, dups.length ? dups.slice(0, 5).join(", ") : "ok");
  const promises = paras.filter((p) => OVERPROMISE_RE.test(p.text)).map((p) => p.where);
  add("promessas", "Sem promessas exageradas (garantido, fique rico, sem esforço…)", promises.length === 0, promises.length ? promises.slice(0, 5).join(", ") : "ok");
  if (EXERCISE_TYPES.has(input.productType)) {
    const without = doc.chapters.filter((c) => c.exercises.length === 0).length;
    add("exercicios", "Exercícios em todos os capítulos", doc.chapters.length > 0 && without === 0, without ? `${without} capítulo(s) sem exercícios.` : "ok");
  }
  if (input.pdf) {
    add("pdf_paginas", "PDF gerado sem páginas vazias", input.pdf.pages > 0 && input.pdf.emptyPages.length === 0, input.pdf.emptyPages.length ? `Páginas vazias: ${input.pdf.emptyPages.join(", ")}` : `${input.pdf.pages} páginas`);
    add("pdf_cortes", "Sem palavras cortadas por falta de espaço", input.pdf.brokenWords === 0, input.pdf.brokenWords ? `${input.pdf.brokenWords} palavra(s) longas quebradas` : "ok");
  } else add("pdf_paginas", "PDF gerado e conferido", false, "O PDF ainda não foi gerado nesta verificação.");
  for (const m of MANUAL_CHECKS) add(`manual_${m.key}`, m.label, input.manual[m.key] === true, input.manual[m.key] ? "confirmado por você" : m.help, "manual");

  return { ok: checks.every((c) => c.ok), checks };
}

/** Parses a body into renderable blocks (shared by preview and PDF). */
export type Block = { t: "p"; text: string } | { t: "li"; text: string } | { t: "note"; text: string } | { t: "table"; rows: string[][] };
export function parseBody(body: string): Block[] {
  const blocks: Block[] = [];
  for (const chunk of body.split(/\n\s*\n/)) {
    const lines = chunk.split("\n").map((l) => l.trimEnd()).filter((l) => l.trim());
    if (!lines.length) continue;
    if (lines.every((l) => l.trim().startsWith("|"))) {
      const rows = lines.map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim())).filter((r) => !r.every((c) => /^:?-{2,}:?$/.test(c)));
      blocks.push({ t: "table", rows });
      continue;
    }
    let para: string[] = [];
    const flush = () => { if (para.length) { blocks.push({ t: "p", text: para.join(" ") }); para = []; } };
    for (const l of lines) {
      const s = l.trim();
      if (/^[-•*]\s+/.test(s)) { flush(); blocks.push({ t: "li", text: s.replace(/^[-•*]\s+/, "") }); }
      else if (s.startsWith(">")) { flush(); blocks.push({ t: "note", text: s.replace(/^>\s?/, "") }); }
      else para.push(s);
    }
    flush();
  }
  return blocks;
}
