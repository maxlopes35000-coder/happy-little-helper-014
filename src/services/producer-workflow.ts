import { emptyKit, type KitDoc } from "./deliverable-kit";
import type { Blocks } from "./offer-plan";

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