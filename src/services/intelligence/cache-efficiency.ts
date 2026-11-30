/**
 * Fase 6 — Performance, Cache Inteligente, Deduplicação e Telemetria de Cotas (pure).
 * Prevents redundant API calls via TTL caching, in-flight promise deduplication
 * and cadence/quota-aware incremental refresh checks.
 */
import type { RadarSource } from "@/services/radar/sources";
import type { RadarCollection } from "@/lib/radar-data";

export type CacheStats = {
  hits: number;
  misses: number;
  deduped: number;
  entries: number;
};

type CacheEntry<T> = { value: T; expiresAt: number };

export class ProviderEfficiencyCache {
  private readonly store = new Map<string, CacheEntry<unknown>>();
  private readonly inFlight = new Map<string, Promise<unknown>>();
  private hits = 0;
  private misses = 0;
  private deduped = 0;

  get<T>(key: string, nowMs: number = Date.now()): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt <= nowMs) {
      this.store.delete(key);
      return undefined;
    }
    this.hits += 1;
    return entry.value as T;
  }

  set<T>(key: string, value: T, ttlMs: number, nowMs: number = Date.now()): void {
    if (ttlMs <= 0) return;
    this.store.set(key, { value, expiresAt: nowMs + ttlMs });
  }

  invalidate(prefix?: string): void {
    if (!prefix) {
      this.store.clear();
      return;
    }
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) this.store.delete(key);
    }
  }

  async runDeduplicated<T>(key: string, ttlMs: number, loader: () => Promise<T>, nowMs: number = Date.now()): Promise<T> {
    const cached = this.get<T>(key, nowMs);
    if (cached !== undefined) return cached;

    const existing = this.inFlight.get(key) as Promise<T> | undefined;
    if (existing) {
      this.deduped += 1;
      return existing;
    }

    this.misses += 1;
    const promise = loader()
      .then((result) => {
        this.set(key, result, ttlMs, Date.now());
        return result;
      })
      .finally(() => {
        this.inFlight.delete(key);
      });

    this.inFlight.set(key, promise);
    return promise;
  }

  getStats(nowMs: number = Date.now()): CacheStats {
    let entries = 0;
    for (const [k, v] of this.store.entries()) {
      if (v.expiresAt > nowMs) entries += 1;
      else this.store.delete(k);
    }
    return { hits: this.hits, misses: this.misses, deduped: this.deduped, entries };
  }
}

export type RefreshDecision = {
  shouldRefresh: boolean;
  reason: string;
  nextEligibleAt: string | null;
};

/** Decides whether a provider needs an incremental sync now, respecting cadence and daily quota. */
export function shouldRefreshProvider(input: {
  cadenceMinutes: number | null;
  lastOkAt: string | null;
  quotaUsedToday: number;
  dailyQuota: number | null;
  now?: Date;
}): RefreshDecision {
  const now = input.now ?? new Date();

  if (input.dailyQuota !== null && input.dailyQuota > 0 && input.quotaUsedToday >= input.dailyQuota) {
    return {
      shouldRefresh: false,
      reason: "Cota diária atingida — aguardando reinício da janela.",
      nextEligibleAt: null,
    };
  }

  if (!input.lastOkAt) {
    return { shouldRefresh: true, reason: "Sem coleta anterior registrada.", nextEligibleAt: now.toISOString() };
  }

  const cadence = Math.max(5, input.cadenceMinutes ?? 60);
  const lastMs = Date.parse(input.lastOkAt);
  if (!Number.isFinite(lastMs)) {
    return { shouldRefresh: true, reason: "Data da última coleta indisponível.", nextEligibleAt: now.toISOString() };
  }

  const nextMs = lastMs + cadence * 60_000;
  if (now.getTime() < nextMs) {
    return {
      shouldRefresh: false,
      reason: "Dados dentro da janela de cache — atualização não necessária.",
      nextEligibleAt: new Date(nextMs).toISOString(),
    };
  }

  return { shouldRefresh: true, reason: "Janela de cadência vencida — apto para sincronização incremental.", nextEligibleAt: now.toISOString() };
}

export type ProviderEfficiencyRow = {
  sourceId: string;
  slug: string;
  name: string;
  runs24h: number;
  successRatePct: number | null;
  rowsWritten24h: number;
  quotaUsedToday: number;
  dailyQuota: number | null;
  quotaPct: number | null;
  refreshDecision: RefreshDecision;
};

export type CollectionEfficiencySummary = {
  totalRuns24h: number;
  totalRows24h: number;
  overallSuccessRatePct: number | null;
  providersNearQuota: number;
  providersWithinCache: number;
  rows: ProviderEfficiencyRow[];
};

export function summarizeCollectionEfficiency(
  sources: RadarSource[],
  collections: RadarCollection[],
  now: Date = new Date(),
): CollectionEfficiencySummary {
  const cutoff24h = now.getTime() - 86_400_000;
  const bySource = new Map<string, RadarCollection[]>();

  for (const c of collections) {
    const ms = Date.parse(c.started_at);
    if (!Number.isFinite(ms) || ms < cutoff24h) continue;
    const arr = bySource.get(c.source_id) ?? [];
    arr.push(c);
    bySource.set(c.source_id, arr);
  }

  let totalRuns24h = 0;
  let totalSuccess24h = 0;
  let totalRows24h = 0;
  let providersNearQuota = 0;
  let providersWithinCache = 0;

  const rows: ProviderEfficiencyRow[] = sources
    .filter((s) => s.collector_status === "pronto")
    .map((s) => {
      const runs = bySource.get(s.id) ?? [];
      const okRuns = runs.filter((r) => r.status === "sucesso").length;
      const rowsWritten24h = runs.reduce((acc, r) => acc + Number(r.rows_written ?? 0), 0);
      const quotaUsedToday = Number(s.quota_used_today ?? 0);
      const dailyQuota = s.daily_quota ?? null;
      const quotaPct = dailyQuota && dailyQuota > 0 ? Math.min(100, Math.round((quotaUsedToday / dailyQuota) * 100)) : null;

      totalRuns24h += runs.length;
      totalSuccess24h += okRuns;
      totalRows24h += rowsWritten24h;
      if (quotaPct !== null && quotaPct >= 80) providersNearQuota += 1;

      const refreshDecision = shouldRefreshProvider({
        cadenceMinutes: s.cadence_minutes,
        lastOkAt: s.last_ok_at,
        quotaUsedToday,
        dailyQuota,
        now,
      });
      if (!refreshDecision.shouldRefresh && (quotaPct === null || quotaPct < 100)) {
        providersWithinCache += 1;
      }

      return {
        sourceId: s.id,
        slug: s.slug,
        name: s.name,
        runs24h: runs.length,
        successRatePct: runs.length > 0 ? Math.round((okRuns / runs.length) * 100) : null,
        rowsWritten24h,
        quotaUsedToday,
        dailyQuota,
        quotaPct,
        refreshDecision,
      };
    });

  return {
    totalRuns24h,
    totalRows24h,
    overallSuccessRatePct: totalRuns24h > 0 ? Math.round((totalSuccess24h / totalRuns24h) * 100) : null,
    providersNearQuota,
    providersWithinCache,
    rows,
  };
}