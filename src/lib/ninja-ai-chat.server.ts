import { createOpenAI } from "@ai-sdk/openai";
import { createClient } from "@supabase/supabase-js";
import { convertToModelMessages, createUIMessageStream, createUIMessageStreamResponse, generateText, streamText, type UIMessage } from "ai";
import { z } from "zod";
import type { Database, Json } from "@/integrations/supabase/types";
import { AI_GATEWAY_URL, DEFAULT_AI_MODEL, GITHUB_DEFAULT_MODEL, GITHUB_MODELS_URL, githubModelsToken } from "@/lib/ai-gateway.server";
import { createLovableAiGatewayRunIdFetch, getLovableAiGatewayRunId, withLovableAiGatewayRunIdHeader } from "@/lib/ai-run-id.server";
import { periodRange } from "@/lib/executive-data";
import { buildDiagnosisFacts } from "@/services/ninja-ai-diagnosis";
import { chatErrorMessage, chatInstructions, cleanUserText, hasVisibleText, rowsToMessages, type ChatPart } from "@/services/ninja-ai-chat";

const PERIOD = "30 dias" as const;
/** Every message is kept forever; this is how many of the most recent ones the AI reads per answer. */
const CONTEXT_MESSAGES = 300;
/** GitHub's free tier accepts only small requests, so it reads just the newest messages. */
const GITHUB_CONTEXT_MESSAGES = 16;
/** If GitHub has not answered by then, the Ninja answers with the backup AI instead of staying silent. */
const GITHUB_TIMEOUT_MS = 20_000;
const Body = z.object({ projectId: z.string().uuid(), message: z.object({ id: z.string().min(1).max(120), text: z.string(),
  images: z.array(z.string().max(7_000_000).regex(/^data:image\/(png|jpeg|webp|gif);base64,/)).max(4).optional() }) });

const json = (status: number, error: string) => Response.json({ error }, { status });

