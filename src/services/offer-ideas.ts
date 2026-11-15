// A19 · Ideias de oferta sazonais: pure rules (validation, duplicates, taste profile, template "molde" mode).
import { z } from "zod";

export const AUDIENCES = ["cliente_final", "profissional", "misto"] as const;
export type AudienceType = (typeof AUDIENCES)[number];
export const DEFAULT_PRICE = { min: 990, max: 6700 }; // R$ 9,90 – R$ 67,00 (ESTIMADO, editável)
export const DISCARD_REASONS = ["preço", "nicho fraco", "ângulo batido", "já tenho", "difícil de produzir", "saturado", "outro"];
export const UP_REASONS = ["preço bom", "ângulo forte", "fácil de produzir", "nicho bom"];
export const DOWN_REASONS = ["preço fora", "ideia genérica", "difícil de produzir", "público errado"];

export const aiIdeaSchema = z.object({
  ideias: z.array(z.object({
    titulo: z.string().min(4).max(120), data_key: z.string().min(2).max(60), publico: z.string().min(3).max(160),
    tipo_publico: z.enum(AUDIENCES), promessa_curta: z.string().min(4).max(200), formato_entrega: z.string().min(3).max(80),
    faixa_preco_min: z.number().min(1).max(1000), faixa_preco_max: z.number().min(1).max(1000), por_que_agora: z.string().min(4).max(240),
    saturacao: z.enum(["baixa", "media", "alta"]), tags: z.array(z.string().max(40)).max(6).default([]),
  })).min(1).max(20),
});
export type AiIdea = z.infer<typeof aiIdeaSchema>["ideias"][number];

const BANNED = /(renda garantida|ganhe dinheiro|fique rico|cura|curar|emagre[çc]a \d|garantid[oa]|disney|marvel|barbie|pok[eé]mon|harry potter)/i;
export const normalizeTitle = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2).sort().join(" ");
function similar(a: string, b: string) {
  const A = new Set(normalizeTitle(a).split(" ")), B = new Set(normalizeTitle(b).split(" "));
  if (!A.size || !B.size) return false;
  const inter = [...A].filter((x) => B.has(x)).length;
  return inter / Math.min(A.size, B.size) >= 0.8;
}

/** Keeps only ideas for allowed dates, without banned claims, with sane prices, and not similar to existing titles. */
export function filterIdeas(ideas: AiIdea[], allowedKeys: string[], existingTitles: string[], price = DEFAULT_PRICE) {
  const kept: AiIdea[] = []; let duplicates = 0, rejected = 0;
  const seen = [...existingTitles];
  for (const i of ideas) {
    if (!allowedKeys.includes(i.data_key) || BANNED.test(`${i.titulo} ${i.promessa_curta}`)) { rejected++; continue; }
    if (seen.some((t) => similar(t, i.titulo))) { duplicates++; continue; }
    const min = Math.max(price.min, Math.round(Math.min(i.faixa_preco_min, i.faixa_preco_max) * 100));
    const max = Math.min(price.max, Math.round(Math.max(i.faixa_preco_min, i.faixa_preco_max) * 100));
    kept.push({ ...i, faixa_preco_min: Math.min(min, max) / 100, faixa_preco_max: Math.max(min, max) / 100 });
    seen.push(i.titulo);
  }
  return { kept, duplicates, rejected };
}

/** MOLDE mode (no AI): fixed templates date × format × audience. */
const FORMATS = ["Kit imprimível", "Checklist", "Planilha", "Pack de modelos", "E-book curto", "Roteiros prontos"];
export function moldIdeas(dates: { key: string; name: string }[], qty: number, audience: AudienceType, existing: string[]): AiIdea[] {
  const out: AiIdea[] = [];
  for (let n = 0; out.length < qty && n < dates.length * FORMATS.length; n++) {
    const d = dates[n % dates.length]!, f = FORMATS[Math.floor(n / dates.length) % FORMATS.length]!;
    const titulo = `${f} de ${d.name}${audience === "profissional" ? " para pequenos negócios" : ""}`;
    if ([...existing, ...out.map((o) => o.titulo)].some((t) => similar(t, titulo))) continue;
    out.push({ titulo, data_key: d.key, publico: audience === "profissional" ? "Pequenos negócios que vendem na data" : "Quem vai comemorar a data", tipo_publico: audience,
      promessa_curta: `Material pronto para aproveitar ${d.name} sem perder tempo.`, formato_entrega: f, faixa_preco_min: 9.9, faixa_preco_max: 27, por_que_agora: `Ligado diretamente a ${d.name}.`, saturacao: "media", tags: [f.toLowerCase()] });
  }
  return out;
}

