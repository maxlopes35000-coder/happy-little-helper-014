import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { toast } from "sonner";
import { ImagePlus, Loader2, Trash2, X } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { Conversation, ConversationContent, ConversationEmptyState, ConversationScrollButton } from "../components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "../components/ai-elements/message";
import { PromptInput, PromptInputFooter, PromptInputSubmit, PromptInputTextarea, type PromptInputMessage } from "../components/ai-elements/prompt-input";
import { Reasoning, ReasoningContent, ReasoningTrigger } from "../components/ai-elements/reasoning";
import { Shimmer } from "../components/ai-elements/shimmer";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "../components/ui/alert-dialog";
import { getFreshAccessToken } from "../lib/session-retry";
import { useCurrentProject } from "../lib/ninja-data";
import { clearNinjaChat, loadNinjaChat } from "../lib/ninja-ai-chat.functions";
import { emitPromax } from "../services/promax-mascot";
import avatar from "../assets/ninja-ai-avatar.png";

const TITLE = "Conversa com o Ninja AI — NINJA PROMAX";
const DESCRIPTION = "Pergunte sobre o seu negócio. O Ninja AI responde com os números reais do seu projeto e mostra de onde vem cada um.";

export const Route = createFileRoute("/conversa-ia")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { pergunta?: string } =>
    typeof search.pergunta === "string" && search.pergunta.trim() ? { pergunta: search.pergunta.slice(0, 500) } : {},
  component: ConversationPage,
});

const SUGGESTIONS = [
  "Como estão minhas vendas nos últimos 30 dias?",
  "Meus anúncios estão dando retorno?",
  "O que falta cadastrar para eu ver meu lucro de verdade?",
  "Qual deve ser meu próximo passo esta semana?",
];

function errorText(error: Error): string {
  try {
    const parsed = JSON.parse(error.message) as { error?: string };
    if (parsed.error) return parsed.error;
  } catch { /* not JSON */ }
  return error.message || "Não foi possível responder agora. Tente de novo em instantes.";
}

