import { describe, expect, it } from "vitest";
import { isBargeIn, judgeHeard } from "./voice-call";
describe("judgeHeard", () => {
  it("ignores noise", () => { expect(judgeHeard("Obrigado.").kind).toBe("ignore"); expect(judgeHeard("obrigado pela ajuda").kind).toBe("send"); expect(judgeHeard(" . ").kind).toBe("ignore"); expect(judgeHeard("Legendas pela comunidade Amara.org").kind).toBe("ignore"); });
  it("stops on command", () => { expect(judgeHeard("pode encerrar a conversa").kind).toBe("stop"); expect(judgeHeard("Tchau, PROMAX").kind).toBe("stop"); });
  it("sends normal speech", () => { expect(judgeHeard("  como estão  as vendas ")).toEqual({ kind: "send", text: "como estão as vendas" }); });
});
describe("isBargeIn", () => {
  it("needs loud and long", () => { expect(isBargeIn(400, 20)).toBe(true); expect(isBargeIn(100, 20)).toBe(false); expect(isBargeIn(800, 8)).toBe(false); });
});
