import { describe, expect, it } from "vitest";
import { extractJson, isConfigured, pickProviders } from "./free-ai-router";

describe("free AI bridge", () => {
  it("falls to the next provider when one is at its limit", () => {
    expect(pickProviders({ task: "conversa", privacy: "normal", configured: ["groq", "cloudflare"], unavailable: ["groq"] })).toEqual(["cloudflare"]);
  });
  it("private content never goes to Gemini, Mistral or OpenRouter", () => {
    const all = ["groq", "cloudflare", "gemini", "mistral", "openrouter"] as const;
    expect(pickProviders({ task: "conversa", privacy: "privado", configured: [...all] })).toEqual(["groq", "cloudflare"]);
  });
  it("light tasks start on a light provider", () => {
    expect(pickProviders({ task: "traduzir", privacy: "normal", configured: ["gemini", "groq"] })[0]).toBe("groq");
  });
  it("works with only Groq and Cloudflare", () => {
    expect(pickProviders({ task: "diagnostico", privacy: "normal", configured: ["groq", "cloudflare"] })).toEqual(["groq", "cloudflare"]);
  });
  it("a bonus provider without its model id is not configured", () => {
    expect(isConfigured("gemini", (k) => (k === "GEMINI_API_KEY" ? "x" : undefined))).toBe(false);
  });
  it("reads JSON wrapped in prose", () => {
    expect(extractJson('Aqui está:\n```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJson("sem json")).toBeNull();
  });
});