function ChatWindow({ projectId, initialMessages }: { projectId: string; initialMessages: UIMessage[] }) {
  // A question brought by the PROMAX mascot is only pre-filled: the person reviews and sends it.
  const { pergunta } = Route.useSearch();
  const [input, setInput] = useState(pergunta ?? "");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const transport = useMemo(() => new DefaultChatTransport({
    api: "/api/ninja-ai/chat",
    prepareSendMessagesRequest: async ({ messages }) => {
      const last = messages[messages.length - 1];
      const text = last?.parts.map((p) => (p.type === "text" ? p.text : "")).join("") ?? "";
      const images = (last?.parts ?? []).flatMap((p) => (p.type === "file" && p.mediaType.startsWith("image/") ? [p.url] : []));
      const token = await getFreshAccessToken();
      return {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: { projectId, message: { id: last?.id ?? "", text, ...(images.length ? { images } : {}) } },
      };
    },
  }), [projectId]);

  const { messages, sendMessage, status, stop, error } = useChat({
    id: `ninja-ai-${projectId}`,
    messages: initialMessages,
    transport,
    onError: (e) => toast.error(errorText(e)),
  });
  const busy = status === "submitted" || status === "streaming";

  useEffect(() => {
    if (status === "ready" || status === "error") textareaRef.current?.focus();
  }, [status]);

  // Mirror the chat on the PROMAX mascot (listening / thinking / speaking / done).
  const firstStatus = useRef(true);
  useEffect(() => {
    if (firstStatus.current) { firstStatus.current = false; return; }
    emitPromax({ type: "chat", phase: status });
  }, [status]);

  const [imgs, setImgs] = useState<{ url: string; mediaType: string }[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const addFiles = (files: FileList | File[] | null) => {
    for (const f of Array.from(files ?? [])) {
      if (!/^image\/(png|jpeg|webp|gif)$/.test(f.type)) { toast.error("Envie imagens PNG, JPG, WEBP ou GIF."); continue; }
      if (f.size > 5 * 1024 * 1024) { toast.error(`${f.name}: imagem acima de 5 MB.`); continue; }
      const r = new FileReader();
      r.onload = () => setImgs((cur) => (cur.length >= 4 ? (toast.error("Até 4 imagens por mensagem."), cur) : [...cur, { url: String(r.result), mediaType: f.type }]));
      r.readAsDataURL(f);
    }
  };
  const send = (text: string) => {
    const clean = text.trim();
    if ((!clean && imgs.length === 0) || busy) return;
    void sendMessage({ text: clean || "Analise esta imagem.", files: imgs.map((i) => ({ type: "file" as const, mediaType: i.mediaType, url: i.url })) });
    setInput(""); setImgs([]);
  };
  const onSubmit = (msg: PromptInputMessage) => send(msg.text ?? "");
  const last = messages[messages.length - 1];

  return (
    <div className="flex min-h-[calc(100dvh-260px)] flex-col">
      <Conversation className="flex-1">
        <ConversationContent className="mx-auto w-full max-w-3xl">
          {messages.length === 0 ? (
            <ConversationEmptyState>
              <img src={avatar} alt="Ninja AI" width={72} height={72} className="h-[72px] w-[72px]" />
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-foreground">Fale com o Ninja AI</h2>
                <p className="max-w-md text-[13px] text-muted-foreground">Ele lê os números reais do seu projeto (últimos 30 dias) e cita a fonte de cada um, como [F2]. O que não estiver registrado, ele diz que falta.</p>
              </div>
              <div className="mt-2 grid w-full max-w-xl gap-2 sm:grid-cols-2">
                {SUGGESTIONS.map((s) => (
                  <button key={s} type="button" onClick={() => send(s)} className="rounded-xl border border-border bg-card/40 px-3 py-2.5 text-left text-[12px] text-foreground/80 transition hover:border-primary/50 hover:text-foreground">{s}</button>
                ))}
              </div>
            </ConversationEmptyState>
          ) : (
            messages.map((m) => (
              <Message key={m.id} from={m.role}>
                {m.role === "assistant" && <img src={avatar} alt="" width={28} height={28} className="h-7 w-7" />}
                <MessageContent className="group-[.is-user]:bg-[var(--primary)] group-[.is-user]:text-[var(--primary-foreground)]">
                  {m.parts.map((part, i) => {
                    if (part.type === "text") return m.role === "assistant" ? <MessageResponse key={i} isAnimating={busy && m.id === last?.id}>{part.text}</MessageResponse> : <p key={i} className="whitespace-pre-wrap">{part.text}</p>;
                    if (part.type === "file" && part.mediaType.startsWith("image/")) return <img key={i} src={part.url} alt="Imagem enviada" className="max-h-48 rounded-lg" />;
                    if (part.type === "reasoning" && part.text.trim()) return (
                      <Reasoning key={i} isStreaming={busy && m.id === last?.id && i === m.parts.length - 1} defaultOpen={false}>
                        <ReasoningTrigger getThinkingMessage={(streaming) => streaming ? <Shimmer duration={1}>Pensando…</Shimmer> : <p>Ver raciocínio</p>} />
                        <ReasoningContent>{part.text}</ReasoningContent>
                      </Reasoning>
                    );
                    return null;
                  })}
                </MessageContent>
              </Message>
            ))
          )}
          {status === "submitted" && <Message from="assistant"><img src={avatar} alt="" width={28} height={28} className="h-7 w-7" /><MessageContent><Shimmer duration={1.2}>Lendo seus números…</Shimmer></MessageContent></Message>}
          {error && status === "error" && <p className="rounded-lg border border-amber-400/30 bg-amber-500/[.06] px-3 py-2 text-[12px] text-amber-200">{errorText(error)}</p>}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="sticky bottom-0 mx-auto w-full max-w-3xl bg-background/90 pb-3 pt-2 backdrop-blur">
        {imgs.length > 0 && (
          <div className="mb-2 flex gap-2">
            {imgs.map((im, i) => (
              <div key={i} className="relative">
                <img src={im.url} alt={`Imagem ${i + 1}`} className="h-16 w-16 rounded-lg border border-border object-cover" />
                <button type="button" aria-label="Remover imagem" onClick={() => setImgs((c) => c.filter((_, j) => j !== i))} className="absolute -right-1.5 -top-1.5 rounded-full border border-border bg-background p-0.5"><X size={12} /></button>
              </div>
            ))}
          </div>
        )}
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden onChange={(e) => { addFiles(e.currentTarget.files); e.currentTarget.value = ""; }} />
        <PromptInput onSubmit={onSubmit}>
          <PromptInputTextarea onPaste={(e) => { const f = Array.from(e.clipboardData.files); if (f.length) { e.preventDefault(); addFiles(f); } }} ref={textareaRef} autoFocus value={input} onChange={(e) => { const v = e.currentTarget.value; if (v && !input && !busy) emitPromax({ type: "chat", phase: "typing" }); setInput(v); }} placeholder="Pergunte sobre suas vendas, anúncios, produtos…" maxLength={4000} />
          <PromptInputFooter className="justify-between">
            <button type="button" aria-label="Enviar imagem" title="Enviar imagem (até 4)" onClick={() => fileRef.current?.click()} className="ml-1 rounded-md p-1.5 text-muted-foreground hover:text-foreground"><ImagePlus size={16} /></button>
            <span className="flex-1 pl-2 text-[10px] text-muted-foreground">Feito com IA. Confira antes de agir — ela só conversa, não altera nada.</span>
            <PromptInputSubmit status={status} onStop={stop} disabled={!busy && !input.trim() && imgs.length === 0} />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </div>
  );
}

function ConversationPage() {
  const { data: project, isLoading: projectLoading } = useCurrentProject();
  const projectId = project?.projectId ?? null;
  const load = useServerFn(loadNinjaChat);
  const clear = useServerFn(clearNinjaChat);
  const qc = useQueryClient();
  const [version, setVersion] = useState(0);

  const history = useQuery({
    queryKey: ["ninja-ai-chat", projectId, version],
    enabled: !!projectId,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    queryFn: () => load({ data: { projectId: projectId! } }),
  });

  const wipe = useMutation({
    mutationFn: () => clear({ data: { projectId: projectId! } }),
    onSuccess: () => {
      qc.removeQueries({ queryKey: ["ninja-ai-chat", projectId] });
      setVersion((v) => v + 1);
      toast.success("Conversa apagada");
    },
    onError: () => toast.error("Não foi possível apagar a conversa."),
  });

  return (
    <AppShell>
      <main className="px-3 pb-4 pt-4 sm:px-5 lg:px-7">
        <PageHeader
          eyebrow="NINJA AI // CONVERSA"
          title="Conversa"
          description="Pergunte sobre o seu negócio. As respostas usam só os números reais do projeto e mostram de onde vem cada um."
        />
        {projectId && (
          <div className="-mt-4 mb-2 flex flex-wrap items-center justify-end gap-2">
              <Link to="/intelligence" className="rounded-lg border border-white/10 px-3 py-2 text-[11px] text-slate-300 hover:border-red-400/30">Sala de controle</Link>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button type="button" disabled={wipe.isPending} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-[11px] text-slate-300 hover:border-red-400/30 disabled:opacity-40"><Trash2 size={13} /> Apagar conversa</button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Apagar a conversa?</AlertDialogTitle>
                    <AlertDialogDescription>Todas as mensagens desta conversa somem para sempre. Os dados do projeto não mudam.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={() => wipe.mutate()}>Apagar</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
        )}

        {!projectLoading && !projectId && <p className="mt-4 text-[12px] text-amber-300">Crie ou escolha um projeto para conversar com o Ninja AI.</p>}
        {history.isLoading && <p className="mt-6 inline-flex items-center gap-2 text-[12px] text-slate-400"><Loader2 size={14} className="animate-spin" /> Carregando a conversa…</p>}
        {history.isError && <p className="mt-4 rounded-xl border border-amber-400/30 bg-amber-500/[.06] p-3 text-[12px] text-amber-200">Não foi possível carregar a conversa. Recarregue a página.</p>}
        {projectId && history.data && (
          <ChatWindow key={`${projectId}-${version}`} projectId={projectId} initialMessages={JSON.parse(history.data.messagesJson) as UIMessage[]} />
        )}
      </main>
    </AppShell>
  );
}
