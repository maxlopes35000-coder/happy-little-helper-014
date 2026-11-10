/** Pure verdicts for the microphone test (A12 E1). */
export type MicFacts = { supported: boolean; inIframe: boolean; secure: boolean; permission: "granted" | "denied" | "prompt" | "unknown"; peakLevel: number | null; bytes: number | null; transcript: string | null; transcribeError: string | null };
export type MicStep = { id: string; label: string; ok: boolean | null; detail: string };

export function micSteps(f: MicFacts): MicStep[] {
  return [
    { id: "suporte", label: "Navegador grava áudio", ok: f.supported, detail: f.supported ? "Gravação disponível." : "Este navegador não grava áudio." },
    { id: "local", label: "Lugar permite microfone", ok: f.inIframe ? false : f.secure, detail: f.inIframe ? "Dentro do editor o microfone é bloqueado. Abra em aba própria." : f.secure ? "Endereço seguro." : "Precisa de https." },
    { id: "permissao", label: "Permissão do microfone", ok: f.permission === "granted" ? true : f.permission === "denied" ? false : null, detail: f.permission === "denied" ? "Bloqueado nas configurações do navegador." : f.permission === "granted" ? "Liberado." : "Ainda não perguntado." },
    { id: "som", label: "Som chegando", ok: f.peakLevel === null ? null : f.peakLevel >= 0.02, detail: f.peakLevel === null ? "Não testado." : f.peakLevel >= 0.02 ? `Pico ${Math.round(f.peakLevel * 100)}%.` : "Microfone aberto, mas em silêncio (mudo ou microfone errado)." },
    { id: "gravacao", label: "Gravação com conteúdo", ok: f.bytes === null ? null : f.bytes > 1000, detail: f.bytes === null ? "Não testado." : `${f.bytes} bytes gravados.` },
    { id: "texto", label: "Áudio virou texto", ok: f.transcribeError ? false : f.transcript === null ? null : f.transcript.length > 0, detail: f.transcribeError ?? (f.transcript === null ? "Não testado." : f.transcript || "Nada entendido.") },
  ];
}
export function firstFailure(steps: MicStep[]): MicStep | null { return steps.find((s) => s.ok === false) ?? null; }
