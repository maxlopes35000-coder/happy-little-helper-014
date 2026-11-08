import { createOpenAI } from "@ai-sdk/openai";

/** Server-only Lovable AI Gateway setup. Never import from browser code. */
export const AI_GATEWAY_URL = "https://ai.gateway.lovable.dev/v1";
export const DEFAULT_AI_MODEL = "openai/gpt-6-astra";

const RUN_ID_HEADER = "X-Lovable-AIG-Run-ID";

function createRunIdFetch() {
  let runId: string | undefined;
  return {
    getRunId: () => runId,
    fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      if (runId && !headers.has(RUN_ID_HEADER)) headers.set(RUN_ID_HEADER, runId);
      const response = await fetch(input, { ...init, headers });
      runId ??= response.headers.get(RUN_ID_HEADER)?.trim() || undefined;
      return response;
    },
  };
}

/** Creates a per-request Responses provider. Throws a safe error when the key is missing. */
export function createGatewayProvider() {
  const apiKey = process.env.LOVABLE_API_KEY;
  if (!apiKey) throw new Error("ai_not_configured");
  const runIdFetch = createRunIdFetch();
  const provider = createOpenAI({
    baseURL: AI_GATEWAY_URL,
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: runIdFetch.fetch,
  });
  return { provider, getRunId: runIdFetch.getRunId };
}

/** GitHub Models (free tier, billed to GitHub, never to Lovable credits). OpenAI-compatible chat API. */
export const GITHUB_MODELS_URL = "https://models.github.ai/inference";
export const GITHUB_DEFAULT_MODEL = "openai/gpt-4.1-mini";

export function githubModelsToken(): string | undefined {
  return process.env.GITHUB_MODELS_TOKEN?.trim() || undefined;
}

/**
 * Picks the AI brain: GitHub Models when GITHUB_MODELS_TOKEN is saved (no Lovable credits used),
 * otherwise the Lovable AI Gateway. `providerOptions` is only for the Lovable Responses model.
 */
export function createTextModel(effort: "low" | "medium" = "low") {
  const gh = githubModelsToken();
  if (gh) {
    const provider = createOpenAI({ baseURL: GITHUB_MODELS_URL, apiKey: gh, name: "github" });
    return { source: "github" as const, model: provider.chat(process.env.GITHUB_MODELS_MODEL?.trim() || GITHUB_DEFAULT_MODEL), providerOptions: undefined };
  }
  const { provider } = createGatewayProvider();
  return {
    source: "lovable" as const,
    model: provider.responses(DEFAULT_AI_MODEL),
    providerOptions: { openai: { store: false, forceReasoning: true, reasoningEffort: effort, reasoningSummary: "auto", include: ["reasoning.encrypted_content"] } },
  };
}

/** Maps gateway failures to messages a business owner can act on. */
export function gatewayErrorMessage(error: unknown): string {
  const status = typeof error === "object" && error && "statusCode" in error ? Number((error as { statusCode?: number }).statusCode) : 0;
  if (status === 401 && githubModelsToken()) return "A chave do GitHub foi recusada. Gere outra com a permissão models:read.";
  if (status === 429 && githubModelsToken()) return "O limite gratuito do GitHub para hoje foi atingido. Tente mais tarde.";
  if (status === 402) return "Os créditos de IA acabaram. Adicione créditos no seu plano para gerar novos diagnósticos.";
  if (status === 429) return "Muitas análises seguidas. Espere um minuto e tente de novo.";
  if (status === 403) return "O uso de IA está bloqueado nesta conta. Fale com quem administra o espaço de trabalho.";
  if (error instanceof Error && error.message === "ai_not_configured") return "A IA ainda não está configurada neste app.";
  return "Não foi possível gerar o diagnóstico agora. Tente de novo em instantes.";
}
