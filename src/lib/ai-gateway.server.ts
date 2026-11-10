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

/** Maps gateway failures to messages a business owner can act on. */
export function gatewayErrorMessage(error: unknown): string {
  const status = typeof error === "object" && error && "statusCode" in error ? Number((error as { statusCode?: number }).statusCode) : 0;
  if (status === 402) return "Os créditos de IA acabaram. Adicione créditos no seu plano para gerar novos diagnósticos.";
  if (status === 429) return "Muitas análises seguidas. Espere um minuto e tente de novo.";
  if (status === 403) return "O uso de IA está bloqueado nesta conta. Fale com quem administra o espaço de trabalho.";
  if (error instanceof Error && error.message === "ai_not_configured") return "A IA ainda não está configurada neste app.";
  return "Não foi possível gerar o diagnóstico agora. Tente de novo em instantes.";
}
