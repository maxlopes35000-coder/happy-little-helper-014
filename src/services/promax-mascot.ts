/**
 * PROMAX mascot rules (pure). The mascot only reflects what really happens in the app: it never
 * shows numbers, never claims an action ran and never promises results.
 */
export type PromaxState =
  | "welcome"
  | "idle"
  | "listening"
  | "thinking"
  | "speaking"
  | "success"
  | "warning"
  | "error"
  | "discovery"
  | "sleeping";

export type PromaxEvent =
  | { type: "mount"; firstVisitThisSession: boolean }
  | { type: "interact" }
  | { type: "inactive"; idleMs: number }
  | { type: "chat"; phase: "typing" | "submitted" | "streaming" | "ready" | "error" }
  | { type: "signal"; kind: "success" | "warning" | "error" | "discovery" }
  | { type: "timeout" };

/** After this long without any interaction the mascot naps. */
export const SLEEP_AFTER_MS = 120_000;

/** Transient states fall back to idle after this long. */
export const TRANSIENT_MS: Partial<Record<PromaxState, number>> = {
  welcome: 3200,
  success: 2600,
  warning: 4200,
  error: 4200,
  discovery: 3600,
};

export function nextPromaxState(current: PromaxState, event: PromaxEvent): PromaxState {
  switch (event.type) {
    case "mount":
      return event.firstVisitThisSession ? "welcome" : "idle";
    case "interact":
      // Any touch wakes it up; it does not interrupt an answer in progress.
      return current === "thinking" || current === "speaking" ? current : current === "sleeping" ? "welcome" : current === "listening" ? "listening" : "idle";
    case "inactive":
      if (current === "thinking" || current === "speaking") return current;
      return event.idleMs >= SLEEP_AFTER_MS ? "sleeping" : current;
    case "chat":
      if (event.phase === "typing") return "listening";
      if (event.phase === "submitted") return "thinking";
      if (event.phase === "streaming") return "speaking";
      if (event.phase === "error") return "error";
      return current === "speaking" || current === "thinking" ? "success" : "idle";
    case "signal":
      return event.kind;
    case "timeout":
      return TRANSIENT_MS[current] ? "idle" : current;
  }
}

export const STATE_LABEL: Record<PromaxState, string> = {
  welcome: "Pronto para a missão",
  idle: "Em guarda",
  listening: "Ouvindo",
  thinking: "Analisando",
  speaking: "Respondendo",
  success: "Feito",
  warning: "Atenção",
  error: "Algo falhou",
  discovery: "Achado novo",
  sleeping: "Descansando",
};

/** Contextual tips per workspace. They describe what the screen does — never numbers or promises. */
export const SECTION_TIPS: Record<string, string[]> = {
  overview: [
    "Aqui fica o resumo do dia. Comece pelos alertas: eles mostram o que pede ação primeiro.",
    "Fixe na estrela os espaços que você mais usa para chegar neles em um clique.",
  ],
  ai: [
    "Pergunte sobre seu negócio: eu respondo com os números do seu projeto e mostro a fonte de cada um.",
    "Quando faltar um dado, eu digo o que falta cadastrar em vez de chutar.",
  ],
  radar: [
    "Gire o globo e clique num país para ver o que está em alta lá.",
    "Cada ponto do globo vem de uma fonte real. Veja a aba Fontes para saber quando foi a última coleta.",
  ],
  offers: [
    "Compare a oferta com a sua margem antes de copiar a ideia.",
    "Salve só ofertas com fonte clara; sem fonte, fica como referência.",
    "Teste uma oferta por vez para saber o que funcionou.",
  ],
  gateways: [
    "Venda real só conta depois que a plataforma confirmar o pagamento.",
    "Confira se o aviso de venda (webhook) está ligado para cada plataforma.",
    "Saques e transferências nunca são feitos por aqui.",
  ],
  "ads-library": [
    "Salve anúncios que te chamaram atenção e use Modelar para estudar a estrutura, sem copiar.",
  ],
  campaigns: [
    "Defina um teto de orçamento antes de qualquer campanha. Nada é gasto sem a sua aprovação.",
    "A Publicação gratuita monta uma fila de posts orgânicos: você posta e marca como feito.",
  ],
  creator: [
    "Seus vídeos e imagens ficam no Cofre de mídia, prontos para reaproveitar.",
  ],
  factory: [
    "Antes de vender um produto, confira os direitos na aba Candidatos e direitos.",
    "O Caçador ajuda a achar temas; a criação do PDF fica em Criar e lançar.",
  ],
  seo: [
    "Gere páginas de SEO e publique no seu próprio site. A indexação depende do Google.",
  ],
  sales: [
    "Cadastre o custo de cada produto para ver o lucro de verdade em Lucro e custos.",
    "Em Clientes você acompanha cada contato e o histórico de compras.",
  ],
  data: [
    "O Funil mostra onde as pessoas desistem. Etapa sem registro aparece como 'não medido', não como zero.",
  ],
  automation: [
    "Automações sempre pedem sua aprovação antes de enviar mensagens.",
  ],
  integrations: [
    "Um card só fica 'Conectado' depois de um teste real. Use Testar conexões para conferir.",
  ],
  dev: [
    "Aqui cada parte da engenharia mostra se está pronta, parcial ou ausente, sempre com o motivo.",
    "Agentes como Codex e Claude Code funcionam no seu computador; o app não os controla sem uma ponte autorizada.",
    "Nada fica verde só porque uma chave existe: precisa de teste real.",
  ],
  security: [
    "Veja quem fez o quê na Auditoria. Só donos podem mexer em outros donos.",
  ],
  settings: [
    "Em Aparência você controla os efeitos visuais e pode me deixar mais calmo.",
  ],
  help: [
    "O Glossário explica cada termo da plataforma em português simples.",
  ],
};

export const GENERIC_TIPS = [
  "Use Ctrl+K para buscar qualquer tela da plataforma.",
  "Me arraste para onde quiser na tela. Eu lembro da posição.",
  "Pode falar comigo aqui mesmo, em qualquer aba: a conversa fica salva e eu lembro dela.",
];

export function tipsFor(moduleId: string | undefined): string[] {
  const own = (moduleId && SECTION_TIPS[moduleId]) || [];
  return [...own, ...GENERIC_TIPS];
}

/** Keep the mascot fully inside the viewport (used after drag and on resize). */
export function clampPosition(
  pos: { x: number; y: number },
  size: { w: number; h: number },
  viewport: { w: number; h: number },
  margin = 8,
): { x: number; y: number } {
  const maxX = Math.max(margin, viewport.w - size.w - margin);
  const maxY = Math.max(margin, viewport.h - size.h - margin);
  return {
    x: Math.min(Math.max(pos.x, margin), maxX),
    y: Math.min(Math.max(pos.y, margin), maxY),
  };
}

export type StoredMascot = { x: number; y: number; minimized: boolean; hidden: boolean };

export function parseStoredMascot(raw: unknown): StoredMascot | null {
  if (!raw || typeof raw !== "object") return null;
  const v = raw as Record<string, unknown>;
  if (typeof v.x !== "number" || typeof v.y !== "number" || !Number.isFinite(v.x) || !Number.isFinite(v.y)) return null;
  return { x: v.x, y: v.y, minimized: v.minimized === true, hidden: v.hidden === true };
}

/** Browser event name other screens use to tell the mascot what is happening. */
export const PROMAX_EVENT = "promax:event";

export function emitPromax(event: PromaxEvent) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<PromaxEvent>(PROMAX_EVENT, { detail: event }));
}
