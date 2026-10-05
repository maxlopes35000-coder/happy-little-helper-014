export type AttentionCheckStatus = "ok" | "suggestion" | "waiting";
export type AttentionCheck = { id: "hook" | "cut-rhythm" | "captions" | "cta"; title: string; status: AttentionCheckStatus; message: string; actionLabel: string };
export type AttentionInputs = { mediaCount: number; videoDurationSeconds?: number; firstClipDurationSeconds?: number | undefined; hookText: string; captionText: string; hasCaptionTrack: boolean; hasCtaText: boolean; ctaNearEnd: boolean; ctaText?: string; cutIntervalSeconds: number; clipCount: number };
const CTA_PATTERN = /clique|acesse|saiba mais|compre|comprar|garanta|cadastre|inscreva|chame|envie|confira|comece|teste|conheça|visite|link|agende/i;
const QUESTION_PATTERN = /\?/;
export function normalizeCutInterval(value: number | string | undefined) { const parsed = Number(value); if (!Number.isFinite(parsed)) return 3; return Math.min(10, Math.max(1, Math.round(parsed))); }
export function buildAttentionChecks(input: AttentionInputs): AttentionCheck[] {
  const interval = normalizeCutInterval(input.cutIntervalSeconds);
  const hookSignal = Boolean(input.mediaCount) && ((input.firstClipDurationSeconds !== undefined && input.firstClipDurationSeconds <= 3) || input.hookText.trim().length > 0 || QUESTION_PATTERN.test(input.captionText));
  const duration = input.videoDurationSeconds ?? input.firstClipDurationSeconds;
  const rhythmSignal = input.clipCount >= 2 || (duration !== undefined && duration <= interval);
  const ctaSignal = input.hasCtaText && input.ctaNearEnd && (CTA_PATTERN.test(input.captionText) || CTA_PATTERN.test(input.ctaText ?? "") || Boolean(input.hasCtaText));
  return [
    { id: "hook", title: "Hook nos primeiros 3 segundos", status: input.mediaCount === 0 ? "waiting" : hookSignal ? "ok" : "suggestion", message: input.mediaCount === 0 ? "Importe uma mídia para avaliar o início." : hookSignal ? "Há um sinal observável no primeiro trecho de até 3s; revise o hook." : "Sugestão: verifique se há corte, pergunta ou imagem de impacto logo no início. A ferramenta não determina performance.", actionLabel: hookSignal ? "Revisar hook" : "Aplicar sugestão" },
    { id: "cut-rhythm", title: "Ritmo de corte", status: input.mediaCount === 0 ? "waiting" : rhythmSignal ? "ok" : "suggestion", message: input.mediaCount === 0 ? "Importe mídia para avaliar a sequência." : rhythmSignal ? "A sequência tem sinais compatíveis com o intervalo didático de " + interval + "s." : "Sugestão didática: considere revisar o ritmo a cada " + interval + "s. Ajuste esse valor conforme seu criativo.", actionLabel: rhythmSignal ? "Revisar ritmo" : "Aplicar sugestão" },
    { id: "captions", title: "Legenda embutida", status: input.mediaCount === 0 ? "waiting" : input.hasCaptionTrack || input.captionText.trim().length > 0 ? "ok" : "suggestion", message: input.mediaCount === 0 ? "Importe mídia para configurar legendas." : input.hasCaptionTrack || input.captionText.trim().length > 0 ? "Existe texto/legenda configurado. Revise legibilidade e sincronização." : "Sugestão: ative ou prepare legenda automática/manual para o criativo.", actionLabel: input.hasCaptionTrack || input.captionText.trim().length > 0 ? "Revisar legenda" : "Ativar legenda" },
    { id: "cta", title: "CTA claro perto do fim", status: input.mediaCount === 0 ? "waiting" : ctaSignal ? "ok" : "suggestion", message: input.mediaCount === 0 ? "Importe mídia para avaliar o encerramento." : ctaSignal ? "Há um CTA marcado como próximo do fim. Revise sua clareza e posicionamento." : "Sugestão: inclua uma chamada de ação visível ou falada e marque-a como próxima do fim.", actionLabel: ctaSignal ? "Revisar CTA" : "Adicionar CTA" },
  ];
}
