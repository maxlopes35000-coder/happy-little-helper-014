import { markNextAsVoice, takeVoiceFlag } from "@/lib/promax-brain-client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { ArrowUp, Loader2, Square } from "lucide-react";
import { MessageResponse } from "@/components/ai-elements/message";
import { SalesPageChatResult } from "@/components/sales/SalesPageChatResult";
import { getFreshAccessToken } from "@/lib/session-retry";
import { useCurrentProject } from "@/lib/ninja-data";
import { loadNinjaChat } from "@/lib/ninja-ai-chat.functions";
import { textoDaBolha } from "@/services/chat-display";
import { emitPromax } from "@/services/promax-mascot";
import { useHandsFree, lastAssistantText, useAttachments, useSpeakReplies } from "./ChatTools";
import { AttachButton, AttachPreview, AudioSettingsLink, HandsFreeButton, MicButton, SpeakToggle } from "./ChatToolsButtons";

function errorText(error: Error): string {
  try {
    const parsed = JSON.parse(error.message) as { error?: string };
    if (parsed.error) return parsed.error;
  } catch { /* not JSON */ }
  return error.message || "Não consegui responder agora. Tente de novo em instantes.";
}

/**
 * Talk to PROMAX right where you are: same conversation (and memory) as the Ninja AI page,
 * saved in the database, without leaving the current tab.
 */
export function PromaxChat() {
  const { data: project, isLoading } = useCurrentProject();
  const projectId = project?.projectId ?? null;
  const load = useServerFn(loadNinjaChat);
  const history = useQuery({
    queryKey: ["ninja-ai-chat", projectId, 0],
    enabled: !!projectId,
    staleTime: 30_000,
    queryFn: () => load({ data: { projectId: projectId ?? "" } }),
  });

  if (isLoading || (projectId && history.isLoading)) {
    return <p className="flex items-center gap-2 py-4 text-[12px] text-muted-foreground"><Loader2 size={13} className="animate-spin" /> Lembrando nossa conversa…</p>;
  }
  if (!projectId) return <p className="py-3 text-[12px] text-muted-foreground">Crie ou escolha um projeto para conversarmos.</p>;
  if (history.error) return <p className="py-3 text-[12px] text-muted-foreground">Não consegui carregar a conversa. Tente de novo em instantes.</p>;

  let initial: UIMessage[] = [];
  try { initial = JSON.parse(history.data?.messagesJson ?? "[]") as UIMessage[]; } catch { initial = []; }
  return <ChatBody key={projectId} projectId={projectId} initialMessages={initial} />;
}

