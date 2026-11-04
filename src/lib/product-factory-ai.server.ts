// Server-only AI helpers for the Product Factory. The model only writes original text from the
// person's own planning fields and the references they registered; it never receives third-party files.
import { NoObjectGeneratedError, Output, streamText } from "ai";
import { z } from "zod";
import { createGatewayProvider, DEFAULT_AI_MODEL, gatewayErrorMessage } from "@/lib/ai-gateway.server";

export const FACTORY_RULES = `Você é o editor da NINJA PROMAX Product Factory e escreve em português do Brasil (a menos que outro idioma seja pedido).
Regras obrigatórias:
- Escreva conteúdo ORIGINAL. Nunca copie, resuma ou reescreva livros, cursos, PDFs ou textos de terceiros, nem imite a estrutura exclusiva de um produto existente.
- Não invente estatísticas, pesquisas, estudos, especialistas, depoimentos, casos reais, preços, vendas ou resultados.
- Só use números se vierem de uma referência fornecida, e então cite com [n] (n = id da referência). Sem referência, escreva sem números.
- Não prometa resultados (nada de "garantido", "fique rico", "sem esforço"). Seja útil, concreto e direto; evite enrolação e repetição.
- Exemplos devem ser claramente ilustrativos ("por exemplo, imagine…"), nunca apresentados como casos reais.
- Marcação permitida no texto: parágrafos separados por linha em branco, "- " para listas, "> " para quadro de atenção, "|a|b|" para tabelas (mesmo número de colunas em todas as linhas).`;

export async function runFactoryJson<T>(schema: z.ZodType<T>, prompt: string, effort: "low" | "medium" = "low"): Promise<{ ok: true; value: T } | { ok: false; message: string }> {
  try {
    const { provider } = createGatewayProvider();
    const result = streamText({
      model: provider.responses(DEFAULT_AI_MODEL),
      instructions: FACTORY_RULES,
      prompt,
      output: Output.object({ schema }),
      maxRetries: 0,
      providerOptions: { openai: { store: false, forceReasoning: true, reasoningEffort: effort, reasoningSummary: "auto", include: ["reasoning.encrypted_content"] } },
    });
    let raw: unknown;
    try {
      raw = await result.output;
    } catch (error) {
      if (NoObjectGeneratedError.isInstance(error) && error.text) {
        try { raw = JSON.parse(error.text); } catch { raw = null; }
      } else throw error;
    }
    const parsed = schema.safeParse(raw);
    if (!parsed.success) return { ok: false, message: "A IA devolveu um formato inesperado. Tente de novo." };
    return { ok: true, value: parsed.data };
  } catch (error) {
    console.error("[product-factory-ai] gateway failed", error instanceof Error ? error.message : error);
    return { ok: false, message: gatewayErrorMessage(error).replace("diagnósticos", "conteúdos").replace("o diagnóstico", "o conteúdo") };
  }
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
