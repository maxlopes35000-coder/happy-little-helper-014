import { EMPTY_TIMELINE, addText, newClip, totalDuration, type Aspect, type EditorAsset, type Timeline } from "./video-timeline";
// PROMAX AI Factory — Fase B (Brain): regras puras do Production Brief e da memória criativa.
export const BRIEF_FIELDS = [
  ["objetivo", "Objetivo da produção", true], ["produto", "Produto anunciado", true], ["publico", "Público-alvo", true],
  ["pais_idioma", "País e idioma", true], ["plataforma", "Plataforma de destino", true], ["formato", "Formato e proporção", true],
  ["duracao", "Duração pretendida", false], ["conceito", "Conceito criativo", true], ["roteiro", "Roteiro", true],
  ["storyboard", "Storyboard", false], ["cenas", "Descrição de cada cena", false], ["personagens", "Personagens", false],
  ["figurinos", "Figurinos", false], ["cenarios", "Cenários", false], ["iluminacao", "Iluminação", false],
  ["paleta", "Paleta de cores", false], ["camera", "Movimentos de câmera", false], ["narracao", "Narração e diálogos", false],
  ["musica", "Música e efeitos sonoros", false], ["legendas", "Legendas", false], ["cta", "Chamada para ação", true],
  ["restricoes", "Restrições visuais", false], ["instrucoes", "Instruções técnicas para o modelo", false],
] as const;
export type BriefKey = (typeof BRIEF_FIELDS)[number][0];
export type BriefFields = Partial<Record<BriefKey, string>>;

export const MEMORY_KINDS = [
  ["personagem", "Personagem"], ["cenario", "Cenário"], ["identidade", "Identidade visual"],
  ["prompt", "Prompt aprovado"], ["roteiro", "Roteiro"], ["preferencia", "Preferência"],
] as const;

// Promessas proibidas (saúde e resultado garantido) — nunca aprovadas sem revisão.
const RISKY = [/\bcura\b/i, /\bcurar\b/i, /garant(e|ia|ido)\s+(de\s+)?(resultado|emagrec|ganho)/i, /100\s*%\s*(garantido|eficaz)/i, /sem\s+efeitos?\s+colaterais/i, /cl[ií]nicamente\s+comprovado/i, /fique\s+rico/i];

export function findRiskyClaims(fields: BriefFields): { field: BriefKey; text: string }[] {
  const out: { field: BriefKey; text: string }[] = [];
  for (const [k] of BRIEF_FIELDS) {
    const v = fields[k] ?? "";
    for (const r of RISKY) { const m = v.match(r); if (m) out.push({ field: k, text: m[0] }); }
  }
  return out;
}

export function briefReadiness(fields: BriefFields) {
  const missing = BRIEF_FIELDS.filter(([k, , req]) => req && !(fields[k] ?? "").trim()).map(([k, l]) => ({ key: k, label: l }));
  const filled = BRIEF_FIELDS.filter(([k]) => (fields[k] ?? "").trim()).length;
  const risky = findRiskyClaims(fields);
  return { missing, risky, filled, total: BRIEF_FIELDS.length, canApprove: missing.length === 0 && risky.length === 0 };
}

export function sanitizeFields(input: unknown): BriefFields {
  const out: BriefFields = {};
  if (!input || typeof input !== "object") return out;
  for (const [k] of BRIEF_FIELDS) {
    const v = (input as Record<string, unknown>)[k];
    if (typeof v === "string" && v.trim()) out[k] = v.slice(0, 4000);
  }
  return out;
}

// Pré-preenche só com o que o produto realmente tem cadastrado — nada inventado.
export function prefillFromProduct(p: { name: string; description: string | null }): BriefFields {
  const f: BriefFields = { produto: p.name };
  if (p.description?.trim()) f.produto = `${p.name} — ${p.description.trim()}`.slice(0, 4000);
  return f;
}

// ───────── PROMAX Image (Fase C) ─────────
export const IMAGE_MODEL_LABEL = "@cf/black-forest-labs/flux-1-schnell"; // igual ao usado em /api/creator/image (Cloudflare, grátis)
export const IMAGE_ASPECTS = ["1:1", "4:5", "9:16", "16:9"] as const;
export const IMAGE_PURPOSES = [
  ["anuncio", "Criativo de anúncio", "imagem publicitária para anúncio"],
  ["produto", "Imagem de produto", "foto de produto em estúdio, fundo limpo"],
  ["capa", "Capa de infoproduto", "capa de infoproduto (e-book/curso), composição vertical com espaço livre para título"],
  ["pagina", "Imagem para página de vendas", "imagem de destaque para página de vendas, espaço livre para texto"],
  ["personagem", "Personagem ou cenário", "personagem/cenário de referência, corpo inteiro, luz neutra"],
  ["social", "Post para redes sociais", "imagem para post de rede social"],
  ["livre", "Livre", ""],
] as const;
export type MemoryRef = { kind: string; name: string; details: string };

