import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "@tanstack/react-router";
import MascoteNinja from "./MascoteNinja";
import { getFreshAccessToken } from "@/lib/session-retry";
import { useCurrentProject } from "@/lib/ninja-data";

const SEM_CREDITO = "Os créditos de IA do espaço de trabalho acabaram. Adicione créditos para eu voltar a responder.";
const NAO_CONECTADA = "A Ninja AI ainda não está conectada. Veja Ninja AI > Sala de controle.";

/** Liga o MascoteNinja à conversa real da Ninja AI (mesma conversa salva do projeto atual). */
export function MascoteNinjaMount() {
  const location = useLocation();
  const navigate = useNavigate();
  const { data: project } = useCurrentProject();
  const projectId = project?.projectId ?? null;

  const perguntar = useCallback(async (texto: string, ctx: { rota: string }) => {
    if (!projectId) return "Crie ou escolha um projeto para conversarmos.";
    const token = await getFreshAccessToken();
    const res = await fetch("/api/ninja-ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ projectId, message: { id: crypto.randomUUID(), text: `${texto}\n\n(Tela atual: ${ctx.rota})` } }),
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
  }, [projectId]);

  // Portal no <body>: dentro do shell, efeitos com transform/filter viram o "chão" do position:fixed e o mascote caía para fora da tela.
  const [alvo, setAlvo] = useState<HTMLElement | null>(null);
  useEffect(() => { setAlvo(document.body); }, []);
  if (!alvo) return null;
  return createPortal(<MascoteNinja rota={location.pathname} onPerguntar={perguntar} onAbrirConversa={() => void navigate({ to: "/conversa-ia" })} />, alvo);
}
