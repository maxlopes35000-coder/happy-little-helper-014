// Server-only free-AI bridge (A10 · E1). Every text AI call in the app goes through here.
// Only free providers (Groq, Cloudflare, and optional Gemini/Mistral/OpenRouter); never the Lovable gateway.
import { createOpenAI } from "@ai-sdk/openai";
import { generateText, type ModelMessage } from "ai";
import type { z } from "zod";
import { FREE_PROVIDERS, extractJson, isConfigured, pickProviders, type FreeProviderId, type FreeTask, type Privacy } from "@/services/free-ai-router";

const TIMEOUT_MS = 45_000;
const env = (k: string) => process.env[k]?.trim() || undefined;

/** Free models that can look at pictures (tested 10/11/2026 with a real image). */
function makeVisionModel(id: FreeProviderId) {
  if (id === "groq") return createOpenAI({ baseURL: "https://api.groq.com/openai/v1", apiKey: env("GROQ_API_KEY")!, name: "groq" }).chat(env("GROQ_VISION_MODEL") ?? "qwen/qwen3.8-27b");
  if (id === "cloudflare") return createOpenAI({ baseURL: `https://api.cloudflare.com/client/v4/accounts/${env("CLOUDFLARE_ACCOUNT_ID")}/ai/v1`, apiKey: env("CLOUDFLARE_API_TOKEN")!, name: "cloudflare" }).chat(env("CLOUDFLARE_VISION_MODEL") ?? "@cf/meta/llama-4-scout-17b-16e-instruct");
  return null;
}

function makeModel(id: FreeProviderId, light: boolean) {
  switch (id) {
    case "groq":
      return createOpenAI({ baseURL: "https://api.groq.com/openai/v1", apiKey: env("GROQ_API_KEY")!, name: "groq" })
        .chat((light ? env("GROQ_LIGHT_MODEL") : undefined) ?? env("GROQ_MODEL") ?? "openai/gpt-oss-120b");
    case "cloudflare":
      return createOpenAI({ baseURL: `https://api.cloudflare.com/client/v4/accounts/${env("CLOUDFLARE_ACCOUNT_ID")}/ai/v1`, apiKey: env("CLOUDFLARE_API_TOKEN")!, name: "cloudflare" })
        .chat(env("CLOUDFLARE_AI_MODEL") ?? "@cf/meta/llama-3.3-70b-instruct-fp8-fast");
    case "gemini":
      return createOpenAI({ baseURL: "https://generativelanguage.googleapis.com/v1beta/openai", apiKey: env("GEMINI_API_KEY")!, name: "gemini" }).chat(env("GEMINI_MODEL")!);
    case "mistral":
      return createOpenAI({ baseURL: "https://api.mistral.ai/v1", apiKey: env("MISTRAL_API_KEY")!, name: "mistral" }).chat(env("MISTRAL_MODEL")!);
    case "cerebras":
      return createOpenAI({ baseURL: "https://api.cerebras.ai/v1", apiKey: env("CEREBRAS_API_KEY")!, name: "cerebras" }).chat(env("CEREBRAS_MODEL") ?? "gpt-oss-120b");
    case "openrouter":
      return createOpenAI({ baseURL: "https://openrouter.ai/api/v1", apiKey: env("OPENROUTER_API_KEY")!, name: "openrouter" }).chat(env("OPENROUTER_MODEL")!);
  }
}

export function configuredFreeProviders(): FreeProviderId[] {
  return (Object.keys(FREE_PROVIDERS) as FreeProviderId[]).filter((id) => isConfigured(id, env));
}

export type FreeTextResult = { ok: true; text: string; provider: FreeProviderId } | { ok: false; message: string };

export async function runFreeText(input: {
  task: FreeTask;
  privacy?: Privacy;
  system: string;
  prompt?: string;
  messages?: ModelMessage[];
  signal?: AbortSignal;
  /** The messages carry images: only providers with a vision model are tried. */
  vision?: boolean;
}): Promise<FreeTextResult> {
  const order = pickProviders({ task: input.task, privacy: input.privacy ?? "privado", configured: configuredFreeProviders() })
    .filter((id) => !input.vision || makeVisionModel(id) !== null);
  if (order.length === 0) return { ok: false, message: "Nenhuma IA gratuita está configurada (Groq ou Cloudflare)." };
  const light = input.task === "traduzir" || input.task === "classificar" || input.task === "resumo" || input.task === "mascote";
  for (const id of order) {
    try {
      const signal = input.signal ? AbortSignal.any([input.signal, AbortSignal.timeout(TIMEOUT_MS)]) : AbortSignal.timeout(TIMEOUT_MS);
      const base = { model: (input.vision ? makeVisionModel(id) : null) ?? makeModel(id, light), system: input.system, abortSignal: signal, maxRetries: 0 };
      const out = input.messages ? await generateText({ ...base, messages: input.messages }) : await generateText({ ...base, prompt: input.prompt ?? "" });
      const text = out.text.trim();
      if (text) return { ok: true, text, provider: id };
      console.error(`[free-ai] ${id} returned empty text, trying next`);
    } catch (error) {
      // Log without content: only provider and error message.
      console.error(`[free-ai] ${id} failed, trying next`, error instanceof Error ? error.message.slice(0, 200) : "erro");
    }
  }
  return { ok: false, message: "Nenhuma IA gratuita respondeu agora (limite ou fora do ar). Tente de novo mais tarde." };
}

/** Same bridge, asking for a JSON object and validating it with the schema. */
export async function runFreeJson<T>(schema: z.ZodType<T>, input: { task: FreeTask; privacy?: Privacy; system: string; prompt: string }): Promise<{ ok: true; value: T; provider: FreeProviderId } | { ok: false; message: string }> {
  const res = await runFreeText({ ...input, system: `${input.system}\n\nResponda SOMENTE com um objeto JSON válido, sem texto antes ou depois.` });
  if (!res.ok) return res;
  const parsed = schema.safeParse(extractJson(res.text));
  if (!parsed.success) return { ok: false, message: "A IA devolveu um formato inesperado. Tente de novo." };
  return { ok: true, value: parsed.data, provider: res.provider };
}
