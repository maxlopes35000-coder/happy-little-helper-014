import { emptyKit, type KitDoc } from "./deliverable-kit";
import type { Blocks } from "./offer-plan";
import { z } from "zod";
import { hasFakeClaim } from "./offer-plan";

/** Draft content is copied from the selected offer, not fabricated product material. */
export function draftKitFromOffer(name: string, blocks: Blocks): KitDoc {
  const kit = emptyKit(`Kit — ${name}`);
  kit.audience = (blocks.avatar?.data.ocupacao ?? "").slice(0, 120);
  const explanation = blocks.mecanismo?.data.explicacao?.trim();
  if (explanation) kit.pieces.push({
    id: "principal", title: name.slice(0, 80),
    pages: [{ kind: "text", title: "Rascunho do conteúdo — revisar", body: explanation.slice(0, 4000) }],
  });
  return kit;
}

/** AI writes a small original guide, not measured claims or unverified activities. */
export const KitSuggestion = z.object({
  title: z.string().trim().min(2).max(80),
  pages: z.array(z.object({ title: z.string().trim().min(2).max(80), body: z.string().trim().min(20).max(3000) }).strict()).min(1).max(4),
}).strict();
export type KitSuggestionDoc = z.infer<typeof KitSuggestion>;
export function validateKitSuggestion(input: unknown): KitSuggestionDoc | null {
  const parsed = KitSuggestion.safeParse(input);
  if (!parsed.success) return null;
  const text = [parsed.data.title, ...parsed.data.pages.flatMap(p => [p.title, p.body])].join(" ");
  if (hasFakeClaim(text) || /\b(disney|marvel|pok[eé]mon|barbie|minecraft|peppa|mickey)\b/i.test(text)) return null;
  return parsed.data;
}

export function appendKitSuggestion(kit: KitDoc, suggestion: KitSuggestionDoc, source: { provider: string; planId: string; pieceId: string }): KitDoc {
  const checked = validateKitSuggestion(suggestion);
  if (!checked || kit.pieces.length >= 12) throw new Error("Sugestão inválida ou limite de peças atingido.");
  return { ...kit, pieces: [...kit.pieces, {
    id: source.pieceId, title: checked.title,
    pages: checked.pages.map(p => ({ kind: "text" as const, title: p.title,
      body: `HIPÓTESE DA IA — revisar. Fonte: ${source.provider}; oferta ${source.planId}.\n\n${p.body}` })),
  }] };
}