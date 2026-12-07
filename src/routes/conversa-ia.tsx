import { markNextAsVoice, takeVoiceFlag } from "@/lib/promax-brain-client";
import { createFileRoute, Link } from "@tanstack/react-router";
import React, { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { toast } from "sonner";
import { Camera, FileText, FolderKanban, Image as ImageIcon, Link2, Loader2, PanelRight, PanelRightClose, Trash2, Video } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { Conversation, ConversationContent, ConversationScrollButton } from "../components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "../components/ai-elements/message";
import { PromptInput, PromptInputFooter, PromptInputSubmit, PromptInputTextarea, type PromptInputMessage } from "../components/ai-elements/prompt-input";
import { Reasoning, ReasoningContent, ReasoningTrigger } from "../components/ai-elements/reasoning";
import { Shimmer } from "../components/ai-elements/shimmer";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "../components/ui/alert-dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "../components/ui/sheet";
import { Botao, botaoVariantes, Detalhes, Led, LogoMarca, Selo } from "../components/ninja-ui";
import { Emblema3D } from "../components/ninja-ui/Emblema3D";
import { useQualidade } from "../lib/design/hooks";
import { getFreshAccessToken } from "../lib/session-retry";
import { supabase } from "../integrations/supabase/client";
import { setActiveProjectId, useCurrentProject, useProjects } from "../lib/ninja-data";
import { clearNinjaChat, loadNinjaChat } from "../lib/ninja-ai-chat.functions";
import { emitPromax } from "../services/promax-mascot";
import { eAnalise, nomeProvedor, semIaLivre, textoDaBolha, type ChipAnexo } from "../services/chat-display";
import { useHandsFree, lastAssistantText, useAttachments, useSpeakReplies } from "../components/promax/ChatTools";
import { AttachButton, AttachPreview, AudioSettingsLink, HandsFreeButton, MicButton, SpeakToggle } from "../components/promax/ChatToolsButtons";
import avatar from "../assets/ninja-ai-avatar.png";
import { MODEL_HISTORY } from "@/services/ninja-ai-chat";
import { SalesPageChatResult } from "@/components/sales/SalesPageChatResult";

const TITLE = "Conversa com o Ninja AI — NINJA PROMAX";
const DESCRIPTION = "Converse com o PROMAX sobre ideias, estudos, negócios e assuntos gerais, com contexto real do projeto quando relevante.";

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

/** Sugestões rápidas que já existiam (respondidas pelo próprio chat). */
const SUGGESTIONS = [
  "Como estão minhas vendas nos últimos 30 dias?",
  "Meus anúncios estão dando retorno?",
  "O que falta cadastrar para eu ver meu lucro de verdade?",
  "Qual deve ser meu próximo passo esta semana?",
];
/** Quantas mensagens recentes a IA lê a cada resposta (mesmo número do servidor). */
const MENSAGENS_LIDAS = MODEL_HISTORY;

function errorText(error: Error): string {
  try {
    const parsed = JSON.parse(error.message) as { error?: string };
    if (parsed.error) return parsed.error;
  } catch { /* not JSON */ }
  return error.message || "Não foi possível responder agora. Tente de novo em instantes.";
}

type InfoConversa = { mensagens: number; provedor: string | null };

const ICONE_ANEXO = { imagem: ImageIcon, arquivo: FileText, link: Link2, video: Video } as const;
function ChipsAnexo({ anexos }: { anexos: ChipAnexo[] }) {
  if (!anexos.length) return null;
  return <span className="mt-1.5 flex flex-wrap gap-1.5">{anexos.map((a, i) => {
    const Icone = ICONE_ANEXO[a.tipo];
    return <span key={i} className="inline-flex max-w-[12rem] items-center gap-1 rounded-full border border-slate-500/70 bg-[#0D0E12] px-2 py-0.5 text-[11px] text-slate-100"><Icone className="size-3 shrink-0" aria-hidden /><span className="truncate">{a.nome}</span></span>;
  })}</span>;
}

function Pensando() {
  return <span className="inline-flex items-center gap-1.5 text-sm text-slate-200" role="status" aria-label="Pensando">
    {[0, 1, 2].map((i) => <span key={i} className="size-2 animate-bounce rounded-full bg-[var(--acc)]" style={{ animationDelay: `${i * 140}ms` }} />)}
    <span className="ml-1">Pensando na sua mensagem…</span>
  </span>;
}

function ChatWindow({ projectId, initialMessages, onInfo }: { projectId: string; initialMessages: UIMessage[]; onInfo: (i: InfoConversa) => void }) {
  // A question brought by the PROMAX mascot is only pre-filled: the person reviews and sends it.
  const { pergunta } = Route.useSearch();
  const [input, setInput] = useState(pergunta ?? "");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const attachRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const transport = useMemo(() => new DefaultChatTransport({
    api: "/api/ninja-ai/chat",
    prepareSendMessagesRequest: async ({ messages }) => {
      const last = messages[messages.length - 1];
      const text = last?.parts.map((p) => (p.type === "text" ? p.text : "")).join("") ?? "";
      const images = (last?.parts ?? []).flatMap((p) => (p.type === "file" && p.mediaType.startsWith("image/") ? [p.url] : []));
      const token = await getFreshAccessToken();
      return {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: { projectId, message: { id: last?.id ?? "", text, ...(images.length ? { images } : {}) }, ...(takeVoiceFlag() ? { voice: true } : {}) },
      };
    },
  }), [projectId]);

  const { messages, setMessages, sendMessage, status, stop, error, regenerate } = useChat({
    id: `ninja-ai-${projectId}`,
    messages: initialMessages,
    transport,
    onFinish: () => { window.dispatchEvent(new Event('ninja:chat-updated')); },
    onError: (e) => { if (!semIaLivre(errorText(e))) toast.error(errorText(e)); },
  });
  const busy = status === "submitted" || status === "streaming";
  const loadShared = useServerFn(loadNinjaChat);
  const busyRef = useRef(busy); busyRef.current = busy;
  useEffect(() => {
    let active = true;
    const refresh = () => { if (busyRef.current) return; void loadShared({ data: { projectId } }).then(result => { if (active && !busyRef.current) setMessages(JSON.parse(result.messagesJson) as UIMessage[]); }).catch(() => toast.error('Não foi possível atualizar o histórico compartilhado.')); };
    window.addEventListener('ninja:chat-updated', refresh);
    return () => { active = false; window.removeEventListener('ninja:chat-updated', refresh); };
  }, [projectId, loadShared, setMessages]);

  useEffect(() => {
    if (status === "ready" || status === "error") textareaRef.current?.focus();
  }, [status]);

  // Mirror the chat on the PROMAX mascot (listening / thinking / speaking / done).
  const firstStatus = useRef(true);
  useEffect(() => {
    if (firstStatus.current) { firstStatus.current = false; return; }
    emitPromax({ type: "chat", phase: status });
  }, [status]);

  const last = messages[messages.length - 1];
  const provedor = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (!m || m.role !== "assistant") continue;
      return nomeProvedor((m.metadata as { provider?: unknown } | undefined)?.provider);
    }
    return null;
  }, [messages]);
  useEffect(() => { onInfo({ mensagens: messages.length, provedor }); }, [messages.length, provedor, onInfo]);

  const att = useAttachments();
  const [voiceInput, setVoiceInput] = useState(false);
  const [mic, setMic] = useState<"idle" | "rec" | "busy">("idle");
  const [segundos, setSegundos] = useState(0);
  useEffect(() => {
    if (mic !== "rec") { setSegundos(0); return; }
    const t0 = Date.now(); const id = setInterval(() => setSegundos(Math.floor((Date.now() - t0) / 1000)), 500);
    return () => clearInterval(id);
  }, [mic]);
  const sendRef = useRef<(t: string) => void>(() => {});
  const hands = useHandsFree((t) => { markNextAsVoice(); sendRef.current(t); }, busy);
  const voice = useSpeakReplies(useMemo(() => lastAssistantText(messages), [messages]), status === "ready", hands.on && !hands.muted || voiceInput);
  sendRef.current = (t) => send(t);
  const send = (text: string) => {
    if ((!text.trim() && att.items.length === 0) || busy || att.pending > 0) return;
    void sendMessage({ text: att.composeText(text), files: att.images.map((i) => ({ type: "file" as const, mediaType: i.mediaType, url: i.url })) });
    setInput(""); att.clear();
  };
  const onSubmit = (msg: PromptInputMessage) => send(msg.text ?? "");
  const preencher = (t: string) => { setInput(t); requestAnimationFrame(() => textareaRef.current?.focus()); };
  const abrirAnexo = () => attachRef.current?.querySelector<HTMLButtonElement>("button")?.click();
  const erroTexto = error ? errorText(error) : "";

  return (
    <div data-core-chat-state={mic === "rec" || hands.phase === "ouvindo" ? "listening" : status === "submitted" || hands.phase === "pensando" ? "thinking" : status === "streaming" || hands.phase === "falando" ? "speaking" : input ? "listening" : "idle"} className="flex h-[calc(100dvh-260px)] min-h-[480px] max-h-[1400px] flex-col">
      <Conversation className="min-h-0 flex-1">
        <ConversationContent className="mx-auto w-full max-w-3xl">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-2 py-10 text-center">
              <Emblema3D secao="ninja" />
              <h2 className="text-base font-semibold text-slate-100">Fale com o Ninja AI</h2>
              <p className="max-w-md text-sm text-slate-300">Ideias, dúvidas, estudos e negócios. Vamos conversar.</p>
              <div className="mt-2 grid w-full max-w-xl gap-2 sm:grid-cols-2">
                <Botao nivel="fantasma" onClick={() => { preencher("Analise este anúncio: gancho, dor, prova, oferta e chamada para ação."); abrirAnexo(); }}>Analisar um anúncio</Botao>
                <Link to="/sazonalidade" className={botaoVariantes({ nivel: "fantasma" })}>Ideias para a data</Link>
                <Link to="/minhas-ofertas" className={botaoVariantes({ nivel: "fantasma" })}>Revisar minha oferta</Link>
                <Botao nivel="fantasma" onClick={() => preencher("Explique este erro em linguagem simples e diga o que fazer: ")}>Explicar um erro</Botao>
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <Message key={m.id} from={m.role}>
                {m.role === "assistant" && <img src={avatar} alt="" width={28} height={28} className="h-7 w-7" />}
                <MessageContent className="group-[.is-user]:bg-[image:var(--prata-metal)] group-[.is-user]:text-[#050508] group-[.is-assistant]:rounded-xl group-[.is-assistant]:border group-[.is-assistant]:border-[var(--acc)] group-[.is-assistant]:px-3 group-[.is-assistant]:py-2">
                  {m.parts.map((part, i) => {
                    if (part.type === "text") {
                      if (m.role === "assistant") return <div key={i}><MessageResponse isAnimating={busy && m.id === last?.id}>{part.text}</MessageResponse><SalesPageChatResult text={part.text} />{!(busy && m.id === last?.id) && eAnalise(part.text) && <span className="mt-2 inline-block"><Selo tipo="HIPÓTESE DA IA" /></span>}</div>;
                      const b = textoDaBolha(part.text);
                      return <div key={i}>{b.texto && <p className="whitespace-pre-wrap">{b.texto}</p>}<ChipsAnexo anexos={b.anexos} /></div>;
                    }
                    if (part.type === "file" && part.mediaType.startsWith("image/")) return <img key={i} src={part.url} alt="Imagem enviada" className="max-h-48 rounded-lg" />;
                    if (part.type === "reasoning" && part.text.trim()) return (
                      <Reasoning key={i} isStreaming={busy && m.id === last?.id && i === m.parts.length - 1} defaultOpen={false}>
                        <ReasoningTrigger getThinkingMessage={(streaming) => streaming ? <Shimmer duration={1}>Pensando…</Shimmer> : <p>Ver raciocínio</p>} />
                        <ReasoningContent>{part.text}</ReasoningContent>
                      </Reasoning>
                    );
                    return null;
                  })}
                  {m.role === "assistant" && m.id === last?.id && !busy && nomeProvedor((m.metadata as { provider?: unknown } | undefined)?.provider) && (
                    <span className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-300">
                      <LogoMarca id={String((m.metadata as { provider?: unknown }).provider)} tamanho={20} />
                      <Led id="ninja-cota" estado="ok" rotulo={`Respondido por ${nomeProvedor((m.metadata as { provider?: unknown }).provider)}`} />
                    </span>
                  )}
                </MessageContent>
              </Message>
            ))
          )}
          {status === "submitted" && <Message from="assistant"><img src={avatar} alt="" width={28} height={28} className="h-7 w-7" /><MessageContent><Pensando /></MessageContent></Message>}
          {error && status === "error" && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-600/70 bg-[#0D0E12] p-3 text-sm">
              {semIaLivre(erroTexto)
                ? <Led id="ninja-sem-ia" estado="espera" rotulo="Sem IA grátis livre agora" detalhe="o pedido não entrou em fila" tecnico={erroTexto} />
                : <Led id="ninja-erro" estado="erro" rotulo="Não respondeu" detalhe={erroTexto.slice(0, 90)} tecnico={erroTexto} />}
              <Botao nivel="prata" tamanho="pequeno" onClick={() => void regenerate()}>Tentar de novo</Botao>
            </div>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div data-no-mascot className="sticky bottom-0 mx-auto w-full max-w-3xl bg-[#050508] pb-3 pt-2">
        {!busy && !input && messages.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {SUGGESTIONS.map((s) => <button key={s} type="button" onClick={() => send(s)} className="min-h-9 rounded-full border border-slate-500/70 px-3 text-xs text-slate-100 hover:border-[var(--acc)]">{s}</button>)}
          </div>
        )}
        <AttachPreview items={att.items} onRemove={att.remove} />
        {att.pending > 0 && <span role="status" className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 size={14} className="animate-spin" />Lendo anexos…<Botao nivel="fantasma" onClick={att.clear}>Cancelar</Botao></span>}
        <AudioSettingsLink />
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { att.add(e.currentTarget.files); e.currentTarget.value = ""; }} />
        <PromptInput onSubmit={onSubmit}>
          <PromptInputTextarea onPaste={(e) => { const f = Array.from(e.clipboardData.files); if (f.length) { e.preventDefault(); att.add(f); } }} ref={textareaRef} autoFocus value={input} onChange={(e) => { const v = e.currentTarget.value; if (v && !input && !busy) emitPromax({ type: "chat", phase: "typing" }); setInput(v); }} placeholder="Converse, compartilhe uma ideia ou envie um arquivo…" maxLength={4000} className="min-h-20" />
          <PromptInputFooter className="flex-wrap justify-between gap-2">
            <span className="ml-1 flex flex-wrap items-center gap-1.5">
              <Ferramenta rotulo="Anexar"><span ref={attachRef}><AttachButton onFiles={att.add} className="h-10 w-10" /></span></Ferramenta>
              <Ferramenta rotulo="Câmera"><button type="button" aria-label="Tirar foto" onClick={() => cameraRef.current?.click()} className="grid h-10 w-10 place-items-center rounded-lg border border-border text-muted-foreground hover:text-foreground"><Camera size={16} /></button></Ferramenta>
              <Ferramenta rotulo="Voz"><MicButton disabled={busy || hands.on} className="h-10 w-10" onState={setMic} onText={(t) => { setVoiceInput(true); markNextAsVoice(); void sendMessage({ text: t }); }} /></Ferramenta>
              <SpeakToggle on={voice.on || voiceInput} onToggle={() => { voice.toggle(voiceInput); setVoiceInput(false); }} className="h-10 w-10" />
              <HandsFreeButton on={hands.on} phase={hands.phase} heard={hands.heard} onToggle={hands.toggle} muted={hands.muted} onMute={hands.toggleMute} className="h-10" />
              {mic === "rec" && <Led id="ninja-gravando" estado="erro" rotulo="Gravando" detalhe={`${String(Math.floor(segundos / 60)).padStart(2, "0")}:${String(segundos % 60).padStart(2, "0")}`} />}
            </span>
            <PromptInputSubmit status={status} onStop={stop} disabled={att.pending > 0 || (!busy && !input.trim() && att.items.length === 0)} className="h-10 w-10 bg-[var(--acc)] text-[#050508]" />
          </PromptInputFooter>
        </PromptInput>
        <p className="mt-1 px-1 text-[11px] text-slate-400">Confira informações e condições antes de publicar.</p>
      </div>
    </div>
  );
}

