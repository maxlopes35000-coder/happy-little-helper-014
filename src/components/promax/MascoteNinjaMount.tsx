import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "@tanstack/react-router";
import MascoteNinja from "./MascoteNinja";
import { getFreshAccessToken } from "@/lib/session-retry";
import { useCurrentProject } from "@/lib/ninja-data";
import { useServerFn } from "@tanstack/react-start";
import { loadNinjaChat } from "@/lib/ninja-ai-chat.functions";
import { type ChatMessage } from "@/services/ninja-ai-chat";
import { textoDaBolha } from "@/services/chat-display";
import { askProjectBrain, getBrainOverview } from "@/lib/project-brain.functions";

/** Perguntas rápidas do Cérebro do Projeto (A8): respondidas com o repositório do GitHub, nunca inventadas. */
const REPO_PERGUNTAS = ["O que mudou hoje?", "O que está quebrado?", "Escreva meu próximo prompt para a Lovable", "Onde fica isso?"] as const;

const DEBUG_MOVS = ["estrela", "poder", "espacate", "paradamao", "chute", "lutasombra", "teleporte", "mortal", "acenar"] as const;

const SEM_CREDITO = "O provedor gratuito está indisponível agora. Tente novamente mais tarde; nenhuma cobrança foi iniciada.";
const NAO_CONECTADA = "A Ninja AI ainda não está conectada. Veja Ninja AI > Sala de controle.";

