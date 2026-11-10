// Server-only AI helpers for the Product Factory. The model only writes original text from the
// person's own planning fields and the references they registered; it never receives third-party files.
import { z } from "zod";
import { runFreeJson } from "@/lib/free-ai.server";

export const FACTORY_RULES = `Você é o editor da NINJA PROMAX Product Factory e escreve em português do Brasil (a menos que outro idioma seja pedido).
Regras obrigatórias:
- Escreva conteúdo ORIGINAL. Nunca copie, resuma ou reescreva livros, cursos, PDFs ou textos de terceiros, nem imite a estrutura exclusiva de um produto existente.
- Não invente estatísticas, pesquisas, estudos, especialistas, depoimentos, casos reais, preços, vendas ou resultados.
- Só use números se vierem de uma referência fornecida, e então cite com [n] (n = id da referência). Sem referência, escreva sem números.
- Não prometa resultados (nada de "garantido", "fique rico", "sem esforço"). Seja útil, concreto e direto; evite enrolação e repetição.
- Exemplos devem ser claramente ilustrativos ("por exemplo, imagine…"), nunca apresentados como casos reais.
- Marcação permitida no texto: parágrafos separados por linha em branco, "- " para listas, "> " para quadro de atenção, "|a|b|" para tabelas (mesmo número de colunas em todas as linhas).`;

export async function runFactoryJson<T>(schema: z.ZodType<T>, prompt: string, _effort: "low" | "medium" = "low"): Promise<{ ok: true; value: T } | { ok: false; message: string }> {
  const res = await runFreeJson(schema, { task: "conteudo", privacy: "privado", system: FACTORY_RULES, prompt });
  return res.ok ? { ok: true, value: res.value } : res;
}

export const OutlineSchema = z.object({
  subtitle: z.string(),
  audience: z.string(),
  problem: z.string(),
  transformation: z.string(),
  chapters: z.array(z.object({ title: z.string(), objective: z.string(), sections: z.array(z.string()) })),
});

export const ChapterSchema = z.object({
  sections: z.array(z.object({ heading: z.string(), body: z.string() })),
  exercises: z.array(z.string()),
});

export const TextSchema = z.object({ text: z.string() });

export const AudienceSchema = z.object({
  buyer: z.string(),
  problem: z.string(),
  transformation: z.string(),
  objections: z.array(z.string()),
  questions: z.array(z.string()),
  benefits: z.array(z.string()),
  language: z.string(),
});

export const IdeasSchema = z.object({
  ideas: z.array(z.object({ title: z.string(), product_type: z.string(), audience: z.string(), problem: z.string(), why: z.string(), differentiation: z.string() })),
});

export const OfferSchema = z.object({
  name: z.string(),
  subtitle: z.string(),
  positioning: z.string(),
  valueProp: z.string(),
  description: z.string(),
  audience: z.string(),
  benefits: z.array(z.object({ text: z.string(), chapter: z.number() })),
  priceNote: z.string(),
  bonuses: z.array(z.string()),
  faq: z.array(z.object({ q: z.string(), a: z.string() })),
  salesPage: z.string(),
  adTexts: z.array(z.string()),
  videoScripts: z.array(z.string()),
  emails: z.array(z.object({ subject: z.string(), body: z.string() })),
  affiliateKit: z.string(),
});
