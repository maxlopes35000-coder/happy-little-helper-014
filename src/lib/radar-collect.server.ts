/**
 * Radar collection runner (server only). Reads credentials from the server environment, respects quotas,
 * writes one radar_collections row per run, upserts by natural_key (idempotent) and updates the source state.
 * Never logs or stores secret values.
 */
import { COLLECTORS, FULL_RUN, RadarFetchError, STEP_SIZE, redactSecrets, type CollectorOutput, type FetchJson } from "@/services/radar/collectors";
import { missingCredentials, type RadarSource } from "@/services/radar/sources";
import { getConnectedProviderAccess } from "@/services/integration-accounts.server";

const TIMEOUT_MS = 12_000;
const RETRY_DELAYS_MS = [600, 1800];
const CHUNK = 500;
/** Max tasks per manual run for slow sources (the rest continues on the next scheduled ticks). */
const MANUAL_STEP: Record<string, number> = { google_ads_planejador: 4, ml_tendencias: 1 };

export const realFetchJson: FetchJson = async (url, init) => {
  const u = new URL(url);
  const where = `${u.host}${u.pathname}`;
  let lastError: unknown = null;
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, { method: init?.method ?? "GET", body: init?.body ?? null, headers: { Accept: "application/json", "User-Agent": "NinjaPromaxRadar/1.0", ...(init?.headers ?? {}) }, signal: controller.signal });
      if (res.status === 204 || res.status === 404) return null;
      if (res.ok) return init?.as === "text" ? await res.text() : await res.json();
      let reason: string | null = null;
      try { const body = (await res.json()) as { error?: { errors?: Array<{ reason?: string }> } }; reason = body?.error?.errors?.[0]?.reason ?? null; } catch { /* body not JSON */ }
      const err = new RadarFetchError(`HTTP ${res.status} em ${where}${reason ? ` (${reason})` : ""}`, res.status, reason);
      if (res.status !== 429 && res.status < 500) throw err; // client errors are not retried
      lastError = err;
    } catch (e) {
      if (e instanceof RadarFetchError && e.status !== 429 && (e.status ?? 500) < 500) throw e;
      lastError = e instanceof RadarFetchError ? e : new RadarFetchError(`sem resposta de ${where} (tempo esgotado ou rede)`, null);
    } finally {
      clearTimeout(timer);
    }
    if (attempt < RETRY_DELAYS_MS.length) await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt]));
  }
  throw lastError;
};

export type CollectSummary = { slug: string; status: "sucesso" | "parcial" | "erro" | "ignorada"; rows: number; message: string; collectionId: string | null };

const addMinutes = (d: Date, m: number) => new Date(d.getTime() + m * 60_000).toISOString();

/**
 * Scheduled runs do one short step (the scheduler cancels long calls) and continue on the next tick until the cycle ends.
 * Manual runs ("Coletar agora") do the whole cycle at once.
 */
