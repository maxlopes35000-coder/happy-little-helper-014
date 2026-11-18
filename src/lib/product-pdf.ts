// Renders a ProductDoc to a real PDF (pdf-lib, no DOM). Runs in the browser (preview/export)
// and on the server (quality check), so the preview IS the exported file.
import { PDFDocument, PDFName, PDFNull, PDFNumber, PDFString, StandardFonts, rgb, type PDFFont, type PDFPage, type PDFRef, type RGB } from "pdf-lib";
import { parseBody, themeById, type Block, type PdfStats, type ProductDoc } from "@/services/product-doc";

const W = 595.28;
const H = 841.89;
const M = 60;
const TOP = H - M - 18;
const BOTTOM = M + 18;
const CW = W - 2 * M;

const TYPE_LABEL: Record<string, string> = {
  ebook: "E-BOOK", guia: "GUIA PRÁTICO", apostila: "APOSTILA", manual: "MANUAL", livro: "LIVRO DIGITAL", curso: "MATERIAL DO CURSO", minicurso: "MATERIAL DO MINICURSO",
  template: "TEMPLATE", planilha: "PLANILHA", checklist: "CHECKLIST", caderno_exercicios: "CADERNO DE EXERCÍCIOS", kit: "KIT DIGITAL", material_apoio: "MATERIAL DE APOIO", fisico: "PRODUTO",
};

function hex(h: string): RGB {
  const m = /^#?([0-9a-f]{6})$/i.exec(h);
  const n = m?.[1] ? parseInt(m[1], 16) : 0;
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}
const mix = (c: RGB, t: number): RGB => rgb(c.red + (1 - c.red) * t, c.green + (1 - c.green) * t, c.blue + (1 - c.blue) * t);
const INK = rgb(0.11, 0.11, 0.13);
const MUTED = rgb(0.42, 0.42, 0.46);

type Fonts = { r: PDFFont; b: PDFFont; i: PDFFont };

/** Replaces characters the standard fonts cannot encode (emoji, rare symbols). */
function makeSanitizer(font: PDFFont) {
  const cache = new Map<string, string>();
  const swaps: Record<string, string> = { "\u2192": "->", "\u2190": "<-", "\u2713": "v", "\u2714": "v", "\u00A0": " ", "\t": "  " };
  return (text: string) => {
    let out = "";
    for (const ch of text) {
      let v = cache.get(ch);
      if (v === undefined) {
        v = swaps[ch] ?? ch;
        try { font.encodeText(v); } catch { v = ""; }
        cache.set(ch, v);
      }
      out += v;
    }
    return out;
  };
}

/** Raw TTF bytes for the three styles; embedded (pre-trimmed to Latin, embedded whole: pdf-lib subsetting drops glyphs) so every reader shows the same letters. */
export type PdfFontBytes = { r: Uint8Array; b: Uint8Array; i: Uint8Array };

/** images: chapter id → raw PNG/JPEG bytes of its illustration (missing/invalid ones are skipped and counted). */
export type RenderInput = { title: string; productType: string; doc: ProductDoc; themeId?: string; fontBytes?: PdfFontBytes | null; images?: Record<string, Uint8Array> };

/** PNG or JPEG by magic bytes; anything else is not embeddable. */
export function imageKind(b: Uint8Array): "png" | "jpg" | null {
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  return null;
}

/** Same-origin Noto fonts (SIL OFL, public/fonts/pdf). Null when any file fails, so the caller falls back to standard fonts. */
export async function loadPdfFonts(serif: boolean, origin = ""): Promise<PdfFontBytes | null> {
  const fam = serif ? "NotoSerif" : "NotoSans";
  try {
    const get = async (style: string) => {
      const res = await fetch(`${origin}/fonts/pdf/${fam}-${style}.ttf`);
      if (!res.ok) throw new Error(`font ${style} ${res.status}`);
      return new Uint8Array(await res.arrayBuffer());
    };
    const [r, b, i] = await Promise.all([get("Regular"), get("Bold"), get("Italic")]);
    return { r, b, i };
  } catch {
    return null;
  }
}

export function themeIsSerif(themeId?: string): boolean {
  return Boolean(themeById(themeId).serif);
}

