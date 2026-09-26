import { describe, expect, it } from "vitest";
import { DisconnectedNinjaAiProvider, createNinjaAiProvider } from "./ninja-ai-gateway";

describe("ninja ai gateway", () => {
  it("fails closed when no LLM provider is configured", async () => {
    const result = await createNinjaAiProvider().generate({
      prompt: "test",
      disclosure: { kind: "OBSERVED DATA", source: "test", timestamp: new Date().toISOString() },
    });
    expect(result.status).toBe("not_connected");
    expect(result.provider).toBeNull();
  });

  it("does not fabricate provider availability", () => {
    expect(new DisconnectedNinjaAiProvider().name).toBe("none");
  });
});