/** Liga o MascoteNinja à conversa real da Ninja AI (mesma conversa salva do projeto atual). */
export function MascoteNinjaMount() {
  const location = useLocation();
  const navigate = useNavigate();
  const { data: project } = useCurrentProject();
  const projectId = project?.projectId ?? null;

  const loadHistory = useServerFn(loadNinjaChat);
  const carregarHistorico = useCallback(async () => {
    if (!projectId) return [];
    const result = await loadHistory({ data: { projectId } });
    const messages = JSON.parse(result.messagesJson) as ChatMessage[];
    return messages.map(m => ({ de: m.role === 'user' ? 'eu' as const : 'pm' as const, t: m.parts.filter(p => p.type === 'text').map(p => textoDaBolha(String(p.text ?? '')).texto).join('') }));
  }, [projectId, loadHistory]);
  const overview = useServerFn(getBrainOverview);
  const ask = useServerFn(askProjectBrain);

  const perguntarRepo = useCallback(async (texto: string, rota: string): Promise<string> => {
    if (!projectId) return "Crie ou escolha um projeto para conversarmos.";
    try {
      if (texto === "Escreva meu próximo prompt para a Lovable") {
        void navigate({ to: "/cerebro-projeto", search: { aba: "briefing" } });
        return "Abri o Cérebro do Projeto na parte de briefing: escreva o objetivo e eu monto o prompt citando arquivos reais.";
      }
      if (texto === "Onde fica isso?") {
        const r = await ask({ data: { projectId, question: `Onde fica no código a tela ${rota}? rota ${rota.replace(/^\//, "")}` } });
        const refs = r.citations.slice(0, 3).map((c) => `${c.path}:${c.lineStart}-${c.lineEnd}`).join(", ");
        return r.unavailable ? `${r.answer}${refs ? ` Arquivos encontrados: ${refs}.` : ""}` : r.answer;
      }
      const o = await overview({ data: { projectId } });
      if (!o.connected) return "O GitHub ainda não está conectado. Abra Ninja AI > Cérebro do Projeto para conectar.";
      if (texto === "O que mudou hoje?") {
        if (!o.commitsOk) return "Não consegui ler as mudanças no GitHub agora.";
        if (!o.recent.length) return "Nenhuma mudança publicada no repositório nas últimas 24 horas.";
        return `${o.recent.length} mudança(s) nas últimas 24h: ` + o.recent.slice(0, 5).map((c) => `${c.message} (${c.sha})`).join("; ") + ".";
      }
      const ruins = o.map.filter((m) => m.status === "quebrado" || m.status === "parcial");
      if (!o.mapOk) return "Não consegui ler o PROGRESS.md no repositório.";
      if (!ruins.length) return "O PROGRESS.md não marca nada como quebrado ou parcial.";
      return `Pelo PROGRESS.md: ` + ruins.slice(0, 5).map((m) => `${m.titulo} (${m.status === "quebrado" ? "quebrado" : "parcial"})`).join("; ") + ". Isso é o que está escrito, não um teste novo.";
    } catch (e) {
      return e instanceof Error ? e.message : "Não consegui consultar o repositório agora.";
    }
  }, [projectId, navigate, overview, ask]);

  const perguntar = useCallback(async (texto: string, ctx: { rota: string }) => {
    if ((REPO_PERGUNTAS as readonly string[]).includes(texto)) return perguntarRepo(texto, ctx.rota);
    if (!projectId) return "Crie ou escolha um projeto para conversarmos.";
    const token = await getFreshAccessToken();
    const res = await fetch("/api/ninja-ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ projectId, message: { id: crypto.randomUUID(), text: texto }, screen: ctx.rota }),
    });
    if (!res.ok || !res.body) {
      try { const j = (await res.json()) as { error?: string }; if (j.error) return j.error; } catch { /* sem JSON */ }
      return NAO_CONECTADA;
    }
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "", out = "", erro = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const linhas = buf.split("\n"); buf = linhas.pop() ?? "";
      for (const l of linhas) {
        if (!l.startsWith("data:")) continue;
        try {
          const ev = JSON.parse(l.slice(5).trim()) as { type?: string; delta?: string; errorText?: string };
          if (ev.type === "text-delta" && ev.delta) out += ev.delta;
          if (ev.type === "error") erro = /payment|402|cr[eé]dito/i.test(ev.errorText ?? "") ? SEM_CREDITO : (ev.errorText || "");
        } catch { /* [DONE] */ }
      }
    }
    return out.trim() || erro || "Não consegui responder agora. Tente de novo em instantes.";
  }, [projectId, perguntarRepo]);

  // Portal no <body>: dentro do shell, efeitos com transform/filter viram o "chão" do position:fixed e o mascote caía para fora da tela.
  const [alvo, setAlvo] = useState<HTMLElement | null>(null);
  useEffect(() => { setAlvo(document.body); }, []);
  // D4 · ?promax=debug: botões para ver cada movimento novo
  const [debug, setDebug] = useState(false);
  const [forcar, setForcar] = useState<string | undefined>(undefined);
  useEffect(() => { setDebug(new URLSearchParams(window.location.search).get("promax") === "debug"); }, [location.search]);
  if (!alvo) return null;
  return createPortal(<>
    <MascoteNinja rota={location.pathname} extras={[...REPO_PERGUNTAS]} key={projectId ?? "no-project"} onCarregarHistorico={carregarHistorico} onPerguntar={perguntar} onAbrirConversa={() => void navigate({ to: "/conversa-ia" })} {...(forcar ? { forcar } : {})} />
    {debug && <div data-no-mascot className="fixed left-3 top-20 z-[80] flex max-w-[260px] flex-wrap gap-1.5 rounded-lg border border-slate-500/70 bg-[#0D0E12] p-2 text-xs text-slate-100">
      <p className="w-full font-semibold">Testar movimentos do PROMAX</p>
      {DEBUG_MOVS.map((m) => <button key={m} type="button" onClick={() => { setForcar(undefined); requestAnimationFrame(() => setForcar(m)); }} className={`min-h-9 rounded-md border px-2 ${forcar === m ? "border-[var(--acc)] bg-[var(--acc-suave)]" : "border-slate-500/70"}`}>{m}</button>)}
      <button type="button" onClick={() => setForcar(undefined)} className="min-h-9 rounded-md border border-slate-500/70 px-2">parar</button>
    </div>}
  </>, alvo);
}