export async function renderProductPdf(input: RenderInput): Promise<{ bytes: Uint8Array; stats: PdfStats }> {
  const theme = themeById(input.themeId);
  const pdf = await PDFDocument.create();
  pdf.setTitle(input.title);
  pdf.setAuthor(input.doc.author || "NINJA PROMAX");
  pdf.setCreator("NINJA PROMAX Product Factory");
  pdf.setProducer("NINJA PROMAX");
  let embedded = false;
  let fonts: Fonts | null = null;
  if (input.fontBytes) {
    try {
      const fontkit = (await import("@pdf-lib/fontkit")).default;
      pdf.registerFontkit(fontkit);
      fonts = {
        r: await pdf.embedFont(input.fontBytes.r, { subset: false }),
        b: await pdf.embedFont(input.fontBytes.b, { subset: false }),
        i: await pdf.embedFont(input.fontBytes.i, { subset: false }),
      };
      embedded = true;
    } catch { fonts = null; }
  }
  fonts ??= theme.serif
    ? { r: await pdf.embedFont(StandardFonts.TimesRoman), b: await pdf.embedFont(StandardFonts.TimesRomanBold), i: await pdf.embedFont(StandardFonts.TimesRomanItalic) }
    : { r: await pdf.embedFont(StandardFonts.Helvetica), b: await pdf.embedFont(StandardFonts.HelveticaBold), i: await pdf.embedFont(StandardFonts.HelveticaOblique) };
  const clean = makeSanitizer(fonts.r);
  const accent = hex(theme.accent);
  const primary = hex(theme.primary);
  const doc = input.doc;
  let brokenWords = 0;
  let illustrations = 0;
  let missingIllustrations = 0;

  const wrap = (text: string, font: PDFFont, size: number, width: number): string[] => {
    const lines: string[] = [];
    for (const rawLine of clean(text).split("\n")) {
      let line = "";
      for (let word of rawLine.split(/\s+/).filter(Boolean)) {
        while (font.widthOfTextAtSize(word, size) > width) {
          brokenWords++;
          let cut = word.length - 1;
          while (cut > 1 && font.widthOfTextAtSize(word.slice(0, cut), size) > width) cut--;
          if (line) { lines.push(line); line = ""; }
          lines.push(word.slice(0, cut));
          word = word.slice(cut);
        }
        const test = line ? `${line} ${word}` : word;
        if (font.widthOfTextAtSize(test, size) <= width) line = test;
        else { if (line) lines.push(line); line = word; }
      }
      lines.push(line);
    }
    return lines;
  };

  // ── Cover ──
  const cover = pdf.addPage([W, H]);
  cover.drawRectangle({ x: 0, y: 0, width: W, height: H, color: primary });
  cover.drawRectangle({ x: 0, y: H - 14, width: W, height: 14, color: accent });
  cover.drawRectangle({ x: M, y: H * 0.62, width: 64, height: 5, color: accent });
  const coverInk = hex(theme.coverText);
  cover.drawText(clean(TYPE_LABEL[input.productType] ?? "PRODUTO DIGITAL"), { x: M, y: H * 0.62 + 22, size: 11, font: fonts.b, color: accent });
  let cy = H * 0.62 - 44;
  for (const l of wrap(input.title, fonts.b, 34, CW)) { cover.drawText(l, { x: M, y: cy, size: 34, font: fonts.b, color: coverInk }); cy -= 40; }
  cy -= 6;
  for (const l of wrap(doc.subtitle, fonts.r, 15, CW)) { cover.drawText(l, { x: M, y: cy, size: 15, font: fonts.r, color: coverInk }); cy -= 21; }
  cover.drawRectangle({ x: M, y: M + 30, width: CW, height: 0.8, color: accent });
  cover.drawText(clean(doc.author || "NINJA PROMAX"), { x: M, y: M + 10, size: 12, font: fonts.b, color: coverInk });

  // ── TOC sizing (entries are known before layout) ──
  type Entry = { label: string; level: 0 | 1 };
  const entries: Entry[] = [];
  if (doc.intro.trim()) entries.push({ label: "Introdução", level: 0 });
  doc.chapters.forEach((c, i) => entries.push({ label: `${i + 1}. ${c.title || `Capítulo ${i + 1}`}`, level: 0 }));
  if (doc.conclusion.trim()) entries.push({ label: "Conclusão", level: 0 });
  if (doc.references.length) entries.push({ label: "Referências e créditos", level: 0 });
  const tocLineH = 22;
  const tocFirstCap = Math.floor((TOP - 70 - BOTTOM) / tocLineH);
  const tocNextCap = Math.floor((TOP - BOTTOM) / tocLineH);
  const tocLines = entries.reduce((n, e) => n + wrap(e.label, fonts.r, 12, CW - 50).length, 0);
  const tocPages = entries.length ? 1 + Math.max(0, Math.ceil((tocLines - tocFirstCap) / tocNextCap)) : 0;
  const pageOffset = 1 + tocPages; // cover + toc

  // ── Content ──
  const contentPages: PDFPage[] = [];
  const drawnOn = new Set<number>();
  let page: PDFPage = null as unknown as PDFPage;
  let y = TOP;
  const newPage = () => { page = pdf.addPage([W, H]); contentPages.push(page); y = TOP; };
  const ensure = (h: number) => { if (y - h < BOTTOM) newPage(); };
  const mark = () => drawnOn.add(contentPages.length - 1);
  const starts = new Map<string, number>();

  const text = (lines: string[], font: PDFFont, size: number, lh: number, x = M, color: RGB = INK) => {
    for (const l of lines) { ensure(lh); page.drawText(l, { x, y: y - size, size, font, color }); y -= lh; mark(); }
  };
  const heading = (label: string, size: number, gapBefore: number) => {
    const lines = wrap(label, fonts.b, size, CW);
    ensure(gapBefore + lines.length * size * 1.3 + 30); // keep heading with the next lines
    y -= gapBefore;
    text(lines, fonts.b, size, size * 1.3);
    y -= 4;
  };
  const blocks = (bs: Block[]) => {
    for (const b of bs) {
      if (b.t === "p") { text(wrap(b.text, fonts.r, 11, CW), fonts.r, 11, 16.5); y -= 7; }
      else if (b.t === "li") {
        const lines = wrap(b.text, fonts.r, 11, CW - 16);
        ensure(16.5);
        page.drawCircle({ x: M + 4, y: y - 7.5, size: 1.8, color: accent });
        text(lines, fonts.r, 11, 16.5, M + 16); y -= 3;
      } else if (b.t === "note") {
        const lines = wrap(b.text, fonts.r, 10.5, CW - 34);
        const h = 26 + lines.length * 15 + 10;
        ensure(Math.min(h, TOP - BOTTOM));
        const top = y;
        page.drawRectangle({ x: M, y: top - h, width: CW, height: h, color: mix(accent, 0.9) });
        page.drawRectangle({ x: M, y: top - h, width: 4, height: h, color: accent });
        page.drawText("Atenção", { x: M + 16, y: top - 18, size: 10, font: fonts.b, color: accent });
        y = top - 26;
        for (const l of lines) { page.drawText(l, { x: M + 16, y: y - 10.5, size: 10.5, font: fonts.r, color: INK }); y -= 15; }
        mark();
        y = top - h - 12;
      } else if (b.t === "table") {
        const cols = Math.max(...b.rows.map((r) => r.length), 1);
        const cw = CW / cols;
        b.rows.forEach((row, ri) => {
          const font = ri === 0 ? fonts.b : fonts.r;
          const cells = Array.from({ length: cols }, (_, ci) => wrap(row[ci] ?? "", font, 9.5, cw - 10));
          const rh = Math.max(...cells.map((c) => c.length)) * 13 + 10;
          ensure(rh);
          if (ri === 0) page.drawRectangle({ x: M, y: y - rh, width: CW, height: rh, color: mix(accent, 0.85) });
          cells.forEach((c, ci) => c.forEach((l, li) => page.drawText(l, { x: M + ci * cw + 5, y: y - 15 - li * 13, size: 9.5, font, color: INK })));
          page.drawLine({ start: { x: M, y: y - rh }, end: { x: M + CW, y: y - rh }, thickness: 0.5, color: MUTED });
          y -= rh; mark();
        });
        y -= 12;
      }
    }
  };

  if (doc.intro.trim()) { newPage(); starts.set("Introdução", contentPages.length - 1); heading("Introdução", 22, 0); y -= 6; blocks(parseBody(doc.intro)); }
  for (const [i, c] of doc.chapters.entries()) {
    newPage();
    starts.set(`ch-${i}`, contentPages.length - 1);
    page.drawText(clean(`CAPÍTULO ${i + 1}`), { x: M, y: y - 10, size: 10, font: fonts.b, color: accent }); y -= 24; mark();
    heading(c.title || `Capítulo ${i + 1}`, 22, 0);
    if (c.objective.trim()) { text(wrap(c.objective, fonts.i, 11.5, CW), fonts.i, 11.5, 17, M, MUTED); y -= 6; }
    page.drawRectangle({ x: M, y: y - 2, width: 48, height: 2.5, color: accent }); y -= 18;
    if (c.illustration) {
      const raw = input.images?.[c.id];
      const kind = raw ? imageKind(raw) : null;
      let img: Awaited<ReturnType<PDFDocument["embedPng"]>> | null = null;
      if (raw && kind) { try { img = kind === "png" ? await pdf.embedPng(raw) : await pdf.embedJpg(raw); } catch { img = null; } }
      if (img) {
        const scale = Math.min(CW / img.width, 280 / img.height);
        const w = img.width * scale, h = img.height * scale;
        const cap = wrap(c.illustration.alt, fonts.i, 9, CW);
        ensure(h + 16 + cap.length * 12);
        page.drawImage(img, { x: M + (CW - w) / 2, y: y - h, width: w, height: h });
        y -= h + 8; mark();
        text(cap, fonts.i, 9, 12, M, MUTED);
        y -= 10;
        illustrations++;
      } else missingIllustrations++;
    }
    for (const s of c.sections) { if (s.heading.trim()) heading(s.heading, 14, 8); blocks(parseBody(s.body)); }
    if (c.exercises.length) {
      heading("Exercícios", 14, 12);
      c.exercises.forEach((ex, k) => { const lines = wrap(`${k + 1}. ${ex}`, fonts.r, 11, CW - 10); text(lines, fonts.r, 11, 16.5, M + 6); y -= 6; ensure(30); page.drawLine({ start: { x: M + 6, y: y - 14 }, end: { x: M + CW, y: y - 14 }, thickness: 0.4, color: MUTED }); y -= 24; mark(); });
    }
  }
  if (doc.conclusion.trim()) { newPage(); starts.set("Conclusão", contentPages.length - 1); heading("Conclusão", 22, 0); y -= 6; blocks(parseBody(doc.conclusion)); }
  if (doc.references.length) {
    newPage(); starts.set("Referências e créditos", contentPages.length - 1); heading("Referências e créditos", 22, 0); y -= 6;
    for (const r of doc.references) {
      const date = /^\d{4}-\d{2}-\d{2}$/.test(r.accessedAt) ? r.accessedAt.split("-").reverse().join("/") : r.accessedAt;
      text(wrap(`[${r.id}] ${r.name}${r.author ? ` — ${r.author}` : ""}. ${r.url} (consultado em ${date}).${r.usedFor ? ` Uso: ${r.usedFor}.` : ""}${r.license ? ` Licença: ${r.license}.` : ""}`, fonts.r, 10, CW), fonts.r, 10, 14.5);
      y -= 6;
    }
    y -= 8;
    text(wrap(`Capa e diagramação: NINJA PROMAX Product Factory. Conteúdo original de ${doc.author || "NINJA PROMAX"}.`, fonts.i, 9.5, CW), fonts.i, 9.5, 14, M, MUTED);
  }
  if (!contentPages.length) newPage();

  // ── TOC (inserted after the cover; numbering already accounts for it) ──
  const tocPagesList: PDFPage[] = [];
  for (let t = 0; t < tocPages; t++) tocPagesList.push(pdf.insertPage(1 + t, [W, H]));
  const targets: { label: string; ref: PDFRef }[] = [];
  const dest = (ref: PDFRef) => pdf.context.obj([ref, PDFName.of("XYZ"), PDFNull, PDFNull, PDFNull]);
  if (tocPages) {
    let ti = 0; let tp = tocPagesList[0]!; let ty = TOP;
    tp.drawText("Sumário", { x: M, y: ty - 22, size: 22, font: fonts.b, color: INK }); ty -= 70;
    entries.forEach((e, idx) => {
      const key = e.label.match(/^(\d+)\. /) ? `ch-${Number(e.label.split(".")[0]) - 1}` : e.label;
      const contentIdx = starts.get(key) ?? 0;
      const pageNo = contentIdx + pageOffset + 1;
      const targetRef = contentPages[contentIdx]?.ref;
      if (targetRef) targets.push({ label: clean(e.label), ref: targetRef });
      const lines = wrap(e.label, fonts.r, 12, CW - 50);
      if (ty - lines.length * tocLineH < BOTTOM) { ti++; tp = tocPagesList[Math.min(ti, tocPagesList.length - 1)]!; ty = TOP; }
      lines.forEach((l, li) => {
        tp.drawText(l, { x: M, y: ty - 12, size: 12, font: idx >= 0 ? fonts.r : fonts.b, color: INK });
        if (li === lines.length - 1) {
          const n = String(pageNo);
          tp.drawText(n, { x: M + CW - fonts.b.widthOfTextAtSize(n, 12), y: ty - 12, size: 12, font: fonts.b, color: accent });
        }
        ty -= tocLineH;
      });
      if (targetRef) {
        // Clickable TOC line → jumps to the section's first page.
        const annot = pdf.context.register(pdf.context.obj({
          Type: "Annot", Subtype: "Link", Border: [0, 0, 0],
          Rect: [M, ty + 4, M + CW, ty + lines.length * tocLineH + 4],
          Dest: dest(targetRef),
        }));
        tp.node.addAnnot(annot);
      }
    });
  }
  // Bookmarks (PDF outline) — same entries as the TOC.
  if (targets.length) {
    const outlinesRef = pdf.context.nextRef();
    const itemRefs = targets.map(() => pdf.context.nextRef());
    targets.forEach((t, i) => {
      const item = pdf.context.obj({ Title: PDFString.of(t.label), Parent: outlinesRef, Dest: dest(t.ref) });
      if (i > 0) item.set(PDFName.of("Prev"), itemRefs[i - 1]!);
      if (i < targets.length - 1) item.set(PDFName.of("Next"), itemRefs[i + 1]!);
      pdf.context.assign(itemRefs[i]!, item);
    });
    pdf.context.assign(outlinesRef, pdf.context.obj({ Type: "Outlines", First: itemRefs[0]!, Last: itemRefs[itemRefs.length - 1]!, Count: PDFNumber.of(targets.length) }));
    pdf.catalog.set(PDFName.of("Outlines"), outlinesRef);
    pdf.catalog.set(PDFName.of("PageMode"), PDFName.of("UseOutlines"));
  }

  // ── Header and footer on every page after the cover ──
  const all = pdf.getPages();
  const headerTitle = wrap(input.title, fonts.r, 8.5, CW * 0.7)[0] ?? "";
  all.forEach((p, idx) => {
    if (idx === 0) return;
    p.drawText(headerTitle, { x: M, y: H - M + 14, size: 8.5, font: fonts.r, color: MUTED });
    p.drawLine({ start: { x: M, y: H - M + 8 }, end: { x: W - M, y: H - M + 8 }, thickness: 0.4, color: mix(accent, 0.5) });
    const n = String(idx + 1);
    p.drawText(n, { x: W - M - fonts.b.widthOfTextAtSize(n, 9), y: M - 22, size: 9, font: fonts.b, color: accent });
    p.drawText(clean(doc.author || "NINJA PROMAX"), { x: M, y: M - 22, size: 8.5, font: fonts.r, color: MUTED });
  });

  const emptyPages: number[] = [];
  contentPages.forEach((_, i) => { if (!drawnOn.has(i)) emptyPages.push(i + pageOffset + 1); });
  const bytes = await pdf.save();
  return { bytes, stats: { pages: all.length, emptyPages, brokenWords, fontsEmbedded: embedded, illustrations, missingIllustrations } };
}
