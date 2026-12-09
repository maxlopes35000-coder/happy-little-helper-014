/**
 * Publicação oficial por canal — o que a API de cada plataforma permite hoje.
 *
 * Este módulo é só a matriz de verdades e a base para o publicador no servidor.
 * Nada aqui publica: o envio automático só liga depois de o dono conectar o app
 * oficial (Meta/TikTok/Google) e guardar o token no servidor. Enquanto não houver
 * conexão, o estado é "aguardando conexão" — nunca "conectado".
 */

import type { DisparadoraChannel } from "./disparadora";

export type PublishingMode = "official" | "assisted" | "unavailable";

export type ChannelCapability = {
  channel: DisparadoraChannel;
  label: string;
  mode: PublishingMode;
  /** Verdadeiro só quando o envio pode rodar no servidor, sem navegador aberto. */
  serverSide: boolean;
  /** O que falta para ligar o envio oficial (texto curto e verificável). */
  requirement: string;
};

export const PUBLISHING_CAPABILITIES: readonly ChannelCapability[] = [
  {
    channel: "instagram",
    label: "Instagram",
    mode: "official",
    serverSide: true,
    requirement:
      "App Meta + conta Business/Creator + permissão de publicação de conteúdo. Aguardando conexão.",
  },
  {
    channel: "facebook_page",
    label: "Página do Facebook",
    mode: "official",
    serverSide: true,
    requirement:
      "App Meta + permissão de publicar na Página (pages_manage_posts). Aguardando conexão.",
  },
  {
    channel: "youtube",
    label: "YouTube",
    mode: "official",
    serverSide: true,
    requirement:
      "OAuth do Google + envio pela API de Dados (consome cota de upload). Aguardando conexão.",
  },
  {
    channel: "tiktok",
    label: "TikTok",
    mode: "official",
    serverSide: false,
    requirement:
      "API de publicação existe, mas o modo sem auditoria só publica em modo privado e com limite baixo. Aguardando auditoria; até lá, só assistido.",
  },
  {
    channel: "facebook_group",
    label: "Grupo do Facebook",
    mode: "assisted",
    serverSide: false,
    requirement:
      "A API de publicação em grupos foi removida em 22/04/2024. Só manual, nos grupos em que você já participa.",
  },
  {
    channel: "kwai",
    label: "Kwai",
    mode: "assisted",
    serverSide: false,
    requirement:
      "O Kwai não tem API aberta de publicação orgânica. Só pelo app do Kwai, com marcação manual.",
  },
];

const byChannel = new Map(PUBLISHING_CAPABILITIES.map((item) => [item.channel, item]));

export function capabilityOf(channel: DisparadoraChannel): ChannelCapability {
  return (
    byChannel.get(channel) ?? {
      channel,
      label: channel,
      mode: "assisted",
      serverSide: false,
      requirement: "Canal sem API oficial conhecida; publique manualmente.",
    }
  );
}

export function serverSideChannels(): DisparadoraChannel[] {
  return PUBLISHING_CAPABILITIES.filter((item) => item.serverSide).map((item) => item.channel);
}

export const MODE_LABEL: Record<PublishingMode, string> = {
  official: "API oficial",
  assisted: "Assistido",
  unavailable: "Indisponível",
};

/** O modo assistido (extensão) funciona hoje; o oficial só depois de conectar o app. */
export function canAutomateNow(channel: DisparadoraChannel, connected: boolean): boolean {
  const item = capabilityOf(channel);
  return item.mode === "official" && item.serverSide && connected;
}
