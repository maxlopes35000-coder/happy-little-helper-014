/** A24 · Criativos por gancho (puro). Textos vêm só das palavras da oferta (modo MOLDE); nada de número, depoimento ou escassez inventados. */
import type { Blocks } from "./offer-plan";
import { hasFakeClaim } from "./offer-plan";

export type HookId = "objecao" | "dor_voz" | "beneficio" | "mecanismo" | "data" | "prova_real" | "demonstracao";
export type Angle = { kind: "dor" | "desejo" | "objecao" | "frase"; text: string; origin: string };
export type HookDef = { id: HookId; label: string; example: string; needs: (b: Blocks, ctx: { date?: string | undefined }) => string | null };
const txt = (v?: string) => (v ?? "").trim();
export const HOOKS: HookDef[] = [
  { id: "objecao", label: "Objeção como título", example: "Medo de…? / Ainda sofre com…?", needs: b => txt(b.avatar?.data.objecao) || (b.linguagem?.data.itens ?? []).some(i => i.tipo === "objecao") ? null : "Preencha a objeção principal na oferta." },
  { id: "dor_voz", label: "Dor na voz do público", example: "Frase real de quem sente a dor", needs: b => (b.linguagem?.data.itens ?? []).length ? null : "Cole frases reais do público na oferta (Linguagem do público)." },
  { id: "beneficio", label: "Benefício direto", example: "O desejo do público em uma frase", needs: b => txt(b.avatar?.data.desejo) ? null : "Preencha o maior desejo do avatar." },
  { id: "mecanismo", label: "Mecanismo único", example: "O que é diferente na sua oferta", needs: b => txt(b.mecanismo?.data.nome) ? null : "Dê um nome ao mecanismo único." },
  { id: "data", label: "Data sazonal", example: "Faltam X dias para…", needs: (_b, c) => c.date ? null : "Escolha uma data sazonal." },
  { id: "prova_real", label: "Prova real", example: "Depoimento ou resultado verdadeiro", needs: b => (b.prova?.data.itens ?? []).some(i => /depoimento|print|resultado/i.test(i)) && b.prova?.seal === "MANUAL" ? null : "Você ainda não anexou prova real." },
  { id: "demonstracao", label: "Demonstração do produto", example: "Mostre páginas do material", needs: () => null },
];
export function hookAvailability(b: Blocks, ctx: { date?: string | undefined } = {}) { return HOOKS.map(h => ({ ...h, reason: h.needs(b, ctx) })); }

export function offerAngles(b: Blocks): Angle[] {
  const out: Angle[] = [];
  for (const d of b.dores?.data.itens ?? []) if (txt(d)) out.push({ kind: "dor", text: d, origin: "Oferta · dores" });
  if (txt(b.avatar?.data.dor)) out.push({ kind: "dor", text: b.avatar!.data.dor, origin: "Oferta · avatar" });
  if (txt(b.avatar?.data.desejo)) out.push({ kind: "desejo", text: b.avatar!.data.desejo, origin: "Oferta · avatar" });
  if (txt(b.avatar?.data.objecao)) out.push({ kind: "objecao", text: b.avatar!.data.objecao, origin: "Oferta · avatar" });
  for (const l of b.linguagem?.data.itens ?? []) out.push({ kind: "frase", text: l.frase, origin: l.origem || "Linguagem do público" });
  return out;
}

export const FORMATS = { "1:1": [1080, 1080], "4:5": [1080, 1350], "9:16": [1080, 1920] } as const;
export type Format = keyof typeof FORMATS;
const short = (t: string, n = 7) => t.replace(/[.!?;:]+$/, "").split(/\s+/).slice(0, n).join(" ");
/** Headline até 7 palavras, montada só com o texto do ângulo. */
export function hookHeadline(h: HookId, a: Angle, ctx: { offer: string; mechanism?: string | undefined; date?: string | undefined; daysLeft?: number | undefined }): string {
  const t = short(a.text, 6);
  switch (h) {
    case "objecao": return short(`${/\?$/.test(a.text) ? t : `Medo de ${t.charAt(0).toLowerCase()}${t.slice(1)}`}?`);
    case "dor_voz": return short(`"${t}"`);
    case "beneficio": return short(t);
    case "mecanismo": return short(`${ctx.mechanism ?? ctx.offer}: ${t}`);
    case "data": return short(ctx.daysLeft !== undefined && ctx.daysLeft >= 0 ? `Faltam ${ctx.daysLeft} dias: ${ctx.date}` : `${ctx.date}: ${t}`);
    case "prova_real": return short(t);
    case "demonstracao": return short(`Veja por dentro: ${ctx.offer}`);
  }
}
export type AdCopy = { primary: string; title: string; description: string; cta: string };
export function adCopies(h: HookId, a: Angle, offer: string, goal: "venda" | "quiz" | "contato"): AdCopy[] {
  const cta = goal === "venda" ? "Comprar agora" : goal === "quiz" ? "Fazer o quiz" : "Quero saber mais";
  const head = hookHeadline(h, a, { offer });
  return [
    { primary: `${a.text}\n\nConheça ${offer}.`, title: head, description: offer, cta },
    { primary: `Se isso é com você: "${a.text}". ${offer} foi pensado para esse momento.`, title: offer, description: head, cta },
    { primary: `${head}\n${offer} — veja o que vem dentro.`, title: head, description: "Veja o conteúdo antes de decidir.", cta },
  ];
}