// ---- Perfil de gosto (explicável, sem treinar modelo) ----
export type FeedbackKind = "ok" | "nao_ok" | "up" | "down" | "undo";
export type IdeaForTaste = { id: string; status: string; quality: number | null; tags: string[]; audience_type: string; delivery_format: string; date_key: string; price_max_cents: number };
export const MIN_SAMPLES = 5;
export function ideaLabels(i: Omit<IdeaForTaste, "id" | "status" | "quality">): string[] {
  const band = i.price_max_cents <= 2000 ? "até R$ 20" : i.price_max_cents <= 4000 ? "R$ 20–40" : "acima de R$ 40";
  return [`público:${i.audience_type}`, `formato:${i.delivery_format.toLowerCase()}`, `data:${i.date_key}`, `preço:${band}`, ...i.tags.map((t) => `tag:${t.toLowerCase()}`)];
}
export type TasteEntry = { label: string; positive: number; total: number; score: number; active: boolean };
/** score = (pos+1)/(total+2); OK/NÃO OK weigh 2, 👍/👎 weigh 1; influences only with ≥5 samples. Uses the current state of each idea (last vote wins). */
export function tasteProfile(ideas: IdeaForTaste[], forgotten: string[] = []): TasteEntry[] {
  const acc = new Map<string, { p: number; t: number }>();
  for (const i of ideas) {
    let p = 0, t = 0;
    if (i.status === "aprovada" || ["em_producao", "em_teste", "escalando"].includes(i.status)) { p += 2; t += 2; }
    if (i.status === "descartada") t += 2;
    if (i.quality === 1) { p += 1; t += 1; } else if (i.quality === -1) t += 1;
    if (!t) continue;
    for (const l of ideaLabels(i)) { if (forgotten.includes(l)) continue; const a = acc.get(l) ?? { p: 0, t: 0 }; a.p += p; a.t += t; acc.set(l, a); }
  }
  return [...acc].map(([label, a]) => ({ label, positive: a.p, total: a.t, score: (a.p + 1) / (a.t + 2), active: a.t >= MIN_SAMPLES })).sort((x, y) => y.total - x.total);
}
export function likeChance(i: Omit<IdeaForTaste, "id" | "status" | "quality">, profile: TasteEntry[]): { score: number; because: string | null } {
  const act = profile.filter((p) => p.active); const labels = ideaLabels(i);
  const hits = act.filter((p) => labels.includes(p.label));
  if (!hits.length) return { score: 0.5, because: null };
  const best = [...hits].sort((a, b) => b.score - a.score)[0]!;
  return { score: hits.reduce((s, h) => s + h.score, 0) / hits.length, because: best.score > 0.6 ? (best.label.split(":")[1] ?? null) : null };
}
export function tastePromptLines(profile: TasteEntry[]): string {
  const act = profile.filter((p) => p.active);
  const likes = act.filter((p) => p.score > 0.6).slice(0, 5).map((p) => p.label), avoid = act.filter((p) => p.score < 0.4).slice(0, 5).map((p) => p.label);
  if (!likes.length && !avoid.length) return "";
  return `Preferências do dono (só inclinam a escolha, não mudam as regras): costuma gostar de ${likes.join(", ") || "—"}; costuma evitar ${avoid.join(", ") || "—"}.`;
}
export const FUNNEL = [
  { id: "nova", label: "Ideias aguardando" }, { id: "aprovada", label: "Aprovadas" }, { id: "em_producao", label: "Em produção" }, { id: "em_teste", label: "Em teste" }, { id: "escalando", label: "Escalando (MANUAL)" },
] as const;
