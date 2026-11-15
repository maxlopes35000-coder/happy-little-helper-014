import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { KitDocument } from "@/services/deliverable-kit";

/** A23 · salva o kit da oferta; o contrato e a leitura humana são sempre recalculados do documento (nunca guardados). */
export const saveDeliverableKit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ planId: z.string().uuid(), document: KitDocument, expectedVersion: z.number().int().min(0) }).parse(i))
  .handler(async ({ data, context }): Promise<{ status: "ok"; version: number } | { status: "forbidden" | "conflict" | "error"; message: string }> => {
    const sb = context.supabase;
    const { data: plan } = await sb.from("offer_plans").select("id, project_id").eq("id", data.planId).maybeSingle();
    if (!plan) return { status: "error", message: "Oferta não encontrada." };
    const { data: can } = await sb.rpc("can_write_project", { _project: plan.project_id });
    if (can !== true) return { status: "forbidden", message: "Seu papel neste projeto só permite ver." };
    const { data: cur } = await sb.from("deliverable_kits").select("id, version").eq("plan_id", plan.id).maybeSingle();
    if ((cur?.version ?? 0) !== data.expectedVersion) return { status: "conflict", message: "O kit mudou em outra aba. Recarregue." };
    const version = (cur?.version ?? 0) + 1;
    const res = cur
      ? await sb.from("deliverable_kits").update({ document: data.document as any, version, updated_at: new Date().toISOString() }).eq("id", cur.id).eq("version", cur.version)
      : await sb.from("deliverable_kits").insert({ plan_id: plan.id, project_id: plan.project_id, workspace_id: "00000000-0000-0000-0000-000000000000", document: data.document as any });
    if (res.error) { console.error("[kit-save]", res.error.message); return { status: "error", message: "Não foi possível salvar o kit." }; }
    return { status: "ok", version };
  });
