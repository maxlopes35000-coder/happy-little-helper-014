import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { periodRange } from "@/lib/executive-data";
import { buildDiagnosisFacts, type Diagnosis, type DiagnosisFact } from "@/services/ninja-ai-diagnosis";

const Input = z.object({
  projectId: z.string().uuid(),
  period: z.enum(["Hoje", "Ontem", "7 dias", "30 dias"]),
});

export type DiagnosisResult =
  | { status: "insufficient"; facts: DiagnosisFact[]; gaps: string[] }
  | { status: "ok"; facts: DiagnosisFact[]; gaps: string[]; diagnosis: Diagnosis; generatedAt: string }
  | { status: "error"; facts: DiagnosisFact[]; gaps: string[]; message: string };

/** Reads the signed-in user's own project data (RLS applies), then asks Lovable AI to explain only those facts. */
export const generateBusinessDiagnosis = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data, context }): Promise<DiagnosisResult> => {
    const { startIso, endIso } = periodRange(data.period);
    const sb = context.supabase;
    const [orders, campaigns, products] = await Promise.all([
      sb.from("orders").select("amount_cents, fee_cents, status, currency, data_kind").eq("project_id", data.projectId).gte("created_at", startIso).lt("created_at", endIso).limit(5000),
      sb.from("campaigns").select("name, channel, spend_cents, clicks, impressions, conversions, data_kind").eq("project_id", data.projectId).gte("created_at", startIso).lt("created_at", endIso).limit(2000),
      sb.from("products").select("name, price_cents, cost_cents, status").eq("project_id", data.projectId).limit(1000),
    ]);
    if (orders.error || campaigns.error || products.error) {
      return { status: "error", facts: [], gaps: [], message: "Não foi possível ler os dados do projeto agora." };
    }

    const facts = buildDiagnosisFacts({ periodLabel: data.period, orders: orders.data ?? [], campaigns: campaigns.data ?? [], products: products.data ?? [] });
    if (!facts.sufficient) return { status: "insufficient", facts: facts.facts, gaps: facts.gaps };

    const { runDiagnosisModel } = await import("@/lib/ninja-ai-diagnosis.server");
    const outcome = await runDiagnosisModel(facts, data.period);
    if (!outcome.ok) return { status: "error", facts: facts.facts, gaps: facts.gaps, message: outcome.message };
    return { status: "ok", facts: facts.facts, gaps: facts.gaps, diagnosis: outcome.diagnosis, generatedAt: new Date().toISOString() };
  });
