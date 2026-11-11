// Pure rules for the single free-AI bridge (A10 · E1). No network, no secrets: only decides
// WHICH free provider may answer a task, in which order. The Lovable AI gateway is never a candidate.

export type FreeProviderId = "groq" | "cloudflare" | "gemini" | "mistral" | "openrouter" | "cerebras";
export type FreeTask = "conversa" | "diagnostico" | "conteudo" | "traduzir" | "classificar" | "resumo" | "mascote";
export type Privacy = "normal" | "privado";

export interface FreeProviderInfo {
  id: FreeProviderId;
  label: string;
  /** Treated as "may train on data" until the official docs prove otherwise (owner rule). */
  trainsOnData: boolean;
  /** Env vars that must exist for the provider to be usable. */
  envKeys: string[];
}

export const FREE_PROVIDERS: Record<FreeProviderId, FreeProviderInfo> = {
  groq: { id: "groq", label: "Groq", trainsOnData: false, envKeys: ["GROQ_API_KEY"] },
  cloudflare: { id: "cloudflare", label: "Cloudflare Workers AI", trainsOnData: false, envKeys: ["CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN"] },
  // Bonus providers also need the model id saved (GEMINI_MODEL etc.): no model names are fixed for them.
  gemini: { id: "gemini", label: "Gemini", trainsOnData: true, envKeys: ["GEMINI_API_KEY", "GEMINI_MODEL"] },
  mistral: { id: "mistral", label: "Mistral", trainsOnData: true, envKeys: ["MISTRAL_API_KEY", "MISTRAL_MODEL"] },
  // Cerebras: very fast; marked as may-train until its official terms are checked.
  cerebras: { id: "cerebras", label: "Cerebras", trainsOnData: true, envKeys: ["CEREBRAS_API_KEY"] },
  openrouter: { id: "openrouter", label: "OpenRouter (:free)", trainsOnData: true, envKeys: ["OPENROUTER_API_KEY", "OPENROUTER_MODEL"] },
};

const HEAVY: FreeProviderId[] = ["cerebras", "gemini", "mistral", "groq", "openrouter", "cloudflare"];
const LIGHT: FreeProviderId[] = ["cerebras", "groq", "cloudflare", "mistral", "gemini"];

export const TASK_ORDER: Record<FreeTask, FreeProviderId[]> = {
  conversa: HEAVY,
  diagnostico: HEAVY,
  conteudo: HEAVY,
  traduzir: LIGHT,
  classificar: LIGHT,
  resumo: LIGHT,
  mascote: LIGHT,
};

export function isConfigured(id: FreeProviderId, env: (k: string) => string | undefined): boolean {
  return FREE_PROVIDERS[id].envKeys.every((k) => Boolean(env(k)?.trim()));
}

/**
 * Ordered providers allowed for a task. Skips providers without keys, providers marked unavailable
 * (limit reached / down), and — for private content — every provider that may train on data.
 */
export function pickProviders(input: {
  task: FreeTask;
  privacy: Privacy;
  configured: FreeProviderId[];
  unavailable?: FreeProviderId[];
}): FreeProviderId[] {
  const blocked = new Set(input.unavailable ?? []);
  const has = new Set(input.configured);
  return TASK_ORDER[input.task].filter(
    (id) => has.has(id) && !blocked.has(id) && !(input.privacy === "privado" && FREE_PROVIDERS[id].trainsOnData),
  );
}

/** Pulls the first JSON object out of a model reply (free models often wrap it in prose or ```json). */
export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced?.[1] ?? text;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(body.slice(start, end + 1)); } catch { return null; }
}
