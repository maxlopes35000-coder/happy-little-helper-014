import { z } from "zod";
import { runFreeJson } from "@/lib/free-ai.server";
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
  const res = await runFreeJson(Schema, { task: "diagnostico", privacy: "privado", system: DIAGNOSIS_INSTRUCTIONS, prompt: diagnosisPrompt(facts, periodLabel) });
  if (!res.ok) return res;
  const diagnosis = validateDiagnosis(res.value, ids);
  if (!diagnosis) return { ok: false, message: "A IA não conseguiu montar um diagnóstico apoiado nos seus dados. Tente de novo." };
  return { ok: true, diagnosis };
}