const clip = (s: string | undefined, n: number) => (s ?? "").replace(/\s+/g, " ").trim().slice(0, n);

/** Monta o prompt só com o que está no brief e na memória — sem inventar benefícios. */
export function buildImagePrompt(o: { purpose: string; brief?: BriefFields | undefined; memory?: MemoryRef[] | undefined; extra?: string | undefined; country?: string | undefined; aspect?: string | undefined }): string {
  const p = IMAGE_PURPOSES.find((x) => x[0] === o.purpose)?.[2] ?? "";
  const b = o.brief ?? {};
  const parts = [
    p && `Tipo: ${p}.`,
    clip(o.extra, 600) && `Pedido: ${clip(o.extra, 600)}.`,
    b.produto && `Produto: ${clip(b.produto, 200)}.`,
    b.publico && `Público: ${clip(b.publico, 160)}.`,
    b.conceito && `Conceito: ${clip(b.conceito, 240)}.`,
    b.cenarios && `Cenário: ${clip(b.cenarios, 200)}.`,
    b.personagens && `Personagens: ${clip(b.personagens, 200)}.`,
    b.iluminacao && `Iluminação: ${clip(b.iluminacao, 120)}.`,
    b.paleta && `Paleta: ${clip(b.paleta, 120)}.`,
    ...(o.memory ?? []).slice(0, 4).map((m) => `Manter ${m.kind} "${clip(m.name, 60)}": ${clip(m.details, 240)}.`),
    o.country && `Adaptar pessoas, ambiente e referências culturais para ${clip(o.country, 40)}.`,
    o.aspect && `Composição pensada para proporção ${o.aspect}.`,
    b.restricoes && `Evitar: ${clip(b.restricoes, 200)}.`,
    "Sem texto escrito na imagem, sem logotipos de marcas, sem pessoas reais conhecidas.",
  ].filter(Boolean);
  return parts.join(" ").slice(0, 2000);
}

/** Bloqueia gerar imagem com promessa sem prova no pedido. */
export function imagePromptProblem(prompt: string): string | null {
  if (prompt.trim().length < 3) return "Descreva a imagem.";
  const r = findRiskyClaims({ roteiro: prompt });
  return r.length ? `Tire a promessa “${r[0]!.text}” antes de gerar.` : null;
}

// ───────── PROMAX Studio (Fase D): brief + imagens → projeto no editor existente ─────────

export const STUDIO_FORMATS = [
  ["tiktok", "TikTok", "9:16", 60], ["reels", "Instagram Reels", "9:16", 90], ["stories", "Instagram Stories", "9:16", 15],
  ["shorts", "YouTube Shorts", "9:16", 60], ["youtube", "YouTube horizontal", "16:9", 600],
  ["meta", "Anúncio Meta (feed)", "4:5", 60], ["google", "Anúncio Google (vídeo)", "16:9", 60],
] as const;
export type StudioFormat = (typeof STUDIO_FORMATS)[number][0];

/** Linhas do roteiro viram textos na tela; a chamada para ação fecha o vídeo. Nada é inventado. */
export function briefToTimeline(fields: BriefFields, images: EditorAsset[], format: StudioFormat, makeId: () => string): { timeline: Timeline; aspect: Aspect; warnings: string[] } {
  const f = STUDIO_FORMATS.find((x) => x[0] === format) ?? STUDIO_FORMATS[0];
  const aspect = f[2] as Aspect; const maxSec = f[3]; const warnings: string[] = [];
  let t: Timeline = { ...EMPTY_TIMELINE, clips: [], texts: [], audio: [] };
  for (const img of images.filter((i) => i.kind === "image")) {
    if (totalDuration(t) + 3 > maxSec) { warnings.push(`Algumas imagens ficaram de fora: ${f[1]} aceita até ${maxSec}s.`); break; }
    t = { ...t, clips: [...t.clips, newClip(makeId(), img)] };
  }
  if (!t.clips.length) warnings.push("Nenhuma imagem: adicione imagens no editor antes de exportar.");
  const lines = (fields.roteiro ?? "").split(/\n+|(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean).slice(0, Math.max(1, t.clips.length));
  lines.forEach((line, i) => { t = addText(t, makeId(), line.slice(0, 120), i * 3, "legenda", 3); });
  if (fields.cta?.trim()) { const end = totalDuration(t); t = addText(t, makeId(), fields.cta.trim().slice(0, 80), t.clips.length ? Math.max(0, end - 2.5) : end, "destaque", 2.5); }
  else warnings.push("Sem chamada para ação no brief.");
  return { timeline: t, aspect, warnings };
}
