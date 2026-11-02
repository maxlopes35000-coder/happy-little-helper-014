/**
 * Search Console runner (server only). Calls Google through the Lovable connector gateway, re-lists the
 * verified properties before every per-site call and stores one snapshot per site (written with the server key).
 */
import { countryCode, parseRows, parseTotals, resolveProperty, searchPeriod, verifiedEntries, type SearchSnapshot } from "@/services/search-console";

const GATEWAY = "https://connector-gateway.lovable.dev/google_search_console";

export class SearchConsoleError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

function headers(): Record<string, string> | null {
  const lovable = process.env.LOVABLE_API_KEY;
  const conn = process.env.GOOGLE_SEARCH_CONSOLE_API_KEY;
  if (!lovable || !conn) return null;
  return { Authorization: `Bearer ${lovable}`, "X-Connection-Api-Key": conn, "Content-Type": "application/json" };
}

export async function gsc(path: string, init: { method?: string; body?: unknown; query?: Record<string, string> } = {}): Promise<unknown> {
  const h = headers();
  if (!h) throw new SearchConsoleError("Search Console não conectado.", 0);
  const qs = init.query ? `?${new URLSearchParams(init.query).toString()}` : "";
  const res = await fetch(`${GATEWAY}${path}${qs}`, { method: init.method ?? "GET", headers: h, body: init.body ? JSON.stringify(init.body) : null });
  const text = await res.text();
  if (!res.ok) {
    console.error(`[search-console] ${init.method ?? "GET"} ${path.split("?")[0]} → ${res.status}: ${text.slice(0, 300)}`);
    throw new SearchConsoleError(text.slice(0, 300), res.status);
  }
  return text ? JSON.parse(text) : {};
}

export const isConnected = () => headers() !== null;

export async function listVerified() {
  return verifiedEntries(await gsc("/webmasters/v3/sites"));
}

type SiteRef = { id: string; base_url: string };
type Status = "ok" | "escolher_propriedade" | "sem_propriedade" | "sem_acesso" | "nao_conectado" | "erro";
export type RefreshResult = { status: Status; property: string | null; candidates: string[]; message: string | null };

/** Refreshes one site's 28-day snapshot. `chosen` must be one of the verified properties returned right now. */
export async function refreshSiteSearch(site: SiteRef, chosen?: string | null, now = new Date()): Promise<RefreshResult> {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const { data: prev } = await db.from("site_search_snapshots").select("property").eq("site_id", site.id).maybeSingle();
  const save = async (r: RefreshResult, extra: { data?: SearchSnapshot | null; period?: { start: string; end: string } | null } = {}) => {
    const row = {
      site_id: site.id, project_id: "00000000-0000-0000-0000-000000000000", // replaced by the database trigger (tenant comes from the site)
      property: r.property, status: r.status, candidates: r.candidates, message: r.message,
      data: (extra.data ?? null) as never, period_start: extra.period?.start ?? null, period_end: extra.period?.end ?? null, refreshed_at: new Date().toISOString(),
    };
    const { error } = await db.from("site_search_snapshots").upsert(row, { onConflict: "site_id" });
    if (error) throw new Error(error.message);
    return r;
  };

  if (!isConnected()) return save({ status: "nao_conectado", property: null, candidates: [], message: "Search Console não está conectado a este app." });
  let entries;
  try { entries = await listVerified(); }
  catch (e) { return save({ status: "erro", property: prev?.property ?? null, candidates: [], message: e instanceof SearchConsoleError && e.status === 429 ? "O Google pediu uma pausa. Tente mais tarde." : "Não foi possível listar os sites do Search Console." }); }

  if (chosen && !entries.some((e) => e.siteUrl === chosen)) return save({ status: "erro", property: null, candidates: [], message: "A propriedade escolhida não está mais verificada nesta conta." });
  const res = resolveProperty(entries, site.base_url, chosen ?? prev?.property ?? null);
  if (res.status === "sem_propriedade") return save({ status: "sem_propriedade", property: null, candidates: [], message: "Este site ainda não está verificado no Search Console da conta conectada." });
  if (res.status === "escolher_propriedade") return save({ status: "escolher_propriedade", property: null, candidates: res.candidates, message: "Mais de uma propriedade cobre este site: escolha qual usar." });

  const period = searchPeriod(now);
  const path = `/webmasters/v3/sites/${encodeURIComponent(res.property)}/searchAnalytics/query`;
  const q = (dimensions: string[], rowLimit: number) => gsc(path, { method: "POST", body: { startDate: period.start, endDate: period.end, dimensions, rowLimit, dataState: "final" } });
  try {
    const [totals, queries, pages, countries] = [await q([], 1), await q(["query"], 20), await q(["page"], 10), await q(["country"], 10)];
    const data: SearchSnapshot = {
      totals: parseTotals(totals), queries: parseRows(queries), pages: parseRows(pages),
      countries: parseRows(countries).map((r) => ({ ...r, key: countryCode(r.key) })),
    };
    return save({ status: "ok", property: res.property, candidates: [], message: null }, { data, period });
  } catch (e) {
    if (e instanceof SearchConsoleError && e.status === 403) return save({ status: "sem_acesso", property: res.property, candidates: [], message: "A conta conectada não tem acesso aos dados desta propriedade." });
    return save({ status: "erro", property: res.property, candidates: [], message: e instanceof SearchConsoleError && e.status === 429 ? "O Google pediu uma pausa. Tente mais tarde." : "O Google não respondeu agora." });
  }
}
