export type OpenAICredentialCheck = {
  configured: boolean;
  verified: boolean;
  checkedAt: string;
  modelCount?: number | undefined;
  error?: string | undefined;
};

const VERIFY_TTL_MS = 5 * 60 * 1000;
let cached: { key: string; expiresAt: number; result: OpenAICredentialCheck } | undefined;

function fingerprint(key: string) {
  return `${key.length}:${key.slice(-6)}`;
}

export function getOpenAIApiKey(): string | undefined {
  const key = process.env.OPENAI_API_KEY_2?.trim() || process.env.OPENAI_API_KEY?.trim();
  return key ? key : undefined;
}

export async function verifyOpenAICredential(): Promise<OpenAICredentialCheck> {
  const checkedAt = new Date().toISOString();
  const key = getOpenAIApiKey();
  if (!key) return { configured: false, verified: false, checkedAt, error: "OPENAI_API_KEY_2 não configurada no servidor." };

  const id = fingerprint(key);
  if (cached && cached.key === id && cached.expiresAt > Date.now()) return cached.result;

  let result: OpenAICredentialCheck;
  try {
    const response = await fetch("https://api.openai.com/v1/models", {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok) {
      const body = (await response.json().catch(() => ({}))) as { data?: unknown[] };
      result = { configured: true, verified: true, checkedAt, modelCount: Array.isArray(body.data) ? body.data.length : undefined };
    } else {
      const reason =
        response.status === 401 ? "Credencial OpenAI rejeitada (401). Verifique a OPENAI_API_KEY_2."
        : response.status === 429 ? "OpenAI retornou limite/quota excedida (429)."
        : `OpenAI respondeu com status ${response.status}.`;
      result = { configured: true, verified: false, checkedAt, error: reason };
    }
  } catch (error) {
    const timeout = error instanceof Error && error.name === "TimeoutError";
    result = { configured: true, verified: false, checkedAt, error: timeout ? "Tempo esgotado ao verificar a OpenAI." : "Falha de rede ao verificar a OpenAI." };
  }

  cached = { key: id, expiresAt: Date.now() + VERIFY_TTL_MS, result };
  return result;
}