function Ferramenta({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return <span className="inline-flex items-center gap-1">{children}<span className="hidden text-xs text-slate-300 sm:inline">{rotulo}</span></span>;
}

function ListaProjetos({ ativo, onEscolher }: { ativo: string | null; onEscolher: (id: string) => void }) {
  const projetos = useProjects();
  if (projetos.isLoading) return <p className="inline-flex items-center gap-2 text-xs text-slate-300"><Loader2 className="size-3 animate-spin" /> Carregando projetos…</p>;
  if (projetos.isError) return <Led id="ninja-projetos" estado="erro" rotulo="Projetos não carregaram" />;
  return <ul className="space-y-1">{(projetos.data ?? []).map((p) => (
    <li key={p.id}><button type="button" onClick={() => onEscolher(p.id)} aria-current={p.id === ativo ? "true" : undefined}
      className={`flex min-h-11 w-full items-center gap-2 rounded-lg border px-2 text-left text-sm ${p.id === ativo ? "border-[var(--acc)] bg-[var(--acc-suave)] text-slate-50" : "border-transparent text-slate-200 hover:border-slate-500/70"}`}>
      <FolderKanban className="size-4 shrink-0 text-[var(--acc)]" aria-hidden /><span className="min-w-0 flex-1 truncate">{p.name}</span>
      {p.id === ativo && <span className="text-[11px] text-slate-300">aberta</span>}
    </button></li>
  ))}</ul>;
}

function SemProjeto({ onEscolher }: { onEscolher: (id: string) => void }) {
  const projetos = useProjects();
  const qc = useQueryClient();
  const [nome, setNome] = useState("");
  const [criando, setCriando] = useState(false);
  const lista = projetos.data ?? [];

  const criar = async () => {
    if (criando) return;
    setCriando(true);
    try {
      const nomeFinal = nome.trim() || "Meu primeiro projeto";
      const { error } = await supabase.rpc("create_ninja_organization", {
        p_name: nomeFinal,
        p_workspace_name: "Command Workspace",
        p_project_name: nomeFinal,
      });
      if (error) throw error;
      const { data } = await supabase
        .from("projects")
        .select("id")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      await qc.invalidateQueries({ queryKey: ["projects"] });
      await qc.invalidateQueries({ queryKey: ["current-project"] });
      setNome("");
      if (data && typeof data.id === "string") {
        onEscolher(data.id);
        toast.success("Projeto criado e aberto.");
      } else {
        toast.success("Projeto criado.");
      }
    } catch (error) {
      const motivo = error instanceof Error && error.message ? error.message.slice(0, 140) : "motivo não informado";
      toast.error(`Não foi possível criar o projeto: ${motivo}`);
    } finally {
      setCriando(false);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-600/70 bg-[#0D0E12] p-5">
      <div className="flex flex-col items-center gap-3 text-center">
        <Emblema3D secao="ninja" />
        <h2 className="text-base font-semibold text-slate-100">Nenhum projeto aberto</h2>
        <p className="max-w-md text-sm text-slate-300">
          A conversa, a memória e o contexto ficam presos a um projeto. Escolha um abaixo ou crie o primeiro agora — o Ninja AI responde na hora.
        </p>
      </div>

      {lista.length ? (
        <div className="mt-5">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-300">Abrir projeto existente</h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {lista.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onEscolher(p.id)}
                  className="flex min-h-11 w-full items-center gap-2 rounded-lg border border-slate-600/70 px-3 text-left text-sm text-slate-100 hover:border-[var(--acc)]"
                >
                  <FolderKanban className="size-4 shrink-0 text-[var(--acc)]" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{p.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-5 rounded-xl border border-slate-600/70 bg-[#050508] p-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          {lista.length ? "Ou criar outro projeto" : "Criar meu primeiro projeto"}
        </h3>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") void criar(); }}
            maxLength={80}
            placeholder="Nome do projeto (ex.: Low ticket junho)"
            aria-label="Nome do projeto"
            className="min-h-10 flex-1 rounded-lg border border-slate-600/70 bg-[#0D0E12] px-3 text-sm text-slate-100"
          />
          <Botao nivel="prata" onClick={() => void criar()} carregando={criando} textoCarregando="Criando…">
            Criar projeto
          </Botao>
        </div>
        <p className="mt-2 text-[11px] text-slate-400">
          Cria organização, espaço de trabalho e projeto de uma vez. Você pode renomear depois em Configurações.
        </p>
      </div>

      {projetos.isError ? <div className="mt-3"><Led id="ninja-projetos-erro" estado="erro" rotulo="Não foi possível listar seus projetos" detalhe="tente recarregar a página" /></div> : null}
    </section>
  );
}

function PainelContexto({ info }: { info: InfoConversa }) {
  return <div className="space-y-3 text-sm">
    <section className="space-y-1">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">Provedor</h3>
      {info.provedor
        ? <span className="flex items-center gap-2"><LogoMarca id={info.provedor} tamanho={22} /><Led id="ninja-provedor" estado="ok" rotulo={info.provedor} detalhe="respondeu agora" /></span>
        : <span className="flex items-center gap-2 text-slate-300">— <Selo tipo="INDISPONÍVEL" /></span>}
      <p className="text-xs text-slate-400">Dados do projeto só vão para Groq ou Cloudflare.</p>
    </section>
    <section className="space-y-1">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">Memória usada</h3>
      <p className="text-slate-100">{info.mensagens} mensagens nesta conversa</p>
      <p className="text-xs text-slate-400">A IA lê as {MENSAGENS_LIDAS} mais recentes a cada resposta.</p>
    </section>
    <section className="space-y-1">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">Fontes consultadas</h3>
      <ul className="list-inside list-disc text-slate-100"><li>Vendas</li><li>Campanhas</li><li>Produtos</li></ul>
      <p className="text-xs text-slate-400">Últimos 30 dias, sem dados de demonstração.</p>
    </section>
    <Detalhes titulo="Base de conhecimento">
      <p className="text-xs text-slate-300">O Cérebro do Projeto (GitHub) responde pelo mascote; esta conversa combina conhecimento geral, histórico e fatos do projeto quando relevantes.</p>
      <Link to="/cerebro-projeto" className="inline-flex min-h-9 items-center text-xs text-[var(--acc)] underline">Abrir Cérebro do Projeto</Link>
    </Detalhes>
  </div>;
}

const PONTOS = Array.from({ length: 14 }, (_, i) => ({ x: `${(i * 37 + 7) % 100}%`, dur: `${14 + (i * 5) % 11}s`, atraso: `${-(i * 2.3).toFixed(1)}s`, dx: `${((i % 5) - 2) * 18}px` }));
/** Fundo em movimento lento e calmo da conversa (decorativo; para com movimento reduzido ou efeitos desligados). */
function AmbienteConversa() {
  const q = useQualidade();
  return <div aria-hidden data-qualidade={q} className="ninja-ambiente">
    <span className="orbe o1" /><span className="orbe o2" /><span className="orbe o3" />
    <span className="onda" /><span className="onda w2" /><span className="onda w3" />
    {PONTOS.map((p, i) => <span key={i} className="ponto" style={{ "--x": p.x, "--dur": p.dur, "--atraso": p.atraso, "--dx": p.dx } as React.CSSProperties} />)}
  </div>;
}

function ConversationPage() {
  const { data: project, isLoading: projectLoading } = useCurrentProject();
  const projectId = project?.projectId ?? null;
  const load = useServerFn(loadNinjaChat);
  const clear = useServerFn(clearNinjaChat);
  const qc = useQueryClient();
  const [version, setVersion] = useState(0);
  const [info, setInfo] = useState<InfoConversa>({ mensagens: 0, provedor: null });
  const [contextoAberto, setContextoAberto] = useState(true);
  const [gaveta, setGaveta] = useState<"projetos" | "contexto" | null>(null);

  const history = useQuery({
    queryKey: ["ninja-ai-chat", projectId, version],
    enabled: !!projectId,
    staleTime: 0,
    refetchOnWindowFocus: false,
    queryFn: () => load({ data: { projectId: projectId ?? "" } }),
  });

  const wipe = useMutation({
    mutationFn: () => clear({ data: { projectId: projectId ?? "" } }),
    onSuccess: () => {
      qc.removeQueries({ queryKey: ["ninja-ai-chat", projectId] });
      setVersion((v) => v + 1);
      toast.success("Conversa apagada");
    },
    onError: () => toast.error("Não foi possível apagar a conversa."),
  });

  const escolherProjeto = (id: string) => {
    setActiveProjectId(id);
    void qc.invalidateQueries({ queryKey: ["current-project"] });
    setVersion((v) => v + 1);
    setGaveta(null);
  };

  return (
    <AppShell>
      <main data-secao="ninja" className="relative px-3 pb-4 pt-4 sm:px-5 lg:px-7">
        <AmbienteConversa />
        <PageHeader eyebrow="NINJA AI // CONVERSA" title="Conversa com o Ninja AI" description="Ideias, dúvidas e negócios — com o PROMAX." />
        <div className="-mt-4 mb-3 flex flex-wrap items-center justify-end gap-2">
          <Botao nivel="fantasma" tamanho="pequeno" className="lg:hidden" onClick={() => setGaveta("projetos")}><FolderKanban className="size-4" />Projetos</Botao>
          <Botao nivel="fantasma" tamanho="pequeno" className="2xl:hidden" onClick={() => setGaveta("contexto")}><PanelRight className="size-4" />Contexto</Botao>
          <Botao nivel="fantasma" tamanho="pequeno" className="hidden 2xl:inline-flex" onClick={() => setContextoAberto((v) => !v)} aria-expanded={contextoAberto}>{contextoAberto ? <PanelRightClose className="size-4" /> : <PanelRight className="size-4" />}{contextoAberto ? "Recolher contexto" : "Mostrar contexto"}</Botao>
          <Link to="/intelligence" className={botaoVariantes({ nivel: "fantasma", tamanho: "pequeno" })}>Sala de controle</Link>
          {projectId && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Botao nivel="perigo" tamanho="pequeno" disabled={wipe.isPending}><Trash2 className="size-3.5" /> Apagar conversa</Botao>
              </AlertDialogTrigger>
              <AlertDialogContent data-no-mascot>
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
          )}
        </div>

        <div className={`grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)] ${contextoAberto ? "2xl:grid-cols-[220px_minmax(0,1fr)_280px]" : ""}`}>
          <aside className="hidden self-start rounded-xl border border-slate-600/70 bg-[#0D0E12] p-3 lg:block">
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-300">Conversas por projeto</h2>
            <ListaProjetos ativo={projectId} onEscolher={escolherProjeto} />
          </aside>

          <section className="min-w-0">
            {!projectLoading && !projectId && <SemProjeto onEscolher={escolherProjeto} />}
            {history.isLoading && <p className="mt-6 inline-flex items-center gap-2 text-sm text-slate-300"><Loader2 size={14} className="animate-spin" /> Carregando a conversa…</p>}
            {history.isError && <Led id="ninja-historico" estado="erro" rotulo="A conversa não carregou" detalhe="recarregue a página" />}
            {projectId && history.data && (
              <ChatWindow key={`${projectId}-${version}`} projectId={projectId} onInfo={setInfo} initialMessages={JSON.parse(history.data.messagesJson) as UIMessage[]} />
            )}
          </section>

          {contextoAberto && (
            <aside className="hidden self-start rounded-xl border border-slate-600/70 bg-[#0D0E12] p-3 2xl:block">
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-300">Contexto</h2>
              <PainelContexto info={info} />
            </aside>
          )}
        </div>

        <Sheet open={gaveta !== null} onOpenChange={(o) => !o && setGaveta(null)}>
          <SheetContent side={gaveta === "projetos" ? "left" : "right"} data-no-mascot className="w-[min(88vw,320px)] bg-[#0D0E12]">
            <SheetHeader><SheetTitle>{gaveta === "projetos" ? "Conversas por projeto" : "Contexto"}</SheetTitle></SheetHeader>
            <div className="px-4 pb-4">{gaveta === "projetos" ? <ListaProjetos ativo={projectId} onEscolher={escolherProjeto} /> : <PainelContexto info={info} />}</div>
          </SheetContent>
        </Sheet>
      </main>
    </AppShell>
  );
}
