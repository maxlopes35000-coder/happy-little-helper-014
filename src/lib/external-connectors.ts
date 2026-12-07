import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  parseExternalCheckout,
  readExternalCheckout,
  withExternalCheckout,
  type ExternalCheckout,
  type ExternalPlatformId,
} from "@/services/external-checkout";

type OfferMetadata = Record<string, unknown> | null;

function metadataOf(value: unknown): OfferMetadata {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

export function externalCheckoutErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error ?? "");
  if (/project_required/.test(message)) return "Selecione um projeto antes de salvar.";
  if (/row-level security|permission denied|42501/i.test(message)) return "Sua conta não tem permissão para editar esta oferta.";
  if (/https|domínio|link|endereço|credenciais|longo/i.test(message)) return message;
  return "Não foi possível salvar o link. Tente de novo.";
}

async function readOfferMetadata(projectId: string, offerId: string): Promise<OfferMetadata> {
  const { data, error } = await supabase
    .from("offers" as never)
    .select("metadata" as never)
    .eq("id", offerId)
    .eq("project_id", projectId)
    .single();
  if (error) throw error;
  return metadataOf((data as unknown as { metadata?: unknown } | null)?.metadata);
}

/** Salva o checkout externo da oferta em offers.metadata.externalCheckout. Não mexe no checkout próprio. */
export function useSaveExternalCheckout(projectId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { offerId: string; url: string; platform?: ExternalPlatformId }): Promise<ExternalCheckout> => {
      if (!projectId) throw new Error("project_required");
      const parsed = parseExternalCheckout(input.url);
      if (!parsed.ok) throw new Error(parsed.error);
      const current = await readOfferMetadata(projectId, input.offerId);
      const checkout: ExternalCheckout = {
        url: parsed.url,
        platform: input.platform ?? parsed.platform,
        savedAt: new Date().toISOString(),
      };
      const { error } = await supabase
        .from("offers" as never)
        .update({ metadata: withExternalCheckout(current, checkout) } as never)
        .eq("id", input.offerId)
        .eq("project_id", projectId);
      if (error) throw error;
      return checkout;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["offers", projectId] });
    },
  });
}

/** Remove o checkout externo da oferta, devolvendo o botão de compra ao checkout da plataforma. */
export function useClearExternalCheckout(projectId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (offerId: string): Promise<void> => {
      if (!projectId) throw new Error("project_required");
      const current = await readOfferMetadata(projectId, offerId);
      const { error } = await supabase
        .from("offers" as never)
        .update({ metadata: withExternalCheckout(current, null) } as never)
        .eq("id", offerId)
        .eq("project_id", projectId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["offers", projectId] });
    },
  });
}

export { readExternalCheckout };
