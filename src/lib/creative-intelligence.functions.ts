import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { SalesDocument } from "@/services/sales-page-agent";
import { gatekeeper } from "@/services/offer-to-page";

/**
 * Modo A — Salva rascunho privado de página de vendas a partir da Engenharia de Páginas.
 * Verifica can_write_project no servidor; nunca publica automaticamente.
 */
export const createDraftSalesPageFromBlueprint = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) =>
    z
      .object({
        projectId: z.string().uuid(),
        productId: z.string().uuid().nullable().optional(),
        requestId: z.string().min(8).max(80),
        document: SalesDocument,
      })
      .parse(raw),
  )
  .handler(
    async ({
      data,
      context,
    }): Promise<
      | { status: "ok"; pageId: string; block: string[]; warn: string[] }
      | { status: "forbidden" | "error"; message: string }
    > => {
      const sb = context.supabase;
      const { data: canWrite, error: permErr } = await sb.rpc("can_write_project", {
        _project: data.projectId,
      });
      if (permErr || !canWrite) {
        return { status: "forbidden", message: "Seu papel neste projeto não permite criar páginas." };
      }

      const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
      const claimed = await admin.rpc("sales_page_claim", {
        _project: data.projectId,
        _user: context.userId,
        _message: `creative-engine:${data.requestId}`,
        _intent: "create",
      });
      const claim = (claimed.data ?? {}) as { id?: string; blocked?: string };
      if (claimed.error || claim.blocked || !claim.id) {
        return {
          status: "error",
          message:
            claim.blocked === "limit"
              ? "Limite diário de 20 operações de página atingido."
              : "Já existe uma operação de página em andamento; aguarde alguns segundos.",
        };
      }

      const { getServerPublicSiteOrigin } = await import("@/config/public-site-url");
      const defaultOrigin = getServerPublicSiteOrigin();
      const { data: pageId, error } = await admin.rpc("sales_page_save", {
        _operation: claim.id,
        _page: null as unknown as string,
        _expected: 0,
        _product: (data.productId ?? null) as unknown as string,
        _origin: defaultOrigin,
        _document: data.document as unknown as never,
        _provider: "creative-offer-engine",
      });

      await admin
        .from("sales_page_operations")
        .update({
          status: error ? "failed" : "done",
          page_id: pageId ?? null,
          result: { text: error ? "falhou" : "rascunho criado pela inteligência criativa" },
        })
        .eq("id", claim.id);

      if (error || !pageId) {
        console.error("[creative-intelligence] sales_page_save failed", error?.message);
        return { status: "error", message: "Não foi possível salvar o rascunho da página." };
      }

      const check = gatekeeper(data.document);
      return { status: "ok", pageId, block: check.block, warn: check.warn };
    },
  );