/** Per-request client that acts as the signed-in user, so RLS applies to every read and write. */
function userClient(token: string) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient<Database>(url, key, {
    global: {
      headers: { Authorization: `Bearer ${token}` },
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

export async function handleNinjaChat(request: Request): Promise<Response> {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (token.split(".").length !== 3) return json(401, "Entre na sua conta para conversar.");
  const sb = userClient(token);
  if (!sb) return json(500, "O app não está configurado.");
  const { data: claims, error: claimsError } = await sb.auth.getClaims(token);
  const userId = claims?.claims?.sub;
  if (claimsError || !userId) return json(401, "Sua sessão expirou. Entre de novo.");

  let body: z.infer<typeof Body>;
  try { body = Body.parse(await request.json()); } catch { return json(400, "Mensagem inválida."); }
  const text = cleanUserText(body.message.text);
  const images = body.message.images ?? [];
  if (!text && images.length === 0) return json(400, "Escreva uma mensagem ou envie uma imagem.");
  const { projectId } = body;

  const { data: canAccess } = await sb.rpc("can_access_project", { _project: projectId });
  if (canAccess !== true) return json(403, "Você não tem acesso a este projeto.");

  const ghToken = githubModelsToken();
  const apiKey = process.env.LOVABLE_API_KEY ?? "";
  if (!ghToken && !apiKey) return json(500, chatErrorMessage(0, true));

  // History comes from the database, never from the browser.
  const { startIso, endIso } = periodRange(PERIOD);
  const [history, orders, campaigns, products] = await Promise.all([
    // Newest messages first, then flipped: the AI always remembers the latest part of a long conversation.
    sb.from("ninja_ai_chat_messages").select("message_id, role, parts, created_at").eq("project_id", projectId).eq("user_id", userId).order("created_at", { ascending: false }).limit(CONTEXT_MESSAGES),
    sb.from("orders").select("amount_cents, fee_cents, status, currency, data_kind").eq("project_id", projectId).gte("created_at", startIso).lt("created_at", endIso).limit(5000),
    sb.from("campaigns").select("name, channel, spend_cents, clicks, impressions, conversions, data_kind").eq("project_id", projectId).gte("created_at", startIso).lt("created_at", endIso).limit(2000),
    sb.from("products").select("name, price_cents, cost_cents, status").eq("project_id", projectId).limit(1000),
  ]);
  if (history.error || orders.error || campaigns.error || products.error) return json(500, "Não foi possível ler os dados do projeto agora.");

  const shownText = text || "Analise esta imagem.";
  const note = images.length ? `\n\n[${images.length} imagem(ns) enviada(s) nesta mensagem]` : "";
  // Saved history keeps a note, not the raw image; the image goes to the AI only for this answer.
  const userMessage: UIMessage = { id: body.message.id, role: "user", parts: [{ type: "text", text: shownText + note }] };
  const modelUserMessage: UIMessage = { ...userMessage, parts: [
    { type: "text", text: shownText },
    ...images.map((url) => ({ type: "file" as const, mediaType: url.slice(5, url.indexOf(";")), url })),
  ] };
  const saved = await sb.from("ninja_ai_chat_messages").upsert(
    { project_id: projectId, user_id: userId, message_id: userMessage.id, role: "user", parts: userMessage.parts as unknown as Json },
    { onConflict: "project_id,user_id,message_id", ignoreDuplicates: true },
  );
  if (saved.error) {
    console.error("[ninja-ai-chat] save user message failed", saved.error.message);
    return json(500, "Não foi possível salvar sua mensagem. Tente de novo.");
  }

  const previous = rowsToMessages([...(history.data ?? [])].reverse()).filter((m) => m.id !== userMessage.id) as unknown as UIMessage[];
  const messages: UIMessage[] = [...previous, userMessage];
  const facts = buildDiagnosisFacts({ periodLabel: `últimos ${PERIOD}`, orders: orders.data ?? [], campaigns: campaigns.data ?? [], products: products.data ?? [] });

  const runIdFetch = createLovableAiGatewayRunIdFetch(getLovableAiGatewayRunId(request));
  const provider = createOpenAI({
    baseURL: AI_GATEWAY_URL,
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: runIdFetch.fetch,
  });

  const instructions = chatInstructions(facts, `últimos ${PERIOD}`);
  const onError = (error: unknown) => {
    const status = typeof error === "object" && error && "statusCode" in error ? Number((error as { statusCode?: number }).statusCode) : 0;
    console.error("[ninja-ai-chat] gateway failed", status, error instanceof Error ? error.message : error);
    return chatErrorMessage(status);
  };

  // GitHub Models first (no Lovable credits). If it fails or stalls, the Lovable gateway answers so the chat never goes silent.
  let githubText: string | null = null;
  if (ghToken) {
    try {
      const gh = createOpenAI({ baseURL: GITHUB_MODELS_URL, apiKey: ghToken, name: "github" }).chat(process.env.GITHUB_MODELS_MODEL?.trim() || GITHUB_DEFAULT_MODEL);
      const out = await generateText({
        model: gh,
        system: instructions,
        messages: await convertToModelMessages([...previous.slice(-GITHUB_CONTEXT_MESSAGES), modelUserMessage]),
        abortSignal: AbortSignal.any([request.signal, AbortSignal.timeout(GITHUB_TIMEOUT_MS)]),
        maxRetries: 0,
      });
      githubText = out.text.trim() || null;
      if (!githubText) console.error("[ninja-ai-chat] github returned empty text, using backup AI");
    } catch (error) {
      console.error("[ninja-ai-chat] github failed, using backup AI", error instanceof Error ? error.message : error);
    }
  }
  if (!githubText && !apiKey) return json(502, "A IA do GitHub não respondeu e não há IA reserva configurada. Tente de novo.");

  const stream = createUIMessageStream({
    originalMessages: messages,
    onError,
    execute: async ({ writer }) => {
      if (githubText) {
        writer.write({ type: "start" });
        writer.write({ type: "text-start", id: "gh" });
        writer.write({ type: "text-delta", id: "gh", delta: githubText });
        writer.write({ type: "text-end", id: "gh" });
        writer.write({ type: "finish" });
        return;
      }
      const result = streamText({
        model: provider.responses(DEFAULT_AI_MODEL),
        instructions,
        messages: await convertToModelMessages([...previous, modelUserMessage]),
        abortSignal: request.signal,
        maxRetries: 0,
        providerOptions: {
          openai: { store: false, forceReasoning: true, reasoningEffort: "low", reasoningSummary: "auto", include: ["reasoning.encrypted_content"] },
        },
      });
      writer.merge(result.toUIMessageStream({ sendReasoning: true, onError }));
    },
    onFinish: async ({ responseMessage }) => {
      const parts = (responseMessage.parts ?? []) as unknown as ChatPart[];
      if (!hasVisibleText(parts)) return;
      const { error } = await sb.from("ninja_ai_chat_messages").upsert(
        { project_id: projectId, user_id: userId, message_id: responseMessage.id, role: "assistant", parts: parts as unknown as Json },
        { onConflict: "project_id,user_id,message_id", ignoreDuplicates: true },
      );
      if (error) console.error("[ninja-ai-chat] save assistant message failed", error.message);
    },
  });

  return withLovableAiGatewayRunIdHeader(
    createUIMessageStreamResponse({ stream }),
    runIdFetch,
  );
}
