/**
 * Graphify hosted MCP client — server-side, read-only transport.
 *
 * Authentication is supplied by the caller and must be an OAuth access token
 * stored encrypted at rest. This module never persists, logs, or returns tokens.
 * It deliberately excludes Graphify tools that mutate shared workspace state
 * (remember, set_workspace, and any unknown tool).
 */
export const GRAPHIFY_MCP_ENDPOINT = "https://api.graphify.com/mcp";
export const GRAPHIFY_PROTOCOL_VERSION = "2025-03-26";
export const GRAPHIFY_TIMEOUT_MS = 12_000;
export const GRAPHIFY_MAX_RESPONSE_BYTES = 1_000_000;

export const GRAPHIFY_READ_ONLY_TOOLS = [
  "query_graph", "search", "fetch", "graphify_find", "graphify_node",
  "graphify_callers", "graphify_trace", "graphify_impact", "graphify_tests_for",
  "graphify_file_neighbors", "graphify_imports_exports", "graphify_rank_files",
  "recall", "review_status", "list_workspaces", "list_repositories",
  "graph_stats", "graphify_help",
] as const;
export type GraphifyReadOnlyTool = typeof GRAPHIFY_READ_ONLY_TOOLS[number];

type JsonRecord = Record<string, unknown>;
type McpEnvelope = { jsonrpc?: string; id?: number | string; result?: unknown; error?: { code?: number; message?: string; data?: unknown } };
type FetchLike = typeof fetch;
export type GraphifyTool = { name: string; description?: string; inputSchema?: JsonRecord; annotations?: JsonRecord };
export type GraphifyHandshake = {
  protocolVersion: string;
  serverName: string;
  serverVersion: string;
  sessionEstablished: boolean;
  availableTools: GraphifyReadOnlyTool[];
  ignoredTools: string[];
};
export type GraphifyCallResult = { tool: GraphifyReadOnlyTool; content: unknown[]; isError: boolean };

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseSse(text: string): unknown {
  const events = text.split(/\r?\n\r?\n/).filter(Boolean);
  const data = events.flatMap((event) => event.split(/\r?\n/).filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trim()));
  for (const item of data.reverse()) {
    if (item && item !== "[DONE]") {
      try { return JSON.parse(item); } catch { /* ignore malformed event frames */ }
    }
  }
  throw new Error("graphify_mcp_invalid_sse");
}

async function readEnvelope(response: Response): Promise<McpEnvelope> {
  if (!response.body) throw new Error("graphify_mcp_empty_response");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let raw = "";
  let bytes = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > GRAPHIFY_MAX_RESPONSE_BYTES) {
        await reader.cancel();
        throw new Error("graphify_mcp_response_too_large");
      }
      raw += decoder.decode(chunk.value, { stream: true });
    }
    raw += decoder.decode();
  } finally {
    reader.releaseLock();
  }
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch {
    if (raw.includes("data:")) parsed = parseSse(raw);
    else throw new Error("graphify_mcp_invalid_response");
  }
  if (!isRecord(parsed)) throw new Error("graphify_mcp_invalid_envelope");
  return parsed as McpEnvelope;
}

function safeEndpoint(endpoint: string): string {
  const url = new URL(endpoint);
  if (url.protocol !== "https:" || url.origin !== "https://api.graphify.com" || url.pathname !== "/mcp" || url.search || url.hash || url.username || url.password) {
    throw new Error("graphify_mcp_endpoint_not_allowed");
  }
  return url.toString();
}

export class GraphifyMcpClient {
  private readonly endpoint: string;
  private readonly token: string;
  private readonly fetcher: FetchLike;
  private readonly timeoutMs: number;
  private sessionId: string | null = null;
  private requestId = 0;
  private initialized = false;
  private toolNames = new Set<string>();

