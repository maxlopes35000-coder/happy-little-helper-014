// A20 · Oferta: block schemas and honesty rules (pure). AI output is always HIPÓTESE until the owner edits (then MANUAL).
import { z } from "zod";

export type Seal = "HIPOTESE_IA" | "MANUAL" | "OBSERVADO" | "VAZIO";
export const BLOCK_IDS = ["avatar", "mecanismo", "crenca", "prova", "dores", "preco", "bumps", "upsell"] as const;
export type BlockId = (typeof BLOCK_IDS)[number];
export const BLOCK_LABEL: Record<BlockId | "linguagem", string> = { avatar: "Avatar do comprador", mecanismo: "Mecanismo único", crenca: "Crença de mercado aproveitada", prova: "Estratégia de prova", dores: "Dores exploradas", preco: "Preço e garantia", bumps: "Order bumps", upsell: "Upsell pós-compra", linguagem: "Linguagem do público" };
export const GUARANTEE_NOTICE = "Garantia mínima de 7 dias costuma ser exigida pelas plataformas de checkout e pelo direito de arrependimento em compra online no Brasil [CONFIRMAR com o checkout e com seu contador].";
export const PROOF_SCRIPT = "Roteiro para pedir depoimento a quem comprar: 1) O que você queria resolver? 2) Como usou o material? 3) O que mudou depois? 4) Posso mostrar sua resposta na página (com seu primeiro nome)?";

const s = (max: number) => z.string().max(max).default("");
export const blockSchemas = {
  avatar: z.object({ idade: s(40), renda: s(60), ocupacao: s(120), comportamento: s(300), gatilho: s(300), dor: s(300), desejo: s(300), objecao: s(300), canais: s(200) }),
  mecanismo: z.object({ nome: s(80), explicacao: s(400) }),
  crenca: z.object({ texto: s(300), link: s(300) }),
  prova: z.object({ itens: z.array(z.string().max(200)).max(8).default([]) }),
  dores: z.object({ itens: z.array(z.string().max(200)).max(7).default([]) }),
  preco: z.object({ justificativa: s(300), garantia_dias: z.union([z.literal(0), z.literal(7), z.literal(15), z.literal(30)]).default(7), garantia_texto: s(400), reembolso: s(300) }),
  bumps: z.object({ itens: z.array(z.object({ nome: s(80), descricao: s(240) })).max(3).default([]) }),
  upsell: z.object({ nome: s(80), descricao: s(240) }),
} satisfies Record<BlockId, z.ZodTypeAny>;
export type Blocks = { [K in BlockId]?: { seal: Seal; data: z.infer<(typeof blockSchemas)[K]> } } & { linguagem?: { seal: Seal; data: { itens: LanguageItem[] } }; referencia?: { link: string; capturado_em: string; observado: string; modelar: string; nao_copio: string } };
export type LanguageItem = { frase: string; tipo: "expressao" | "medo" | "desejo" | "objecao"; origem: string; data: string };

export const fullOfferSchema = z.object(Object.fromEntries(BLOCK_IDS.map((k) => [k, blockSchemas[k]])) as { [K in BlockId]: (typeof blockSchemas)[K] });

/** Proof must allow real items only; the AI never writes testimonials, sales counts or scarcity. */
const FAKE = /(depoimento|testemunh|\b\d+[\s.]*(mil )?(alunos|clientes|vendas|compradores|vendidos)\b|últimas? vagas|restam \d|só hoje|oferta acaba|esgotando|garantia de resultado|cientificamente|método científico|segredo)/i;
export const hasFakeClaim = (t: string) => FAKE.test(t);
export function scrubBlock<K extends BlockId>(id: K, data: z.infer<(typeof blockSchemas)[K]>): z.infer<(typeof blockSchemas)[K]> {
  const clean = (v: unknown): unknown => typeof v === "string" ? (hasFakeClaim(v) ? "" : v) : Array.isArray(v) ? v.map(clean).filter((x) => x !== "" && x !== null) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)])) : v;
  const out = clean(data) as z.infer<(typeof blockSchemas)[K]>;
  if (id === "prova") return { itens: ["Demonstração do produto (páginas de amostra)", "Garantia definida por você"] } as never; // only proof that exists by construction
  return out;
}
/** Empty plan for MOLDE mode: fields empty for the owner to fill, never invented text. */
export function emptyBlocks(): Blocks {
  const b: Blocks = {};
  for (const k of BLOCK_IDS) (b as Record<string, unknown>)[k] = { seal: "VAZIO", data: blockSchemas[k].parse({}) };
  b.prova = { seal: "MANUAL", data: { itens: [] } };
  b.linguagem = { seal: "VAZIO", data: { itens: [] } };
  return b;
}
export const STATUSES = [["rascunho", "Rascunho"], ["aprovada", "Aprovada"], ["em_producao", "Em produção"], ["em_teste", "Em teste"], ["escalando", "Escalando"], ["pausada", "Pausada"], ["encerrada", "Encerrada"]] as const;
/** Offer status → idea funnel stage (A19). */
export const IDEA_STAGE: Record<string, string | null> = { rascunho: "aprovada", aprovada: "aprovada", em_producao: "em_producao", em_teste: "em_teste", escalando: "escalando", pausada: null, encerrada: null };
export const languageSchema = z.object({ itens: z.array(z.object({ frase: z.string().min(2).max(160), tipo: z.enum(["expressao", "medo", "desejo", "objecao"]) })).max(30) });
/** Keeps only phrases that literally appear in the pasted text (the AI may not invent the audience's words). */
export function groundedPhrases(items: { frase: string; tipo: LanguageItem["tipo"] }[], source: string, origem: string, date: string): LanguageItem[] {
  const norm = (x: string) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
  const src = norm(source);
  return items.filter((i) => src.includes(norm(i.frase))).map((i) => ({ ...i, origem, data: date }));
}
