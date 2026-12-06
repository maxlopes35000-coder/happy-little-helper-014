import { describe, expect, it, vi } from "vitest";
import { searchExa } from "./exa-research.server";

describe("Exa server research adapter", () => {
  it("fails closed when the server key is missing", async () => {
    expect((await searchExa("ideias de ebook", {}, { apiKey: "" })).status).toBe("not_configured");
  });
  it("rejects invalid queries and date ranges before making a request", async () => {
    const fetchImpl = vi.fn();
    expect((await searchExa(" a ", {}, { apiKey: "test", fetchImpl: fetchImpl as typeof fetch })).status).toBe("invalid");
    expect((await searchExa("marketing digital", { startPublishedDate: "2026-12-20", endPublishedDate: "2026-12-01" }, { apiKey: "test", fetchImpl: fetchImpl as typeof fetch })).status).toBe("invalid");
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  it("normalizes search payloads and caps requested result count", async () => {
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      expect(JSON.parse(String(init?.body)).numResults).toBe(25);
      expect(JSON.parse(String(init?.body)).query).toBe("infoprodutos para pequenos negócios");
      return new Response(JSON.stringify({ results: [
        { title: "Pesquisa", url: "https://example.com/article", publishedDate: "2026-11-30", text: "Conteúdo público", highlights: ["Trecho relevante"] },
        { title: "URL inválida", url: "javascript:alert(1)" },
      ] }), { status: 200 });
    });
    const result = await searchExa("  infoprodutos   para pequenos negócios ", { numResults: 100 }, { apiKey: "server-test-key", fetchImpl: fetchImpl as typeof fetch });
    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    expect(result.results).toHaveLength(1);
    expect(result.results[0]?.url).toBe("https://example.com/article");
    expect(result.provenance).toBe("OBSERVADO");
  });
  it("surfaces rate limits without retrying or exposing provider response bodies", async () => {
    const fetchImpl = vi.fn(async () => new Response("private provider payload", { status: 429, headers: { "retry-after": "17" } }));
    const result = await searchExa("pesquisa de nicho", {}, { apiKey: "server-test-key", fetchImpl: fetchImpl as typeof fetch });
    expect(result.status).toBe("rate_limited");
    if (result.status === "rate_limited") expect(result.retryAfterSeconds).toBe(17);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
