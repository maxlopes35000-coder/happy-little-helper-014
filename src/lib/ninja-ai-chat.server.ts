import { createClient } from "@supabase/supabase-js";
import { convertToModelMessages, createUIMessageStream, createUIMessageStreamResponse, type UIMessage } from "ai";
import { z } from "zod";
import type { Database, Json } from "@/integrations/supabase/types";
import { configuredFreeProviders, runFreeText } from "@/lib/free-ai.server";
import { periodRange } from "@/lib/executive-data";
import { buildChatContext } from "@/services/chat-context";
import { chatErrorMessage, chatInstructions, MODEL_HISTORY, cleanUserText, hasVisibleText, rowsToMessages, type ChatPart } from "@/services/ninja-ai-chat";
import { rotaSegura, separarContextoTela } from "@/services/chat-display";
import { formatExaContextForAi, shouldUseExaForChat } from "@/services/intelligence/exa-provider";

const PERIOD = "30 dias" as const;
/** Every message is kept forever; this is how many of the most recent ones the AI reads per answer. */
const CONTEXT_MESSAGES = 300;
/** GitHub's free tier accepts only small requests, so it reads just the newest messages. */

/** If GitHub has not answered by then, the Ninja answers with the backup AI instead of staying silent. */
const Body = z.object({ projectId: z.string().uuid(), message: z.object({ id: z.string().min(1).max(120), text: z.string(),
  images: z.array(z.string().max(7_000_000).regex(/^data:image\/(png|jpeg|webp|gif);base64,/)).max(4).optional() }),
  /** D8: the screen the person is on travels apart from the text, so it never lands in the visible bubble or history. */
  screen: z.string().max(200).optional(),
  /** The text came from the microphone (transcribed); the reply will be read aloud. */
  voice: z.boolean().optional() });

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
  // Old clients appended "(Tela atual: /rota)" to the text: move it to the separate field before saving.
  const split = separarContextoTela(body.message.text);
  const text = cleanUserText(split.texto);
  const screen = rotaSegura(body.screen) ?? rotaSegura(split.rota);
  const images = body.message.images ?? [];
  if (!text && images.length === 0) return json(400, "Escreva uma mensagem ou envie uma imagem.");
  const { projectId } = body;

  const { data: canAccess } = await sb.rpc("can_access_project", { _project: projectId });
  if (canAccess !== true) return json(403, "Você não tem acesso a este projeto.");

  const { executeSalesPage } = await import("./sales-pages.server");
  const pageReply = text ? await executeSalesPage({ sb, userId, projectId, messageId: body.message.id, text, origin: new URL(request.url).origin, signal: request.signal }) : null;
  if (pageReply) {
    const parts = [{ type: "text", text: pageReply }];
    const records = [{ project_id: projectId, user_id: userId, message_id: body.message.id, role: "user", parts: [{ type: "text", text }] as unknown as Json }, { project_id: projectId, user_id: userId, message_id: `page-${body.message.id}`, role: "assistant", parts: parts as unknown as Json }];
    const { error } = await sb.from("ninja_ai_chat_messages").upsert(records, { onConflict: "project_id,user_id,message_id", ignoreDuplicates: true });
    if (error) return json(500, "A operação foi registrada, mas a conversa não pôde ser salva. Confira a página antes de repetir.");
    return createUIMessageStreamResponse({ stream: createUIMessageStream({ execute: ({ writer }) => { writer.write({ type: "start", messageId: `page-${body.message.id}` }); writer.write({ type: "text-start", id: "page" }); writer.write({ type: "text-delta", id: "page", delta: pageReply }); writer.write({ type: "text-end", id: "page" }); writer.write({ type: "finish" }); } }) });
  }

  // The owner chose: the chat never uses Lovable AI credits — only the free bridge answers.
  if (configuredFreeProviders().length === 0) return json(500, chatErrorMessage(0, true));

  // History comes from the database, never from the browser.
  const { startIso, endIso } = periodRange(PERIOD);
  const [history, orders, campaigns, products, offerPlans] = await Promise.all([
    // Newest messages first, then flipped: the AI always remembers the latest part of a long conversation.
    sb.from("ninja_ai_chat_messages").select("message_id, role, parts, created_at").eq("project_id", projectId).eq("user_id", userId).order("created_at", { ascending: false }).limit(CONTEXT_MESSAGES),
    sb.from("orders").select("amount_cents, fee_cents, status, currency, data_kind").eq("project_id", projectId).gte("created_at", startIso).lt("created_at", endIso).limit(5000),
    sb.from("campaigns").select("name, channel, spend_cents, clicks, impressions, conversions, data_kind").eq("project_id", projectId).gte("created_at", startIso).lt("created_at", endIso).limit(2000),
    sb.from("products").select("name, price_cents, cost_cents, status, type, description").eq("project_id", projectId).limit(1000),
    sb.from("offer_plans").select("name, status, version").eq("project_id", projectId).order("updated_at", { ascending: false }).limit(10),
  ]);
  if (history.error) return json(500, "Não foi possível ler sua conversa agora. Tente novamente para preservar a continuidade.");

  const shownText = text || "Analise esta imagem.";
  const note = images.length ? `\n\n[${images.length} imagem(ns) enviada(s) nesta mensagem]` : "";
  // Saved history keeps a note, not the raw image; the image itself goes only to this answer (free vision models).
  const userMessage: UIMessage = { id: body.message.id, role: "user", parts: [{ type: "text", text: shownText + note }] };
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
  const facts = buildChatContext({ periodLabel: `últimos ${PERIOD}`, orders: orders.data ?? [], campaigns: campaigns.data ?? [], products: products.data ?? [] }, Boolean(orders.error || campaigns.error || products.error));

  const sharedCreativeBrief = [
    "\n\n=== INTELIGÊNCIA CRIATIVA, OFERTAS E PÁGINAS (CONTEXTO COMPARTILHADO) ===",
    "Você atua como gerente estratégico de marketing usando o NINJA CREATIVE & OFFER INTELLIGENCE ENGINE.",
    `Produtos cadastrados (${(products.data ?? []).length}): ${(products.data ?? []).slice(0, 8).map((p) => `${p.name} (${p.type || "digital"}, ${p.price_cents ? `R$ ${(p.price_cents / 100).toFixed(2)}` : "sem preço"})`).join("; ") || "nenhum cadastrado"}.`,
    `Ofertas registradas (${(offerPlans.data ?? []).length}): ${(offerPlans.data ?? []).slice(0, 6).map((o) => `${o.name} [${o.status} v${o.version}]`).join("; ") || "nenhuma"}.`,
    "Biblioteca disponível em /inteligencia-criativa: 20 Formatos de Criativos Validados (Banner de Oferta, Unboxing, Depoimento, Autoridade, Antes/Depois, Nós vs. Eles, Listicle, Carta Pessoal, Posição Inusitada, Post-it, Bloco de Notas, Print de Conversa, Post Social, Manchete, Tipografia, Anti-Anúncio, Foto Caseira, Grade 2x2, Callouts, Meme) + 23 fichas estratégicas marcadas como HIPÓTESE, sem benchmark (Venn, Não compre isto, Quadro branco, Estoque baixo só com estoque real, Pedimos desculpas, Novo vs. antigo, Caso de emergência, Pergunta de busca, Problema → Solução, Efeito colateral, Pacote, Dado em destaque com fonte, Hack 101, Print de e-mail, Reconsidere, Podcast, Tier list, Zero estrelas, Mito vs. fato, Problemas riscados, Você pode evitar, Nós vs. nós, Aviso) — nunca chamar as estratégicas de validadas.",
    "Arquiteturas de página disponíveis: Low Ticket (Raio-X 13 seções + Checkout separado), Ticket Médio, Ticket Alto, E-commerce, Produtos Físicos, Serviços, Software/Assinaturas e Validação.",
    "Regras obrigatórias: explique o porquê de cada formato/página usando os dados reais do produto, aponte dados faltantes e NUNCA invente depoimentos, números, descontos, prazos ou garantias.",
  ].join("\n");

  let exaContextBlock = "";
  if (text && process.env["EXA_API_KEY"] && shouldUseExaForChat(text)) {
    try {
      const { searchExa } = await import("@/lib/exa.server");
      const exaRes = await searchExa({ mode: "ia", query: text, numResults: 4 });
      if (exaRes.ok && exaRes.results.length > 0) {
        exaContextBlock = `\n\n${formatExaContextForAi(exaRes.results)}`;
      }
    } catch {
      // Fail-safe: chat continues normally with project facts and free AI bridge.
    }
  }

  const instructions = chatInstructions(facts, `últimos ${PERIOD}`) + sharedCreativeBrief + exaContextBlock + (screen ? `\n\nTela em que o Max está agora (só contexto, não repita na resposta): ${screen}` : "") + (body.voice ? "\n\nEsta mensagem foi FALADA pelo Max e transcrita do microfone: o microfone e a transcrição estão funcionando, nunca diga que não consegue ouvir. Responda de forma natural e curta (até 4 frases), sem markdown, listas ou emojis, porque a resposta será lida em voz alta." : "");
  const onError = (error: unknown) => {
    console.error("[ninja-ai-chat] stream failed", error instanceof Error ? error.message : error);
    return "Não foi possível responder agora. Tente de novo em instantes.";
  };

  // Single free bridge (A10): private privacy, so only Groq/Cloudflare see project facts.
  const res = await runFreeText({
    task: "conversa",
    privacy: "privado",
    system: instructions,
    messages: [
      ...(await convertToModelMessages([...previous.slice(-MODEL_HISTORY), ...(images.length ? [] : [body.voice
        // Model-only note (never saved): older history may contain "can't hear you" replies the model would repeat.
        ? { ...userMessage, parts: [{ type: "text" as const, text: `${shownText}\n\n[Nota do sistema: o Max FALOU isto pelo microfone e você OUVIU. Responda falando com ele, curto e natural.]` }] }
        : userMessage])])),
      ...(images.length ? [{ role: "user" as const, content: [{ type: "text" as const, text: shownText }, ...images.map((image) => ({ type: "image" as const, image }))] }] : []),
    ],
    vision: images.length > 0,
    signal: request.signal,
  });
  const githubText = res.ok ? res.text : null;
  if (!githubText) return json(502, "Nenhuma IA respondeu agora. Tente de novo em instantes.");

  const stream = createUIMessageStream({
    originalMessages: messages,
    onError,
    execute: async ({ writer }) => {
      // Which free provider answered (shown as a chip; not stored in history).
      writer.write({ type: "start", messageMetadata: { provider: res.ok ? res.provider : null } });
      writer.write({ type: "text-start", id: "free" });
      writer.write({ type: "text-delta", id: "free", delta: githubText });
      writer.write({ type: "text-end", id: "free" });
      writer.write({ type: "finish" });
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

  return createUIMessageStreamResponse({ stream });
}