export async function collectRadarSource(slug: string, opts: { trigger: "agendada" | "manual"; requestedBy?: string | null; fetchJson?: FetchJson; now?: Date } = { trigger: "agendada" }): Promise<CollectSummary> {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const now = opts.now ?? new Date();
  const today = now.toISOString().slice(0, 10);
  const { data: source, error } = await db.from("radar_sources").select("*").eq("slug", slug).maybeSingle();
  if (error) throw error;
  if (!source) return { slug, status: "ignorada", rows: 0, message: "Fonte desconhecida.", collectionId: null };
  const src = source as unknown as RadarSource;
  const collector = COLLECTORS[slug];
  const cadence = src.cadence_minutes ?? 1440;
  if (src.collector_status !== "pronto" || !collector) return { slug, status: "ignorada", rows: 0, message: "Coleta automática planejada, ainda não construída.", collectionId: null };

  const missing = missingCredentials(src, (name) => Boolean(process.env[name]));
  if (missing.length) {
    await db.from("radar_sources").update({ state: "aguardando_credenciais", last_error: `Falta: ${missing.join(", ")}`, next_run_at: addMinutes(now, cadence), updated_at: now.toISOString() }).eq("id", src.id);
    return { slug, status: "ignorada", rows: 0, message: `Aguardando credenciais: ${missing.join(", ")}.`, collectionId: null };
  }

  const usedToday = src.quota_day === today ? src.quota_used_today : 0;
  const quotaLeft = src.daily_quota != null ? Math.max(0, src.daily_quota - usedToday) : null;
  if (quotaLeft === 0) {
    const tomorrow = new Date(`${today}T00:05:00Z`); tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    await db.from("radar_sources").update({ state: "cota_esgotada", next_run_at: tomorrow.toISOString(), updated_at: now.toISOString() }).eq("id", src.id);
    return { slug, status: "ignorada", rows: 0, message: "Cota do dia esgotada; volta amanhã.", collectionId: null };
  }

  // Close runs stuck for more than 15 min (worker killed) so they don't block the source forever.
  await db.from("radar_collections").update({ status: "erro", finished_at: now.toISOString(), error: "Coleta interrompida sem resposta (mais de 15 min)." })
    .eq("source_id", src.id).eq("status", "rodando").lt("started_at", addMinutes(now, -15));
  const { data: running } = await db.from("radar_collections").select("id").eq("source_id", src.id).eq("status", "rodando").limit(1);
  if (running?.length) return { slug, status: "ignorada", rows: 0, message: "Já existe uma coleta em andamento.", collectionId: null };

  const { data: run, error: runError } = await db.from("radar_collections").insert({ source_id: src.id, status: "rodando", trigger: opts.trigger, requested_by: opts.requestedBy ?? null, started_at: now.toISOString() }).select("id").single();
  if (runError) throw runError;

  try {
    const { data: countries, error: cErr } = await db.from("radar_countries").select("iso2");
    if (cErr) throw cErr;
    const cursor = (source as unknown as { cursor?: number }).cursor ?? 0;
    // Slow sources (several seconds per call) never run the whole cycle in one request, not even when started by hand.
    const step = opts.trigger === "manual" && !MANUAL_STEP[slug] ? FULL_RUN : { offset: cursor, size: opts.trigger === "manual" ? MANUAL_STEP[slug]! : STEP_SIZE[slug] ?? 4 };
    const output: CollectorOutput = await collector({ fetchJson: opts.fetchJson ?? realFetchJson, now, validCountries: new Set((countries ?? []).map((c) => c.iso2.trim())), env: (n) => process.env[n], getIntegrationAccessToken: (provider) => getConnectedProviderAccess(provider) }, quotaLeft, step);
    const cycleDone = output.nextOffset == null;

    // One row per natural_key per write (a feed can repeat a term; the upsert refuses duplicates in one batch).
    const signals = [...new Map(output.signals.map((r) => [r.natural_key, r])).values()];
    const dates = [...new Map(output.dates.map((r) => [r.natural_key, r])).values()];
    let rows = 0;
    for (let i = 0; i < signals.length; i += CHUNK) {
      const chunk = signals.slice(i, i + CHUNK).map((s) => ({ ...s, source_id: src.id, updated_at: now.toISOString() }));
      const { error: e } = await db.from("radar_signals").upsert(chunk, { onConflict: "natural_key" });
      if (e) throw e;
      rows += chunk.length;
    }
    for (let i = 0; i < dates.length; i += CHUNK) {
      const chunk = dates.slice(i, i + CHUNK).map((d) => ({ ...d, source_id: src.id }));
      const { error: e } = await db.from("radar_dates").upsert(chunk, { onConflict: "natural_key" });
      if (e) throw e;
      rows += chunk.length;
    }

    const marketplaceOffers = [...new Map((output.offers ?? []).map((offer) => [offer.offer_key, offer])).values()];
    if (marketplaceOffers.length) {
      if (!output.targetProjectId) {
        output.partialErrors.push("Listagens do Mercado Livre recebidas sem projeto proprietário; nenhum anúncio foi salvo.");
      } else {
        const { data: project, error: projectError } = await db.from("projects")
          .select("id,organization_id").eq("id", output.targetProjectId).maybeSingle();
        if (projectError) throw projectError;
        if (!project?.organization_id) {
          output.partialErrors.push("Não foi possível identificar a organização do projeto para salvar as listagens.");
        } else {
          const offerKeys = marketplaceOffers.map((offer) => offer.offer_key);
          const { data: existing, error: existingError } = await db.from("market_radar_offers")
            .select("offer_key,first_seen_at").eq("project_id", project.id).in("offer_key", offerKeys);
          if (existingError) throw existingError;
          const firstSeen = new Map((existing ?? []).map((row) => [row.offer_key, row.first_seen_at]));
          const payload = marketplaceOffers.map((offer) => ({
            ...offer,
            project_id: project.id,
            organization_id: project.organization_id,
            first_seen_at: firstSeen.get(offer.offer_key) ?? offer.first_seen_at,
            last_seen_at: now.toISOString(),
            updated_at: now.toISOString(),
          }));
          const { error: offerError } = await db.from("market_radar_offers").upsert(payload, { onConflict: "project_id,offer_key" });
          if (offerError) throw offerError;
          rows += payload.length;
        }
      }
    }

    const errors = output.partialErrors.map(redactSecrets);
    const status: CollectSummary["status"] = errors.length ? (rows > 0 ? "parcial" : "erro") : "sucesso";
    const quotaError = errors.some((m) => /quotaExceeded|Cota do dia/i.test(m));
    const keyError = errors.some((m) => /keyInvalid|HTTP 400 em www\.googleapis|HTTP 403 em www\.googleapis|HTTP 40[13] em api\.mercadolibre\.com\/(?:oauth|sites|trends)|HTTP 40[13] em connector-gateway\.lovable\.dev\/google_ads|não devolveu autorização/i.test(m)) && !quotaError;
    const awaitingAuth = errors.some((m) => /Mercado Livre não conectado|autorize sua conta em Integrações/i.test(m));
    const finished = new Date().toISOString();
    await db.from("radar_collections").update({ status, finished_at: finished, rows_written: rows, quota_used: output.quotaUsed, error: errors.length ? errors.slice(0, 5).join(" | ").slice(0, 500) : null }).eq("id", run.id);
    const hadOkBefore = Boolean(src.last_ok_at);
    await db.from("radar_sources").update({
      state: quotaError ? "cota_esgotada" : keyError ? "expirada" : awaitingAuth ? "aguardando_credenciais" : rows > 0 || (hadOkBefore && !errors.length) ? "conectada" : "erro",
      last_ok_at: rows > 0 ? finished : src.last_ok_at,
      last_error: errors.length ? errors[0]!.slice(0, 300) : null,
      cursor: cycleDone ? 0 : output.nextOffset!,
      // Mid-cycle: continue on the next tick. Cycle done: wait the source cadence.
      next_run_at: cycleDone ? addMinutes(now, rows > 0 || hadOkBefore ? cadence : Math.min(cadence, 60)) : now.toISOString(),
      quota_day: today, quota_used_today: usedToday + output.quotaUsed, updated_at: finished,
    }).eq("id", src.id);
    return { slug, status, rows, message: status === "sucesso" ? `${rows} linha(s) gravadas.` : errors[0] ?? "Sem dados.", collectionId: run.id };
  } catch (e) {
    const message = redactSecrets(e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : "falha inesperada");
    const finished = new Date().toISOString();
    await db.from("radar_collections").update({ status: "erro", finished_at: finished, error: message }).eq("id", run.id);
    await db.from("radar_sources").update({ state: "erro", last_error: message.slice(0, 300), next_run_at: addMinutes(now, Math.min(cadence, 60)), updated_at: finished }).eq("id", src.id);
    return { slug, status: "erro", rows: 0, message, collectionId: run.id };
  }
}

/** Runs due sources one step at a time (oldest first) within a small time budget, so each scheduled call stays short. */
export async function collectDueRadarSources(opts: { budgetMs?: number; maxSteps?: number } = {}): Promise<CollectSummary[]> {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const started = Date.now();
  const budget = opts.budgetMs ?? 2500;
  const nowIso = new Date().toISOString();
  const { data, error } = await db.from("radar_sources").select("slug,next_run_at").eq("collector_status", "pronto")
    .or(`next_run_at.is.null,next_run_at.lte.${nowIso}`).order("next_run_at", { ascending: true, nullsFirst: true }).limit(opts.maxSteps ?? 3);
  if (error) throw error;
  const out: CollectSummary[] = [];
  for (const row of data ?? []) {
    if (out.length && Date.now() - started > budget) break;
    out.push(await collectRadarSource(row.slug, { trigger: "agendada" }));
  }
  return out;
}
