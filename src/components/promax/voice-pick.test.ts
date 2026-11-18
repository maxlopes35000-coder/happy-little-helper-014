import { describe, expect, it } from "vitest";
import { pickMaleVoice } from "./ChatTools";
const v = (name: string, lang = "pt-BR") => ({ name, lang, localService: true }) as SpeechSynthesisVoice;
describe("voz do PROMAX", () => {
  it("prefere voz masculina natural em português", () => {
    const r = pickMaleVoice([v("Microsoft Francisca Online (Natural)"), v("Microsoft Antonio Online (Natural)"), v("Daniel", "en-GB")]);
    expect(r?.voice.name).toBe("Microsoft Antonio Online (Natural)");
    expect(r?.male).toBe(true);
  });
  it("sem voz masculina não escolhe feminina nem desconhecida", () => {
    expect(pickMaleVoice([v("Luciana"), v("Google português do Brasil")])).toBeNull();
  });
});
import { selectSpeakingVoice } from "@/services/promax-voice";
describe("voz usada para falar", () => {
  it("sem masculina, fala com voz pt não feminina e não diz que é masculina", () => {
    const r = selectSpeakingVoice([v("Luciana"), v("Google português do Brasil"), v("Daniel", "en-GB")]);
    expect(r?.voice.name).toBe("Google português do Brasil");
    expect(r?.male).toBe(false);
  });
  it("masculina continua tendo prioridade", () => {
    expect(selectSpeakingVoice([v("Google português do Brasil"), v("Microsoft Antonio Online (Natural)")])?.male).toBe(true);
  });
  it("sem nenhuma voz em português devolve nada", () => {
    expect(selectSpeakingVoice([v("Daniel", "en-GB")])).toBeNull();
  });
});