const AD_BLOCK: [RegExp, string][] = [
  [/(ganhe|fature|lucre|renda extra|fique rico|r\$\s?\d+.{0,20}(por dia|por m[eê]s|semana))/i, "Promessa de ganho financeiro"],
  [/(cura|emagre[cç]a \d|perca \d+\s?kg|diagn[oó]stico|rem[eé]dio)/i, "Promessa de saúde ou corpo"],
  [/(voc[eê] est[aá] (acima do peso|endividad|deprimid|sozinh))/i, "Afirma característica pessoal do leitor (regra das plataformas)"],
  [/\b(disney|marvel|pok[eé]mon|barbie|minecraft|peppa|frozen|mickey|hello kitty|bluey)\b/i, "Marca ou personagem conhecido"],
];
/** PORTEIRO DE ANÚNCIOS: bloqueia o que costuma reprovar anúncio ou é desonesto. Não garante aprovação da plataforma. */
export function adGatekeeper(text: string): string[] {
  const out = AD_BLOCK.filter(([r]) => r.test(text)).map(([, m]) => m);
  if (hasFakeClaim(text)) out.push("Depoimento, número de vendas ou escassez não comprovados");
  return out;
}

export type Results = { impressions: number; clicks: number; sales: number; spendCents: number };
export type ScoreRow = { hook: HookId; creatives: number; impressions: number; clicks: number; sales: number; spendCents: number; ctrPct: number | null; cpaCents: number | null };
export const MIN_IMPRESSIONS = 1000;
/** PLACAR: só criativos com resultado digitado (MANUAL) ou conectado (OBSERVADO). Vencedor só com amostra mínima em todos os ganchos comparados. */
export function scoreboard(rows: { hook: HookId; results: Results | null }[]): { rows: ScoreRow[]; winner: HookId | null; note: string } {
  const m = new Map<HookId, ScoreRow>();
  for (const r of rows) { if (!r.results) continue; const s = m.get(r.hook) ?? { hook: r.hook, creatives: 0, impressions: 0, clicks: 0, sales: 0, spendCents: 0, ctrPct: null, cpaCents: null };
    s.creatives++; s.impressions += r.results.impressions; s.clicks += r.results.clicks; s.sales += r.results.sales; s.spendCents += r.results.spendCents; m.set(r.hook, s); }
  const list = [...m.values()].map(s => ({ ...s, ctrPct: s.impressions > 0 ? Math.round(s.clicks / s.impressions * 10000) / 100 : null, cpaCents: s.sales > 0 ? Math.round(s.spendCents / s.sales) : null }));
  if (list.length < 2) return { rows: list, winner: null, note: "Precisa de resultados de pelo menos 2 ganchos para comparar." };
  if (list.some(s => s.impressions < MIN_IMPRESSIONS)) return { rows: list, winner: null, note: `Amostra pequena: cada gancho precisa de ${MIN_IMPRESSIONS} impressões.` };
  const bySales = list.every(s => s.cpaCents !== null);
  const best = [...list].sort((a, b) => bySales ? a.cpaCents! - b.cpaCents! : (b.ctrPct ?? 0) - (a.ctrPct ?? 0))[0]!;
  return { rows: list, winner: best.hook, note: bySales ? "Vencedor pelo menor custo por venda." : "Vencedor pela taxa de cliques (ainda sem vendas em todos)." };
}
