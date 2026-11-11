/** Pure rules for the hands-free voice call (free, no Lovable AI). */
const JUNK = [/^\s*obrigad[oa][.!]?\s*$/i, /legendas? (pela|por)/i, /amara\.org/i, /inscreva-se/i, /obrigad[oa] por assistir/i, /^\W*$/];
const STOP = /\b(encerrar|desligar|parar|terminar|finalizar)\s+(a\s+)?(conversa|chamada|liga[cç][aã]o)\b|^\s*tchau,?\s*promax\b/i;

export type HeardVerdict = { kind: "ignore" } | { kind: "stop" } | { kind: "send"; text: string };

export function judgeHeard(raw: string | null | undefined): HeardVerdict {
  const text = (raw ?? "").replace(/\s+/g, " ").trim();
  if (text.replace(/[^\p{L}\p{N}]/gu, "").length < 2) return { kind: "ignore" };
  if (JUNK.some((r) => r.test(text))) return { kind: "ignore" };
  if (STOP.test(text)) return { kind: "stop" };
  return { kind: "send", text };
}

/** Barge-in: the person is talking over PROMAX when loud frames last long enough. */
export function isBargeIn(loudMs: number, rms: number, threshold = 14, minMs = 350) {
  return rms > threshold && loudMs >= minMs;
}
