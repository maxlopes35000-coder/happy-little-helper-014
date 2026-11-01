import { NoObjectGeneratedError, Output, streamText } from "ai";
import { z } from "zod";
import { createGatewayProvider, DEFAULT_AI_MODEL, gatewayErrorMessage } from "@/lib/ai-gateway.server";
import { DIAGNOSIS_INSTRUCTIONS, diagnosisPrompt, validateDiagnosis, type Diagnosis, type DiagnosisFacts } from "@/services/ninja-ai-diagnosis";

// Small, constraint-free schema; limits are stated in the prompt and enforced by validateDiagnosis.
const Schema = z.object({
  summary: z.string(),
  findings: z.array(z.object({ title: z.string(), detail: z.string(), tone: z.enum(["positivo", "atencao", "risco", "info"]), fact_ids: z.array(z.string()) })),
  next_steps: z.array(z.object({ action: z.string(), reason: z.string(), fact_ids: z.array(z.string()) })),
  missing_data: z.array(z.string()),
});

export async function runDiagnosisModel(facts: DiagnosisFacts, periodLabel: string): Promise<{ ok: true; diagnosis: Diagnosis } | { ok: false; message: string }> {
  const ids = facts.facts.map((f) => f.id);
  try {
    const { provider } = createGatewayProvider();
    const result = streamText({
      model: provider.responses(DEFAULT_AI_MODEL),
      instructions: DIAGNOSIS_INSTRUCTIONS,
      prompt: diagnosisPrompt(facts, periodLabel),
      output: Output.object({ schema: Schema }),
      maxRetries: 0,
      providerOptions: {
        openai: { store: false, forceReasoning: true, reasoningEffort: "low", reasoningSummary: "auto", include: ["reasoning.encrypted_content"] },
      },
    });
    let raw: unknown;
    try {
      raw = await result.output;
    } catch (error) {
      if (NoObjectGeneratedError.isInstance(error) && error.text) {
        try { raw = JSON.parse(error.text); } catch { raw = null; }
      } else throw error;
    }
    const diagnosis = validateDiagnosis(raw, ids);
    if (!diagnosis) return { ok: false, message: "A IA não conseguiu montar um diagnóstico apoiado nos seus dados. Tente de novo." };
    return { ok: true, diagnosis };
  } catch (error) {
    console.error("[ninja-ai-diagnosis] gateway failed", error instanceof Error ? error.message : error);
    return { ok: false, message: gatewayErrorMessage(error) };
  }
}
