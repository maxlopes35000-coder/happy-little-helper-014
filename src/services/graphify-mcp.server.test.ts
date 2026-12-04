import { describe, expect, it, vi } from "vitest";
import { GRAPHIFY_MCP_ENDPOINT, GraphifyMcpClient } from "./graphify-mcp.server";

function jsonResponse(body: unknown, headers: Record<string,string> = {}) {
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json", ...headers } });
}
function rpc(id: number, result: unknown) { return { jsonrpc: "2.0", id, result }; }

describe("Graphify hosted MCP client", () => {
  it("rejects non-Graphify endpoints and empty credentials", () => {
    expect(() => new GraphifyMcpClient({ accessToken: "token", endpoint: "https://evil.example/mcp" })).toThrow("endpoint_not_allowed");
    expect(() => new GraphifyMcpClient({ accessToken: " " })).toThrow("token_invalid");
  });

  it("performs initialize, initialized notification and tools/list; ignores mutating tools", async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(jsonResponse(rpc(1, { protocolVersion: "2025-03-26", serverInfo: { name: "Graphify", version: "1" } }), { "Mcp-Session-Id": "session-1" }))
      .mockResolvedValueOnce(new Response(null, { status: 202 }))
      .mockResolvedValueOnce(jsonResponse(rpc(2, { tools: [{ name: "query_graph" }, { name: "graphify_impact" }, { name: "remember" }, { name: "set_workspace" }] })));
    const client = new GraphifyMcpClient({ accessToken: "secret-token", fetcher });
    const handshake = await client.connect();
    expect(handshake.serverName).toBe("Graphify");
    expect(handshake.sessionEstablished).toBe(true);
    expect(handshake.availableTools).toEqual(["query_graph", "graphify_impact"]);
    expect(handshake.ignoredTools).toEqual(["remember", "set_workspace"]);
    const calls = fetcher.mock.calls as unknown as Array<[RequestInfo | URL, RequestInit]>;
    expect(new Headers(calls[0]?.[1]?.headers).get("authorization")).toBe("Bearer secret-token");
    expect(new Headers(calls[1]?.[1]?.headers).get("mcp-session-id")).toBe("session-1");
  });

  it("only calls tools in the read-only allowlist that the server actually advertised", async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(jsonResponse(rpc(1, { protocolVersion: "2025-03-26", serverInfo: { name: "Graphify", version: "1" } })))
      .mockResolvedValueOnce(new Response(null, { status: 202 }))
      .mockResolvedValueOnce(jsonResponse(rpc(2, { tools: [{ name: "query_graph" }] })))
      .mockResolvedValueOnce(jsonResponse(rpc(3, { content: [{ type: "text", text: "found" }] })));
    const client = new GraphifyMcpClient({ accessToken: "secret-token", fetcher });
    await client.connect();
    await expect(client.callTool("remember" as never, {})).rejects.toThrow("tool_not_allowed");
    await expect(client.callTool("graphify_impact", {})).rejects.toThrow("tool_not_allowed");
    await expect(client.callTool("query_graph", { query: "auth" })).resolves.toMatchObject({ isError: false, content: [{ text: "found" }] });
  });

  it("fails closed on authorization errors and mismatched JSON-RPC ids", async () => {
    const unauthorized = new GraphifyMcpClient({ accessToken: "expired", fetcher: vi.fn().mockResolvedValue(new Response("unauthorized", { status: 401 })) });
    await expect(unauthorized.connect()).rejects.toThrow("reauthorization_required");
    const mismatch = new GraphifyMcpClient({ accessToken: "token", fetcher: vi.fn().mockResolvedValue(jsonResponse(rpc(999, {}))) });
    await expect(mismatch.connect()).rejects.toThrow("response_id_mismatch");
  });

  it("pins the official hosted endpoint", () => {
    expect(GRAPHIFY_MCP_ENDPOINT).toBe("https://api.graphify.com/mcp");
  });
});
