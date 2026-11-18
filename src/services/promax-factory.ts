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
