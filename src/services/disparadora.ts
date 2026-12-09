/**
 * Sessão Disparadora Ninja — regras puras.
 *
 * A plataforma nunca publica sozinha. A extensão assistente abre o compositor
 * oficial do canal e o dono confirma o "publicar"; cada envio é registrado.
 * Kwai não tem envio web/API aberta; grupos do Facebook são só os que o dono
 * já participa, sem pedido automático de entrada.
 */

export type DisparadoraChannel =
  | "tiktok"
  | "kwai"
  | "facebook_page"
  | "facebook_group"
  | "instagram"
  | "youtube";

export type SessionStatus = "draft" | "running" | "paused" | "stopped";
export type ItemStatus = "pending" | "published" | "skipped" | "failed";
export type MediaType = "none" | "image" | "video";

export type ChannelInfo = {
  id: DisparadoraChannel;
  label: string;
  /** Página oficial onde o dono confirma a publicação; null = só pelo app. */
  composer: string | null;
  note: string;
};

export const DISPARADORA_CHANNELS: readonly ChannelInfo[] = [
  {
    id: "tiktok",
    label: "TikTok",
    composer: "https://www.tiktok.com/upload",
    note: "Abre o envio oficial; você escolhe o arquivo e confirma o publicar.",
  },
  {
    id: "instagram",
    label: "Instagram",
    composer: "https://www.instagram.com/",
    note: "Abre o Instagram; você escolhe a mídia e confirma o publicar.",
  },
  {
    id: "facebook_page",
    label: "Página do Facebook",
    composer: "https://www.facebook.com/",
    note: "Publique como Página; você confirma o publicar.",
  },
  {
    id: "facebook_group",
    label: "Grupo do Facebook",
    composer: "https://www.facebook.com/groups/",
    note: "Só grupos em que você já participa; sem pedido automático de entrada.",
  },
  {
    id: "kwai",
    label: "Kwai",
    composer: null,
    note: "O Kwai não tem envio web nem API aberta; publique pelo app do Kwai.",
  },
  {
    id: "youtube",
    label: "YouTube",
    composer: "https://studio.youtube.com/",
    note: "Abre o YouTube Studio; você confirma o publicar.",
  },
];

const channelById = new Map(DISPARADORA_CHANNELS.map((c) => [c.id, c]));

export function channelInfo(id: DisparadoraChannel): ChannelInfo {
  return (
    channelById.get(id) ?? {
      id,
      label: id,
      composer: null,
      note: "Canal sem compositor oficial conhecido; publique manualmente.",
    }
  );
}

export const SESSION_STATUS_LABEL: Record<SessionStatus, string> = {
  draft: "Rascunho",
  running: "Rodando",
  paused: "Pausada",
  stopped: "Parada",
};

export const ITEM_STATUS_LABEL: Record<ItemStatus, string> = {
  pending: "Na fila",
  published: "Publicado",
  skipped: "Pulado",
  failed: "Falhou",
};

export type SessionInput = {
  name: string;
  minGapSeconds: number;
  maxGapSeconds: number;
};

export type ItemInput = {
  channel: DisparadoraChannel;
  body: string;
  mediaType: MediaType;
  mediaUrl: string;
  creatorAssetId: string | null;
  targetLabel: string;
  targetUrl: string;
};

export function isDisparadoraChannel(value: unknown): value is DisparadoraChannel {
  return typeof value === "string" && channelById.has(value as DisparadoraChannel);
}

function isHttps(value: string): boolean {
  try {
    return new URL(value.trim()).protocol === "https:";
  } catch {
    return false;
  }
}

export function validateSession(input: SessionInput): Partial<Record<keyof SessionInput, string>> {
  const errors: Partial<Record<keyof SessionInput, string>> = {};
  const name = input.name.trim();
  if (name.length < 2) errors.name = "Dê um nome com pelo menos 2 caracteres.";
  else if (name.length > 120) errors.name = "Use até 120 caracteres.";
  if (!Number.isFinite(input.minGapSeconds) || input.minGapSeconds < 10) {
    errors.minGapSeconds = "O mínimo é 10 segundos.";
  } else if (input.minGapSeconds > 86400) {
    errors.minGapSeconds = "O mínimo é 24 horas.";
  }
  if (!Number.isFinite(input.maxGapSeconds) || input.maxGapSeconds < 10) {
    errors.maxGapSeconds = "O máximo é 10 segundos.";
  } else if (input.maxGapSeconds > 86400) {
    errors.maxGapSeconds = "O máximo é 24 horas.";
  } else if (input.maxGapSeconds < input.minGapSeconds) {
    errors.maxGapSeconds = "O máximo não pode ser menor que o mínimo.";
  }
  return errors;
}

export function validateItem(input: ItemInput): Partial<Record<keyof ItemInput, string>> {
  const errors: Partial<Record<keyof ItemInput, string>> = {};
  if (!isDisparadoraChannel(input.channel)) errors.channel = "Escolha um canal.";
  const body = input.body.trim();
  if (!body) errors.body = "Escreva a descrição do post.";
  else if (body.length > 5000) errors.body = "Use até 5.000 caracteres.";
  if (input.mediaType !== "none") {
    const hasAsset = Boolean(input.creatorAssetId);
    const hasUrl = input.mediaUrl.trim().length > 0;
    if (!hasAsset && !hasUrl) errors.mediaUrl = "Escolha um arquivo do cofre ou cole um link https.";
    else if (!hasAsset && !isHttps(input.mediaUrl)) errors.mediaUrl = "O link da mídia precisa começar com https://";
  }
  if (input.targetUrl.trim() && !isHttps(input.targetUrl)) {
    errors.targetUrl = "O link do destino precisa começar com https://";
  }
  return errors;
}

export function hasErrors(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some(Boolean);
}

/** Intervalo aleatório entre mínimo e máximo, em milissegundos. */
export function nextGapMs(minSeconds: number, maxSeconds: number, random: () => number = Math.random): number {
  const min = Math.max(10, Math.floor(Number.isFinite(minSeconds) ? minSeconds : 10));
  const max = Math.max(min, Math.floor(Number.isFinite(maxSeconds) ? maxSeconds : min));
  const span = max - min;
  const roll = Math.min(0.999999, Math.max(0, random()));
  return (min + Math.floor(roll * (span + 1))) * 1000;
}

export type QueueItem = { id: string; position: number; status: ItemStatus };

/** Próximo item na ordem da fila; null quando não há pendente. */
export function nextPendingItem<T extends QueueItem>(items: readonly T[]): T | null {
  const pending = items.filter((i) => i.status === "pending");
  if (!pending.length) return null;
  return pending.reduce((best, item) => (item.position < best.position ? item : best), pending[0]!);
}

/** A volta terminou quando todo item já foi publicado ou pulado. */
export function cycleComplete(items: readonly { status: ItemStatus }[]): boolean {
  return items.length > 0 && items.every((i) => i.status === "published" || i.status === "skipped");
}

/** Uma sessão só avança quando está rodando. */
export function canRun(status: SessionStatus): boolean {
  return status === "running";
}

/**
 * Reabre a volta quando `loop` está ligado: devolve os itens concluídos como
 * pendentes, preservando o histórico em disparadora_runs.
 */
export function reopenCycle<T extends { status: ItemStatus }>(items: readonly T[]): T[] {
  if (!cycleComplete(items)) return items.map((i) => ({ ...i }));
  return items.map((i) => ({ ...i, status: "pending" as ItemStatus }));
}
