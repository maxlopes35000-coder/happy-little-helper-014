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
