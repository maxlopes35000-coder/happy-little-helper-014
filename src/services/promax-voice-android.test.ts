import { describe, expect, it } from "vitest";
import { selectMaleVoice, voiceGender, type VoiceInfo } from "./promax-voice";
describe("Android male voice", () => {
  it("recognizes Google pt-BR male voice id (ptd)", () => {
    expect(voiceGender({ name: "pt-br-x-ptd-network", lang: "pt-BR", voiceURI: "test", localService: true } satisfies VoiceInfo)).toBe("masculina");
  });
  it("never picks a generic voice as male", () => {
    expect(selectMaleVoice([{ name: "Português Brasil", lang: "pt-BR", voiceURI: "test", localService: true } satisfies VoiceInfo])).toBeNull();
  });
});
