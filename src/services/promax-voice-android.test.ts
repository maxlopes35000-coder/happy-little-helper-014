import { describe, expect, it } from "vitest";
import { selectMaleVoice, voiceGender, type VoiceInfo } from "./promax-voice";
const voice = (name: string, lang: string): VoiceInfo => ({ name, lang, voiceURI: name, localService: false });
describe("Android male voice", () => {
  it("recognizes Google pt-BR male voice id (ptd)", () => {
    expect(voiceGender(voice("pt-br-x-ptd-network", "pt-BR"))).toBe("masculina");
  });
  it("never picks a generic voice as male", () => {
    expect(selectMaleVoice([voice("Português Brasil", "pt-BR")])).toBeNull();
  });
});
