/**
 * Exa Search API adapter — server only.
 * Search results are source material, not proof of demand, sales, conversion or profitability.
 */
export type ExaSearchResult = { title: string | null; url: string; publishedDate: string | null; author: string | null; text: string | null; highlights: string[] };
export type ExaSearchResponse =
  | { status: "ok"; source: "exa"; provenance: "OBSERVADO"; fetchedAt: string; results: ExaSearchResult[] }
  | { status: "not_configured" | "invalid" | "rate_limited" | "error"; message: string; retryAfterSeconds?: number | null };
export type ExaSearchOptions = { numResults?: number; includeDomains?: string[]; excludeDomains?: string[]; startPublishedDate?: string; endPublishedDate?: string };
type ExaDependencies = { apiKey?: string; fetchImpl?: typeof fetch };

function validDate(value: string | undefined): boolean {
  return value === undefined || (!Number.isNaN(Date.parse(value)) && /^\d{4}-\d{2}-\d{2}(T.*)?$/.test(value));
}
function normalizeResult(raw: Record<string, unknown>): ExaSearchResult | null {
  const url = typeof raw.url === "string" ? raw.url : "";
  try { const parsed = new URL(url); if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null; } catch { return null; }
  const highlights = Array.isArray(raw.highlights) ? raw.highlights.filter((v): v is string => typeof v === "string").slice(0, 5) : [];
  return {
    title: typeof raw.title === "string" ? raw.title.slice(0, 500) : null,
    url,
    publishedDate: typeof raw.publishedDate === "string" ? raw.publishedDate : null,
    author: typeof raw.author === "string" ? raw.author.slice(0, 200) : null,
    text: typeof raw.text === "string" ? raw.text.slice(0, 6000) : null,
    highlights,
  };
}
export async function searchExa(query: string, options: ExaSearchOptions = {}, dependencies: ExaDependencies = {}): Promise<ExaSearchResponse> {
  const normalizedQuery = query.trim().replace(/\s+/g, " ");
  if (normalizedQuery.length < 3 || normalizedQuery.length > 500) return { status: "invalid", message: "A pesquisa deve conter entre 3 e 500 caracteres." };
  if (!validDate(options.startPublishedDate) || !validDate(options.endPublishedDate)) return { status: "invalid", message: "Informe datas válidas no formato ISO." };
  if (options.startPublishedDate && options.endPublishedDate && Date.parse(options.startPublishedDate) > Date.parse(options.endPublishedDate)) {
    return { status: "invalid", message: "A data inicial não pode ser posterior à data final." };
  }
  const apiKey = dependencies.apiKey ?? process.env.EXA_API_KEY;
  if (!apiKey?.trim()) return { status: "not_configured", message: "A fonte Exa ainda não foi configurada no servidor (EXA_API_KEY)." };
  const numResults = Math.max(1, Math.min(25, Math.floor(options.numResults ?? 10)));
  const body: Record<string, unknown> = {
    query: normalizedQuery, type: "auto", numResults,
    contents: { text: { maxCharacters: 3000 }, highlights: { numSentences: 3, highlightsPerUrl: 3 } },
  };
  if (options.includeDomains?.length) body.includeDomains = options.includeDomains.slice(0, 20);
  if (options.excludeDomains?.length) body.excludeDomains = options.excludeDomains.slice(0, 20);
  if (options.startPublishedDate) body.startPublishedDate = options.startPublishedDate;
  if (options.endPublishedDate) body.endPublishedDate = options.endPublishedDate;
  try {
    const response = await (dependencies.fetchImpl ?? fetch)("https://api.exa.ai/search", {
      method: "POST", headers: { "Content-Type": "application/json", "x-api-key": apiKey.trim() },
      body: JSON.stringify(body), signal: AbortSignal.timeout(12_000),
    });
    if (response.status === 401 || response.status === 403) return { status: "not_configured", message: "A Exa recusou a credencial. Verifique a chave e as permissões da conta." };
    if (response.status === 429) {
      const raw = response.headers.get("retry-after");
      const retryAfterSeconds = raw && /^\d+$/.test(raw) ? Math.min(3600, Math.max(1, Number(raw))) : 60;
      return { status: "rate_limited", message: "Limite temporário da Exa atingido. Aguarde antes de pesquisar novamente.", retryAfterSeconds };
    }
    if (!response.ok) return { status: "error", message: `A Exa retornou HTTP ${response.status}.` };
    const payload = await response.json() as { results?: unknown };
    const results = Array.isArray(payload.results)
      ? payload.results.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object").map(normalizeResult).filter((item): item is ExaSearchResult => item !== null)
      : [];
    return { status: "ok", source: "exa", provenance: "OBSERVADO", fetchedAt: new Date().toISOString(), results };
  } catch {
    return { status: "error", message: "Não foi possível consultar a Exa agora. Tente novamente mais tarde." };
  }
}