function ChatBody({ projectId, initialMessages }: { projectId: string; initialMessages: UIMessage[] }) {
  const qc = useQueryClient();
  const [input, setInput] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const transport = useMemo(() => new DefaultChatTransport({
    api: "/api/ninja-ai/chat",
    prepareSendMessagesRequest: async ({ messages }) => {
      const last = messages[messages.length - 1];
      const text = last?.parts.map((p) => (p.type === "text" ? p.text : "")).join("") ?? "";
      const images = (last?.parts ?? []).flatMap((p) => (p.type === "file" && p.mediaType.startsWith("image/") ? [p.url] : []));
      const token = await getFreshAccessToken();
      return { headers: token ? { Authorization: `Bearer ${token}` } : {}, body: { projectId, message: { id: last?.id ?? "", text, ...(images.length ? { images } : {}) }, ...(takeVoiceFlag() ? { voice: true } : {}) } };
    },
  }), [projectId]);

  const { messages, sendMessage, status, stop, error } = useChat({
    id: `promax-${projectId}`,
    messages: initialMessages,
    transport,
    onFinish: () => { void qc.invalidateQueries({ queryKey: ["ninja-ai-chat", projectId] }); },
  });
  const busy = status === "submitted" || status === "streaming";

  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    emitPromax({ type: "chat", phase: status });
  }, [status]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, status]);

  const att = useAttachments();
  const [voiceInput, setVoiceInput] = useState(false);
  const sendRef = useRef<(t: string) => void>(() => {});
  const hands = useHandsFree((t) => { markNextAsVoice(); sendRef.current(t); }, status === "submitted" || status === "streaming");
  const voice = useSpeakReplies(useMemo(() => lastAssistantText(messages), [messages]), status === "ready", hands.on && !hands.muted || voiceInput);
  sendRef.current = (t) => send(t);
  const send = (typed = input) => {
    if ((!typed.trim() && att.items.length === 0) || busy) return;
    void sendMessage({ text: att.composeText(typed), files: att.images.map((i) => ({ type: "file" as const, mediaType: i.mediaType, url: i.url })) });
    setInput(""); att.clear();
  };

  const visible = messages.slice(-30);
  const last = messages[messages.length - 1];

  return (
    <div className="mt-3">
      <div ref={listRef} className="max-h-[min(22rem,45vh)] space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
        {visible.length === 0 && (
          <p className="rounded-lg border border-border bg-background/40 px-3 py-2 text-[12px] text-muted-foreground">
            Fala comigo daqui mesmo, em qualquer aba. Eu leio os números reais do seu projeto e lembro do que já conversamos.
          </p>
        )}
        {visible.map((m) => (
          <div key={m.id} className={m.role === "user" ? "flex justify-end" : "flex"}>
            <div className={`max-w-[92%] rounded-xl px-3 py-2 text-[12.5px] leading-relaxed ${m.role === "user" ? "promax-accent-bg border" : "border border-border bg-background/50"}`}>
              {m.parts.map((part, i) =>
                part.type === "text"
                  ? m.role === "assistant"
                    ? <div key={i}><MessageResponse isAnimating={busy && m.id === last?.id}>{part.text}</MessageResponse><SalesPageChatResult text={part.text} /></div>
                    : <p key={i} className="whitespace-pre-wrap">{textoDaBolha(part.text).texto || "(anexo)"}</p>
                  : part.type === "file" && part.mediaType.startsWith("image/")
                    ? <img key={i} src={part.url} alt="Imagem enviada" className="mt-1 max-h-32 rounded-lg" />
                    : null,
              )}
            </div>
          </div>
        ))}
        {status === "submitted" && <p className="flex items-center gap-2 text-[12px] text-muted-foreground"><Loader2 size={12} className="animate-spin" /> Analisando…</p>}
        {error && status === "error" && <p className="rounded-lg border border-border px-3 py-2 text-[12px] text-muted-foreground">{errorText(error)}</p>}
      </div>

      <div className="mt-2"><AttachPreview items={att.items} onRemove={att.remove} /></div>
      <AudioSettingsLink /><form className="flex flex-wrap items-end gap-1.5" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <AttachButton onFiles={att.add} />
        <textarea
          value={input}
          rows={1}
          maxLength={4000}
          onChange={(e) => { const v = e.target.value; if (v && !input && !busy) emitPromax({ type: "chat", phase: "typing" }); setInput(v); }}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          placeholder="Escreva, fale ou anexe…"
          aria-label="Mensagem para o PROMAX"
          onPaste={(e) => { const f = Array.from(e.clipboardData.files); if (f.length) { e.preventDefault(); att.add(f); } }}
          className="max-h-28 min-h-9 min-w-0 flex-1 resize-none rounded-lg border border-border bg-background/70 px-2.5 py-2 text-[12.5px] outline-none focus:border-ring"
        />
        <MicButton disabled={busy || hands.on} onText={(t) => { setVoiceInput(true); markNextAsVoice(); void sendMessage({ text: t }); }} />
        <SpeakToggle on={voice.on || voiceInput} onToggle={() => { voice.toggle(voiceInput); setVoiceInput(false); }} />
        <HandsFreeButton on={hands.on} phase={hands.phase} heard={hands.heard} onToggle={hands.toggle} muted={hands.muted} onMute={hands.toggleMute} />
        {busy ? (
          <button type="button" onClick={() => stop()} aria-label="Parar resposta" className="promax-accent-bg grid h-9 w-9 shrink-0 place-items-center rounded-lg border"><Square size={13} className="promax-accent-text" /></button>
        ) : (
          <button type="submit" aria-label="Enviar mensagem" disabled={!input.trim() && att.items.length === 0} className="promax-accent-bg grid h-9 w-9 shrink-0 place-items-center rounded-lg border disabled:opacity-40"><ArrowUp size={15} className="promax-accent-text" /></button>
        )}
      </form>
    </div>
  );
}
