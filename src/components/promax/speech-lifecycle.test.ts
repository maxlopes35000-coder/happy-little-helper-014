import { afterEach, describe, expect, it, vi } from "vitest";
import { isSpeaking, speak, stopSpeaking } from "./ChatTools";

describe("speech completion and interruption", () => {
  afterEach(() => { stopSpeaking(); vi.unstubAllGlobals(); });
  function setup() {
    const utterances: { onend?: () => void; onerror?: (e: { error: string }) => void }[] = [];
    const synth = { getVoices: () => [{ name: "Antonio", lang: "pt-BR", voiceURI: "pt", localService: true }], cancel: vi.fn(), speak: vi.fn((u) => utterances.push(u)), speaking: false, paused: false, resume: vi.fn() };
    vi.stubGlobal("speechSynthesis", synth);
    vi.stubGlobal("SpeechSynthesisUtterance", class { constructor(public text: string) {} });
    return { utterances, synth };
  }
  it("resolves only after actual playback completion", async () => {
    const { utterances } = setup(); let finished = false;
    const result = speak("Olá Max.").then(() => { finished = true; });
    await Promise.resolve(); expect(isSpeaking()).toBe(true); expect(finished).toBe(false);
    utterances[0]?.onend?.(); await result; expect(finished).toBe(true); expect(isSpeaking()).toBe(false);
  });
  it("stops queued remainder on user interruption", async () => {
    const { synth } = setup(); const result = speak("Olá. Segunda frase."); await Promise.resolve();
    expect(synth.speak).toHaveBeenCalledTimes(1); stopSpeaking(); await result;
    expect(synth.speak).toHaveBeenCalledTimes(1); expect(isSpeaking()).toBe(false);
  });
  it("does not resurrect a canceled asynchronous voice request", async () => {
    const { synth } = setup(); const first = speak("Primeira resposta."); stopSpeaking();
    await first; expect(synth.speak).not.toHaveBeenCalled(); expect(isSpeaking()).toBe(false);
  });
  it("does not silently fall back when a chosen voice is unavailable", async () => {
    const { synth } = setup();
    await expect(speak("Teste.", "missing-voice")).rejects.toThrow("não está disponível");
    expect(synth.speak).not.toHaveBeenCalled();
  });
  it("reports unavailable device speech rather than pretending success", async () => {
    setup(); vi.stubGlobal("speechSynthesis", undefined);
    await expect(speak("Teste.")).rejects.toThrow("Voz não suportada");
  });
});