  constructor(input: { accessToken: string; endpoint?: string; fetcher?: FetchLike; timeoutMs?: number }) {
    if (!input.accessToken.trim() || input.accessToken.length > 16_384) throw new Error("graphify_mcp_token_invalid");
    this.endpoint = safeEndpoint(input.endpoint ?? GRAPHIFY_MCP_ENDPOINT);
    this.token = input.accessToken;
    this.fetcher = input.fetcher ?? fetch;
    this.timeoutMs = Math.min(Math.max(input.timeoutMs ?? GRAPHIFY_TIMEOUT_MS, 1_000), 30_000);
  }

  private async send(method: string, params?: JsonRecord, notification = false): Promise<McpEnvelope | null> {
    const id = notification ? undefined : ++this.requestId;
    const headers = new Headers({
      Authorization: `Bearer ${this.token}`,
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    });
    if (this.sessionId) headers.set("Mcp-Session-Id", this.sessionId);
    const body: JsonRecord = { jsonrpc: "2.0", method };
    if (id !== undefined) body.id = id;
    if (params) body.params = params;

    const response = await this.fetcher(this.endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    if (response.status === 401 || response.status === 403) throw new Error("graphify_mcp_reauthorization_required");
    if (response.status === 404 || response.status === 405) throw new Error("graphify_mcp_endpoint_unavailable");
    if (!response.ok) throw new Error(`graphify_mcp_http_${response.status}`);
    const session = response.headers.get("mcp-session-id");
    if (session) this.sessionId = session;
    if (notification || response.status === 202 || response.status === 204) return null;

    const envelope = await readEnvelope(response);
    if (envelope.error) throw new Error(`graphify_mcp_rpc_${envelope.error.code ?? "error"}`);
    if (envelope.id !== id) throw new Error("graphify_mcp_response_id_mismatch");
    return envelope;
  }

  async connect(): Promise<GraphifyHandshake> {
    if (this.initialized) throw new Error("graphify_mcp_already_initialized");
    const init = await this.send("initialize", {
      protocolVersion: GRAPHIFY_PROTOCOL_VERSION,
      capabilities: {},
      clientInfo: { name: "ninja-promax", version: "1.0.0" },
    });
    const result = isRecord(init?.result) ? init!.result as JsonRecord : {};
    const serverInfo = isRecord(result.serverInfo) ? result.serverInfo : {};
    const protocolVersion = typeof result.protocolVersion === "string" ? result.protocolVersion : "";
    if (!protocolVersion || !serverInfo.name || !serverInfo.version) throw new Error("graphify_mcp_initialize_invalid");
    await this.send("notifications/initialized", undefined, true);
    const listed = await this.send("tools/list", {});
    const toolsResult = isRecord(listed?.result) ? listed!.result as JsonRecord : {};
    const rawTools = Array.isArray(toolsResult.tools) ? toolsResult.tools : [];
    const names = rawTools.filter(isRecord).map((tool) => typeof tool.name === "string" ? tool.name : "").filter(Boolean);
    this.toolNames = new Set(names);
    this.initialized = true;
    const allowed = GRAPHIFY_READ_ONLY_TOOLS.filter((name) => this.toolNames.has(name));
    return {
      protocolVersion,
      serverName: String(serverInfo.name),
      serverVersion: String(serverInfo.version),
      sessionEstablished: Boolean(this.sessionId),
      availableTools: allowed,
      ignoredTools: names.filter((name) => !GRAPHIFY_READ_ONLY_TOOLS.includes(name as GraphifyReadOnlyTool)),
    };
  }

  async callTool(tool: GraphifyReadOnlyTool, args: JsonRecord): Promise<GraphifyCallResult> {
    if (!this.initialized) throw new Error("graphify_mcp_not_initialized");
    if (!GRAPHIFY_READ_ONLY_TOOLS.includes(tool) || !this.toolNames.has(tool)) throw new Error("graphify_mcp_tool_not_allowed");
    const result = await this.send("tools/call", { name: tool, arguments: args });
    const payload = isRecord(result?.result) ? result!.result as JsonRecord : {};
    return {
      tool,
      content: Array.isArray(payload.content) ? payload.content : [],
      isError: payload.isError === true,
    };
  }
}
