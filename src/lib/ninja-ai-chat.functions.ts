import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { rowsToMessages } from "@/services/ninja-ai-chat";

const Input = z.object({ projectId: z.string().uuid() });

/** The signed-in user's own conversation in this project (RLS: only their rows). */
export const loadNinjaChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data, context }): Promise<{ messagesJson: string }> => {
    const { data: rows, error } = await context.supabase
      .from("ninja_ai_chat_messages")
      .select("message_id, role, parts")
      .eq("project_id", data.projectId)
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw new Error("Não foi possível carregar a conversa.");
    // Sent as JSON text: message parts are free-form objects.
    return { messagesJson: JSON.stringify(rowsToMessages([...(rows ?? [])].reverse())) };
  });

/** Deletes only the signed-in user's conversation in this project. */
export const clearNinjaChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("ninja_ai_chat_messages").delete().eq("project_id", data.projectId).eq("user_id", context.userId);
    if (error) throw new Error("Não foi possível apagar a conversa.");
    return { ok: true };
  });
