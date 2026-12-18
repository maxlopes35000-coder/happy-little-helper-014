import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { AnalysisResult } from "@/services/product-intelligence";
import type { QualityCheck } from "@/services/product-doc";
import type { LaunchCheck, ClaimIssue } from "@/services/product-launch";
import { classifyPublicSignal } from "@/services/public-signal-classifier";

type Fail = { status: "forbidden" | "not_found" | "invalid" | "error"; message: string };
type Sb = { rpc: (fn: "can_write_project", args: { _project: string }) => PromiseLike<{ data: unknown }> };

async function canWrite(sb: unknown, projectId: string) {
  const { data } = await (sb as Sb).rpc("can_write_project", { _project: projectId });
  return data === true;
}
const FORBIDDEN: Fail = { status: "forbidden", message: "Seu papel neste projeto só permite ver." };
const admin = async () => (await import("@/integrations/supabase/client.server")).supabaseAdmin;
const like = (q: string) => `%${q.replace(/[%_\\,()]/g, " ").trim()}%`;

// ───────────── PRODUCT HUNTER ─────────────
export type HuntProposal = {
  key: string; title: string; category: string | null; country: string | null; format: string;
  source_id: "radar_ofertas" | "oportunidades_renda" | "radar_sinais"; source_url: string | null; radar_offer_id: string | null;
  collected_at: string; detail: string; duplicate: boolean;
};
export type HuntResult = {
  status: "ok"; jobId: string; query: string; method: string;
  proposals: HuntProposal[];
  demand: { radarSignals: number; countries: string[]; topTerms: { term: string; country: string | null; trend: string | null; value: number | null; unit: string | null; source: string }[]; google: { status: string; message?: string; rows?: { term: string; avgMonthlySearches: number | null; trend: string | null; competition: string | null; lowBid: number | null; highBid: number | null }[]; currency?: string | null; collectedAt?: string } };
  errors: string[];
};

export const huntProducts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid(), query: z.string().trim().min(2).max(120), country: z.string().length(2).nullable(), useGoogleAds: z.boolean() }).parse(d))
  .handler(async ({ data, context }): Promise<HuntResult | Fail> => {
    if (!(await canWrite(context.supabase, data.projectId))) return FORBIDDEN;
    const sb = context.supabase;
    const q = like(data.query);
    const since = new Date(Date.now() - 30 * 86400_000).toISOString();
    const errors: string[] = [];
    const [offers, opps, signals, existing] = await Promise.all([
      sb.from("market_radar_offers").select("id,offer_name,offer_type,category,country_code,source,source_url,last_seen_at,trend").eq("project_id", data.projectId).or(`offer_name.ilike.${q},category.ilike.${q}`).limit(60),
      sb.from("income_opportunities").select("id,name,kind,source_url,risk_level,status,created_at").eq("project_id", data.projectId).ilike("name", q).limit(40),
      (() => { let s = sb.from("radar_signals").select("term,country_code,trend,value,unit,signal_type,collected_at,methodology,source_url").ilike("term", q).gte("collected_at", since).order("collected_at", { ascending: false }).limit(200); if (data.country) s = s.eq("country_code", data.country.toUpperCase()); return s; })(),
      sb.from("product_candidates").select("dedupe_key").eq("project_id", data.projectId).limit(5000),
    ]);
    if (offers.error) errors.push("Radar de Ofertas: leitura falhou.");
    if (opps.error) errors.push("Oportunidades de renda: leitura falhou.");
    if (signals.error) errors.push("Sinais do Radar: leitura falhou.");
    const { dedupeKey } = await import("@/services/product-sources");
    const known = new Set((existing.data ?? []).map((r) => r.dedupe_key));

    const proposals: HuntProposal[] = [];
    for (const o of offers.data ?? []) {
      const key = dedupeKey(o.offer_name, o.source_url);
      proposals.push({ key, title: o.offer_name, category: o.category ?? o.offer_type ?? null, country: o.country_code ?? null, format: /curso/i.test(o.offer_type ?? "") ? "curso" : /e-?book|pdf/i.test(o.offer_type ?? "") ? "ebook" : "outro", source_id: "radar_ofertas", source_url: o.source_url ?? null, radar_offer_id: o.id, collected_at: o.last_seen_at ?? new Date().toISOString(), detail: `Radar · fonte ${o.source ?? "?"}${o.trend ? ` · tendência ${o.trend}` : ""}`, duplicate: known.has(key) });
    }
    for (const o of opps.data ?? []) {
      const key = dedupeKey(o.name, o.source_url);
      proposals.push({ key, title: o.name, category: o.kind ?? null, country: null, format: "outro", source_id: "oportunidades_renda", source_url: o.source_url ?? null, radar_offer_id: null, collected_at: o.created_at, detail: `Oportunidade de renda · risco ${o.risk_level ?? "não avaliado"}`, duplicate: known.has(key) });
    }

    const sig = signals.data ?? [];
    // Public-interest signals become research leads, never claims of products or sales.
    const signalGroups = new Map<string, typeof sig>();
    for (const row of sig) {
      const term = String(row.term ?? "").trim();
      if (!term || !classifyPublicSignal(term)) continue;
      const country = (row.country_code ?? "BR").toUpperCase();
      const groupKey = term.toLocaleLowerCase("pt-BR") + "|" + country;
      const group = signalGroups.get(groupKey) ?? [];
      group.push(row);
      signalGroups.set(groupKey, group);
    }
    for (const group of [...signalGroups.values()].slice(0, 30)) {
      const latest = group.reduce((a, b) => Date.parse(b.collected_at) > Date.parse(a.collected_at) ? b : a);
      const term = String(latest.term).trim();
      const country = (latest.country_code ?? "BR").toUpperCase();
      const title = ("Sinal de demanda: " + term).slice(0, 200);
      const key = dedupeKey(title, null);
      proposals.push({
        key, title, category: classifyPublicSignal(term), country, format: "outro",
        source_id: "radar_sinais", source_url: latest.source_url ?? null, radar_offer_id: null,
        collected_at: latest.collected_at,
        detail: group.length + " registro(s) públicos observados · " + (latest.signal_type ?? "busca") + " · " + (latest.methodology?.slice(0, 80) ?? "Radar") + ". Interesse não comprova produto nem venda.",
        duplicate: known.has(key),
      });
    }
    const demand: HuntResult["demand"] = {
      radarSignals: sig.length,
      countries: [...new Set(sig.map((s) => s.country_code).filter(Boolean) as string[])],
      topTerms: sig.slice(0, 15).map((s) => ({ term: s.term, country: s.country_code, trend: s.trend, value: s.value == null ? null : Number(s.value), unit: s.unit, source: s.methodology.slice(0, 80) })),
      google: { status: "skipped" },
    };
    if (data.useGoogleAds) {
      if (!data.country) demand.google = { status: "invalid", message: "Escolha um país para consultar o Google Ads." };
      else {
        const { lookupKeywordMetrics } = await import("@/lib/google-ads-research.server");
        const g = await lookupKeywordMetrics([data.query], data.country);
        if (g.status === "ok") demand.google = { status: "ok", currency: g.currency, collectedAt: g.collectedAt, rows: g.rows.map((r) => ({ term: r.term, avgMonthlySearches: r.avgMonthlySearches, trend: r.trend, competition: r.competition, lowBid: r.lowBid, highBid: r.highBid })) };
        else { demand.google = { status: g.status, message: g.message }; errors.push(`Google Ads: ${g.message}`); }
      }
    }

    const sources = ["radar_ofertas", "oportunidades_renda", "radar_sinais", ...(demand.google.status === "ok" ? ["google_ads"] : [])];
    const method = (`Busca por “${data.query}” nas ofertas do Radar e oportunidades do projeto, nos sinais oficiais dos últimos 30 dias${data.useGoogleAds ? " e no Planejador do Google Ads" : ""}.`).slice(0, 300);
    const db = await admin();
    const { data: job, error } = await db.from("product_research_jobs").insert({
      project_id: data.projectId, query: data.query, country: data.country?.toUpperCase() ?? null, method, sources,
      found: proposals.length, duplicates: proposals.filter((p) => p.duplicate).length, errors: errors as never, needs_review: true,
      result: { demand, proposals: proposals.slice(0, 100) } as never, created_by: context.userId,
    }).select("id").single();
    if (error || !job) return { status: "error", message: "A busca rodou, mas não foi possível salvar o histórico." };
    return { status: "ok", jobId: job.id, query: data.query, method, proposals, demand, errors };
  });

const CandidateRow = z.object({
  title: z.string().trim().min(2).max(200),
  category: z.string().trim().max(80).nullable().optional(),
  niche: z.string().trim().max(120).nullable().optional(),
  description: z.string().trim().max(4000).nullable().optional(),
  audience: z.string().trim().max(500).nullable().optional(),
  country: z.string().length(2).nullable().optional(),
  language: z.string().regex(/^[a-z]{2}(-[A-Z]{2})?$/).nullable().optional(),
  product_kind: z.enum(["digital", "fisico"]).default("digital"),
  format: z.enum(["ebook", "pdf", "curso", "minicurso", "aula", "template", "planilha", "checklist", "kit", "guia", "apostila", "fisico", "outro"]).default("outro"),
  source_id: z.enum(["manual", "url_manual", "radar_ofertas", "radar_sinais", "oportunidades_renda", "ia_hipotese", "drive_de_pobre"]),
  source_url: z.string().url().max(2000).nullable().optional(),
  collected_at: z.string().datetime().nullable().optional(),
  observed_price_cents: z.number().int().min(0).max(100_000_000).nullable().optional(),
  currency: z.string().regex(/^[A-Z]{3}$/).nullable().optional(),
  distribution_model: z.string().trim().max(120).nullable().optional(),
  radar_offer_id: z.string().uuid().nullable().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
});
export type CandidateInput = z.infer<typeof CandidateRow>;

/** Imports candidates idempotently (same title+address = duplicate). Every import starts with "Direitos desconhecidos". */
export const importCandidates = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid(), jobId: z.string().uuid().nullable(), rows: z.array(CandidateRow).min(1).max(100) }).parse(d))
  .handler(async ({ data, context }): Promise<{ status: "ok"; imported: number; duplicates: number; blockedRights: number; ids: string[] } | Fail> => {
    if (!(await canWrite(context.supabase, data.projectId))) return FORBIDDEN;
    const { dedupeKey, sourceForUrl } = await import("@/services/product-sources");
    const rows = data.rows.map((r) => {
      const source_id = r.source_id === "url_manual" && r.source_url ? sourceForUrl(r.source_url) : r.source_id;
      return {
        project_id: data.projectId, title: r.title, category: r.category ?? null, niche: r.niche ?? null, description: r.description ?? null, audience: r.audience ?? null,
        country: r.country?.toUpperCase() ?? null, language: r.language ?? null, product_kind: r.product_kind, format: r.format, source_id, source_url: r.source_url ?? null,
        collected_at: r.collected_at ?? new Date().toISOString(), observed_price_cents: r.observed_price_cents ?? null, currency: r.observed_price_cents != null ? r.currency ?? null : null,
        distribution_model: r.distribution_model ?? null, confidence: source_id === "ia_hipotese" ? "hipotese" : r.source_id === "manual" ? "estimado" : "observado",
        radar_offer_id: r.radar_offer_id ?? null, notes: r.notes ?? null, research_job_id: data.jobId, dedupe_key: dedupeKey(r.title, r.source_url),
      };
    });
    if (rows.some((r) => r.observed_price_cents != null && !r.currency)) return { status: "invalid", message: "Informe a moeda do preço observado." };
    const { data: inserted, error } = await context.supabase.from("product_candidates").upsert(rows, { onConflict: "project_id,dedupe_key", ignoreDuplicates: true }).select("id");
    if (error) { console.error("[product-factory] import failed", error.message); return { status: "error", message: "Não foi possível salvar os candidatos." }; }
    const ids = (inserted ?? []).map((r) => r.id);
    if (ids.length) {
      const { error: rErr } = await context.supabase.from("product_rights_evidence").insert(ids.map((id) => ({ candidate_id: id, project_id: data.projectId, rights_class: "unknown" })));
      if (rErr) console.error("[product-factory] rights seed failed", rErr.message);
    }
    const duplicates = rows.length - ids.length;
    if (data.jobId) {
      const db = await admin();
      const { data: job } = await db.from("product_research_jobs").select("imported,duplicates,blocked_rights,project_id").eq("id", data.jobId).maybeSingle();
      if (job && job.project_id === data.projectId) await db.from("product_research_jobs").update({ imported: job.imported + ids.length, duplicates: job.duplicates + duplicates, blocked_rights: job.blocked_rights + ids.length }).eq("id", data.jobId);
    }
    return { status: "ok", imported: ids.length, duplicates, blockedRights: ids.length, ids };
  });

// ───────────── PRODUCT INTELLIGENCE ─────────────
const Money = z.number().int().min(0).max(100_000_000).nullable();
const Pct = z.number().min(0).max(100).nullable();
const AnalyzeInput = z.object({
  candidateId: z.string().uuid(),
  path: z.enum(["original", "revenda"]),
  term: z.string().trim().max(80).nullable(),
  country: z.string().length(2).nullable(),
  useGoogleAds: z.boolean(),
  useAiAudience: z.boolean(),
  economics: z.object({ mode: z.enum(["own", "affiliate"]), currency: z.string().regex(/^[A-Z]{3}$/), priceCents: Money, productCostCents: Money, commissionPct: Pct, shippingCents: Money, paymentFeePct: Pct, paymentFeeFixedCents: Money, taxPct: Pct, refundRatePct: Pct, otherCostsCents: Money }),
  competition: z.object({ competitorsObserved: z.number().int().min(0).max(10000).nullable(), positioning: z.string().max(600).nullable(), differentiation: z.string().max(600).nullable() }),
  audience: z.object({ buyer: z.string().max(500).nullable(), problem: z.string().max(500).nullable(), transformation: z.string().max(500).nullable(), objections: z.array(z.string().max(300)).max(10) }),
});

export const analyzeCandidate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => AnalyzeInput.parse(d))
  .handler(async ({ data, context }): Promise<{ status: "ok"; analysisId: string; result: AnalysisResult; googleMessage: string | null; aiMessage: string | null } | Fail> => {
    const sb = context.supabase;
    const { data: cand } = await sb.from("product_candidates").select("id,project_id,title,niche,category,description,audience,status,observed_price_cents,currency").eq("id", data.candidateId).maybeSingle();
    if (!cand) return { status: "not_found", message: "Candidato não encontrado." };
    if (!(await canWrite(sb, cand.project_id))) return FORBIDDEN;
    const [{ evaluateRights }, { analyzeOpportunity }] = await Promise.all([import("@/services/product-rights"), import("@/services/product-intelligence")]);
    const term = data.term?.trim() || cand.niche || cand.title;
    const since = new Date(Date.now() - 30 * 86400_000).toISOString();

    const [rights, signals, peers, cap, snaps] = await Promise.all([
      sb.from("product_rights_evidence").select("*").eq("candidate_id", cand.id).maybeSingle(),
      sb.from("radar_signals").select("country_code").ilike("term", like(term)).gte("collected_at", since).limit(500),
      sb.from("product_candidates").select("observed_price_cents,currency").eq("project_id", cand.project_id).not("observed_price_cents", "is", null).or(`niche.ilike.${like(cand.niche ?? cand.title)},category.ilike.${like(cand.category ?? cand.title)}`).limit(500),
      sb.from("radar_risk_ceilings").select("max_test_cost_cents,currency").eq("project_id", cand.project_id).maybeSingle(),
      sb.from("site_search_snapshots").select("data,refreshed_at").eq("project_id", cand.project_id).limit(20),
    ]);
    const rv = evaluateRights(rights.data as never);

    let googleMessage: string | null = null;
    let g: { avg: number | null; trend: "alta" | "estavel" | "baixa" | null; comp: "baixa" | "média" | "alta" | null; lo: number | null; hi: number | null; cur: string | null; at: string | null } = { avg: null, trend: null, comp: null, lo: null, hi: null, cur: null, at: null };
    if (data.useGoogleAds && data.country) {
      const { lookupKeywordMetrics } = await import("@/lib/google-ads-research.server");
      const r = await lookupKeywordMetrics([term], data.country);
      if (r.status === "ok" && r.rows[0]) {
        const row = r.rows[0];
        g = { avg: row.avgMonthlySearches, trend: row.trend, comp: row.competition, lo: row.lowBid != null ? Math.round(row.lowBid * 100) : null, hi: row.highBid != null ? Math.round(row.highBid * 100) : null, cur: r.currency, at: r.collectedAt };
      } else if (r.status !== "ok") googleMessage = r.message;
    } else if (data.useGoogleAds) googleMessage = "Escolha um país para consultar o Google Ads.";

    const samePrices = (peers.data ?? []).filter((p) => p.currency === data.economics.currency).map((p) => p.observed_price_cents as number);
    let ownTraffic = null as null | { searchClicks: number | null; searchImpressions: number | null; conversionsTracked: boolean; source: string | null };
    const snapRows = (snaps.data ?? []).map((s) => s.data as { queries?: { key: string; clicks: number; impressions: number }[] } | null).filter(Boolean);
    if (snapRows.length) {
      const t = term.toLowerCase();
      const matches = snapRows.flatMap((d) => (d!.queries ?? []).filter((q) => q.key.toLowerCase().includes(t)));
      ownTraffic = { searchClicks: matches.reduce((n, q) => n + q.clicks, 0), searchImpressions: matches.reduce((n, q) => n + q.impressions, 0), conversionsTracked: false, source: "Search Console (consultas com o termo, últimos 28 dias)" };
    }

    let audience = { ...data.audience, questions: [] as string[], benefits: [] as string[], language: null as string | null, origin: (data.audience.problem || data.audience.buyer ? "usuario" : null) as "usuario" | "ia_hipotese" | null };
    let aiMessage: string | null = null;
    if (data.useAiAudience && !data.audience.problem && !data.audience.buyer) {
      const { runFactoryJson, AudienceSchema } = await import("@/lib/product-factory-ai.server");
      const ai = await runFactoryJson(AudienceSchema, `Monte HIPÓTESES (não fatos) sobre o público de um possível produto. Tema: “${cand.title}”. Nicho: ${cand.niche ?? "não informado"}. Descrição registrada: ${cand.description ?? "nenhuma"}. Público registrado: ${cand.audience ?? "nenhum"}. Responda curto: quem compraria, problema, transformação buscada, até 5 objeções, até 5 dúvidas antes da compra, até 5 benefícios relevantes e o tom de linguagem adequado. Não invente números.`);
      if (ai.ok) audience = { buyer: ai.value.buyer, problem: ai.value.problem, transformation: ai.value.transformation, objections: ai.value.objections.slice(0, 5), questions: ai.value.questions.slice(0, 5), benefits: ai.value.benefits.slice(0, 5), language: ai.value.language, origin: "ia_hipotese" };
      else aiMessage = ai.message;
    }

    const capOk = cap.data && cap.data.currency === data.economics.currency ? cap.data.max_test_cost_cents : null;
    const result = analyzeOpportunity({
      path: data.path, rightsCanSell: rv.canSell, rightsReasons: rv.reasons,
      demand: { avgMonthlySearches: g.avg, trend: g.trend, competition: g.comp, lowBidCents: g.lo, highBidCents: g.hi, bidCurrency: g.cur, term, country: data.country?.toUpperCase() ?? null, collectedAt: g.at, radarSignals: (signals.data ?? []).length, radarCountries: [...new Set((signals.data ?? []).map((s) => s.country_code).filter(Boolean) as string[])] },
      competition: { competitorsObserved: data.competition.competitorsObserved ?? (samePrices.length ? samePrices.length : null), priceMinCents: samePrices.length ? Math.min(...samePrices) : null, priceMaxCents: samePrices.length ? Math.max(...samePrices) : null, priceCurrency: samePrices.length ? data.economics.currency : null, positioning: data.competition.positioning, differentiation: data.competition.differentiation },
      audience, economics: data.economics, riskCapCents: capOk, ownTraffic,
    });
    const db = await admin();
    const { data: row, error } = await db.from("product_analyses").insert({ project_id: cand.project_id, candidate_id: cand.id, verdict: result.verdict, inputs: { ...data, term, audience } as never, result: result as never, created_by: context.userId }).select("id").single();
    if (error || !row) return { status: "error", message: "A análise foi feita, mas não foi possível salvar." };
    if (cand.status === "encontrado") await sb.from("product_candidates").update({ status: "em_analise" }).eq("id", cand.id);
    return { status: "ok", analysisId: row.id, result, googleMessage, aiMessage };
  });

// ───────────── PRODUCT FACTORY (AI writing) ─────────────
async function loadBuild(sb: unknown, buildId: string) {
  const { data } = await (sb as { from: (t: "product_builds") => { select: (s: string) => { eq: (c: string, v: string) => { maybeSingle: () => PromiseLike<{ data: Record<string, unknown> | null }> } } } })
    .from("product_builds").select("*").eq("id", buildId).maybeSingle();
  return data as null | { id: string; project_id: string; title: string; product_type: string; audience: string | null; goal: string | null; depth: "essencial" | "completo" | "aprofundado"; language: string; doc: unknown; theme: Record<string, unknown>; manual_checks: Record<string, boolean>; status: string; candidate_id: string | null; rights_basis: "own_content" | "licensed_candidate"; own_content_confirmed: boolean; planned_price_cents: number | null; unit_cost_cents: number | null; payment_fee_pct: number | null; tax_pct: number | null; currency: string; sales_product_id: string | null; quality: { ok: boolean } | null; quality_checked_at: string | null; updated_at: string };
}

export const suggestProductIdeas = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid(), candidateId: z.string().uuid().nullable(), theme: z.string().trim().max(200) }).parse(d))
  .handler(async ({ data, context }): Promise<{ status: "ok"; ideas: { title: string; product_type: string; audience: string; problem: string; why: string; differentiation: string }[] } | Fail> => {
    if (!(await canWrite(context.supabase, data.projectId))) return FORBIDDEN;
    let ctx = `Tema: ${data.theme || "não informado"}.`;
    if (data.candidateId) {
      const [{ data: c }, { data: a }] = await Promise.all([
        context.supabase.from("product_candidates").select("title,niche,description,audience").eq("id", data.candidateId).eq("project_id", data.projectId).maybeSingle(),
        context.supabase.from("product_analyses").select("result").eq("candidate_id", data.candidateId).order("created_at", { ascending: false }).limit(1).maybeSingle(),
      ]);
      if (c) ctx += ` Oportunidade de referência (NÃO copiar): “${c.title}”, nicho ${c.niche ?? "?"}, público ${c.audience ?? "?"}.`;
      const ans = (a?.result as { answers?: { q: string; a: string }[] } | null)?.answers;
      if (ans) ctx += ` Análise registrada: ${ans.slice(0, 7).map((x) => `${x.q} ${x.a}`).join(" | ").slice(0, 2000)}`;
    }
    if (!data.theme && !data.candidateId) return { status: "invalid", message: "Informe um tema ou escolha uma oportunidade." };
    const { runFactoryJson, IdeasSchema } = await import("@/lib/product-factory-ai.server");
    const r = await runFactoryJson(IdeasSchema, `${ctx}\nSugira de 3 a 5 ideias de produtos digitais ORIGINAIS (e-book, guia, checklist, planilha, apostila, caderno de exercícios, kit) que resolvam necessidades desse público de um jeito diferente das ofertas existentes. product_type deve ser um de: ebook, guia, apostila, manual, checklist, planilha, template, caderno_exercicios, kit, minicurso. Em "why", explique a hipótese sem números inventados.`);
    if (!r.ok) return { status: "error", message: r.message };
    return { status: "ok", ideas: r.value.ideas.slice(0, 5) };
  });

export const planBuild = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ buildId: z.string().uuid(), overwrite: z.boolean() }).parse(d))
  .handler(async ({ data, context }): Promise<{ status: "ok"; chapters: number } | Fail> => {
    const b = await loadBuild(context.supabase, data.buildId);
    if (!b) return { status: "not_found", message: "Produto não encontrado." };
    if (!(await canWrite(context.supabase, b.project_id))) return FORBIDDEN;
    const { normalizeDoc } = await import("@/services/product-doc");
    const doc = normalizeDoc(b.doc);
    if (doc.chapters.length && !data.overwrite) return { status: "invalid", message: "O produto já tem capítulos. Confirme para substituir o planejamento." };
    const counts = { essencial: "4 a 5", completo: "6 a 8", aprofundado: "8 a 12" }[b.depth];
    const { runFactoryJson, OutlineSchema } = await import("@/lib/product-factory-ai.server");
    const r = await runFactoryJson(OutlineSchema, `Planeje um(a) ${b.product_type} chamado(a) “${b.title}”, idioma ${b.language}.
Público: ${doc.audience || b.audience || "defina"}. Objetivo: ${b.goal || "defina"}. Problema: ${doc.problem || "defina"}.
Siga o fluxo: público → problema central → transformação educacional → estrutura lógica. Crie ${counts} capítulos, cada um com objetivo e 2 a 5 títulos de seções, em ordem de aprendizado. Subtítulo curto e honesto.`, "medium");
    if (!r.ok) return { status: "error", message: r.message };
    const next = { ...doc, subtitle: r.value.subtitle.slice(0, 200), audience: r.value.audience.slice(0, 500), problem: r.value.problem.slice(0, 800), transformation: r.value.transformation.slice(0, 800),
      chapters: r.value.chapters.slice(0, 15).map((c, i) => ({ id: `cap-${i + 1}`, title: c.title.slice(0, 160), objective: c.objective.slice(0, 500), sections: c.sections.slice(0, 6).map((h) => ({ heading: h.slice(0, 160), body: "" })), exercises: [] })) };
    const { error } = await context.supabase.from("product_builds").update({ doc: next as never }).eq("id", b.id);
    if (error) return { status: "error", message: error.message.includes("build_published") ? "Produto publicado não pode ser alterado. Crie uma nova versão." : "Não foi possível salvar o planejamento." };
    return { status: "ok", chapters: next.chapters.length };
  });

export const writeBuildPart = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ buildId: z.string().uuid(), part: z.union([z.literal("intro"), z.literal("conclusion"), z.number().int().min(0).max(39)]) }).parse(d))
  .handler(async ({ data, context }): Promise<{ status: "ok"; words: number; removedCitations: number } | Fail> => {
    const b = await loadBuild(context.supabase, data.buildId);
    if (!b) return { status: "not_found", message: "Produto não encontrado." };
    if (!(await canWrite(context.supabase, b.project_id))) return FORBIDDEN;
    const { normalizeDoc, wordCount, MIN_CHAPTER_WORDS } = await import("@/services/product-doc");
    const doc = normalizeDoc(b.doc);
    const refs = doc.references.length ? doc.references.map((r) => `[${r.id}] ${r.name} (${r.url}) — uso: ${r.usedFor}`).join("\n") : "Nenhuma referência registrada: NÃO use números nem cite estudos.";
    const outline = doc.chapters.map((c, i) => `${i + 1}. ${c.title}`).join("\n");
    const base = `Produto: ${b.product_type} “${b.title}” — ${doc.subtitle}. Idioma ${b.language}. Público: ${doc.audience}. Problema: ${doc.problem}. Transformação: ${doc.transformation}.\nSumário:\n${outline}\nReferências permitidas:\n${refs}`;
    const { runFactoryJson, ChapterSchema, TextSchema } = await import("@/lib/product-factory-ai.server");
    const validIds = new Set(doc.references.map((r) => r.id));
    let removed = 0;
    const stripCites = (t: string) => t.replace(/\[(\d{1,3})\]/g, (m, n) => (validIds.has(Number(n)) ? m : (removed++, "")));
    if (data.part === "intro" || data.part === "conclusion") {
      const r = await runFactoryJson(TextSchema, `${base}\nEscreva a ${data.part === "intro" ? "INTRODUÇÃO (para quem é, o que vai aprender, como usar o material)" : "CONCLUSÃO (resumo do caminho, próximos passos práticos, sem promessas)"} com 250 a 450 palavras.`);
      if (!r.ok) return { status: "error", message: r.message };
      const text = stripCites(r.value.text).slice(0, 8000);
      const next = { ...doc, [data.part]: text };
      const { error } = await context.supabase.from("product_builds").update({ doc: next as never }).eq("id", b.id);
      if (error) return { status: "error", message: "Não foi possível salvar o texto." };
      return { status: "ok", words: wordCount(text), removedCitations: removed };
    }
    const ch = doc.chapters[data.part];
    if (!ch) return { status: "invalid", message: "Capítulo não encontrado." };
    const min = MIN_CHAPTER_WORDS[b.depth];
    const r = await runFactoryJson(ChapterSchema, `${base}\nEscreva o CAPÍTULO ${data.part + 1}: “${ch.title}”. Objetivo: ${ch.objective}.\nSeções (use exatamente estes títulos, nesta ordem): ${ch.sections.map((s) => s.heading).join(" | ") || "defina 3 seções"}.\nTotal de ${min + 100} a ${min * 2} palavras no capítulo, com exemplos originais ilustrativos, pelo menos uma lista ou tabela quando ajudar e um quadro de atenção ("> ") com um cuidado prático. Inclua 2 a 4 exercícios práticos ao final.`, "medium");
    if (!r.ok) return { status: "error", message: r.message };
    const sections = r.value.sections.slice(0, 12).map((s) => ({ heading: s.heading.slice(0, 160), body: stripCites(s.body).slice(0, 20000) }));
    const next = { ...doc, chapters: doc.chapters.map((c, i) => (i === data.part ? { ...c, sections, exercises: r.value.exercises.slice(0, 8).map((e) => stripCites(e).slice(0, 1000)) } : c)) };
    const { error } = await context.supabase.from("product_builds").update({ doc: next as never }).eq("id", b.id);
    if (error) return { status: "error", message: error.message.includes("build_published") ? "Produto publicado não pode ser alterado." : "Não foi possível salvar o capítulo." };
    return { status: "ok", words: sections.reduce((n, s) => n + wordCount(s.body), 0), removedCitations: removed };
  });

/** Renders the PDF on the server and runs every automatic check. Only this function can mark a product "pronto para revisão". */
export const checkBuildQuality = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ buildId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ status: "ok"; ok: boolean; checks: QualityCheck[] } | Fail> => {
    const b = await loadBuild(context.supabase, data.buildId);
    if (!b) return { status: "not_found", message: "Produto não encontrado." };
    if (!(await canWrite(context.supabase, b.project_id))) return FORBIDDEN;
    if (b.status === "publicado" || b.status === "arquivado") return { status: "invalid", message: "Produto publicado ou arquivado não é revisado de novo." };
    const [{ normalizeDoc, runQualityChecks }, { renderProductPdf }] = await Promise.all([import("@/services/product-doc"), import("@/lib/product-pdf")]);
    const doc = normalizeDoc(b.doc);
    let stats = null;
    try {
      const { loadPdfFonts, themeIsSerif } = await import("@/lib/product-pdf");
      const themeId = String(b.theme?.id ?? "carbono");
      const { getRequest } = await import("@tanstack/react-start/server");
      const origin = new URL(getRequest().url).origin;
      const fontBytes = await loadPdfFonts(themeIsSerif(themeId), origin);
      stats = (await renderProductPdf({ title: b.title, productType: b.product_type, doc, themeId, fontBytes })).stats;
    } catch (e) { console.error("[product-factory] pdf render failed", e instanceof Error ? e.message : e); }
    const q = runQualityChecks({ title: b.title, productType: b.product_type, depth: b.depth, doc, manual: b.manual_checks ?? {}, pdf: stats });
    const db = await admin();
    const status = q.ok ? (b.status === "aprovado_venda" ? "aprovado_venda" : "pronto_revisao") : "em_preparacao";
    const { error } = await db.from("product_builds").update({ quality: q as never, quality_checked_at: new Date().toISOString(), status }).eq("id", b.id).eq("updated_at", b.updated_at);
    if (error) return { status: "error", message: "A revisão rodou, mas não foi possível salvar." };
    return { status: "ok", ok: q.ok, checks: q.checks };
  });

// ───────────── LAUNCH BUILDER ─────────────
export const draftOffer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ buildId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ status: "ok"; issues: ClaimIssue[] } | Fail> => {
    const b = await loadBuild(context.supabase, data.buildId);
    if (!b) return { status: "not_found", message: "Produto não encontrado." };
    if (!(await canWrite(context.supabase, b.project_id))) return FORBIDDEN;
    const [{ normalizeDoc }, { normalizeOffer, checkOfferClaims }] = await Promise.all([import("@/services/product-doc"), import("@/services/product-launch")]);
    const doc = normalizeDoc(b.doc);
    if (!doc.chapters.length) return { status: "invalid", message: "Escreva o produto antes de montar a oferta." };
    const summary = doc.chapters.map((c, i) => `${i + 1}. ${c.title} — ${c.objective}`).join("\n");
    const { runFactoryJson, OfferSchema } = await import("@/lib/product-factory-ai.server");
    const r = await runFactoryJson(OfferSchema, `Monte a oferta comercial de “${b.title}” (${b.product_type}) — ${doc.subtitle}. Público: ${doc.audience}. Problema: ${doc.problem}. Transformação: ${doc.transformation}.
Capítulos (o que o produto REALMENTE entrega):\n${summary}
Regras: cada benefício deve apontar o número do capítulo que o entrega (campo chapter). Sem depoimentos, sem escassez ou urgência, sem "garantido", sem números que não estejam no produto, sem citar vendas ou alunos. Página de vendas em seções curtas usando a mesma marcação. 3 a 5 anúncios curtos, 2 roteiros de vídeo de 30–45 s, 3 e-mails de divulgação, kit de afiliados com regras de divulgação honesta. Em priceNote, sugira como apresentar o preço sem inventar valor percebido.`, "medium");
    if (!r.ok) return { status: "error", message: r.message };
    const offer = normalizeOffer(r.value);
    const issues = checkOfferClaims(offer, doc);
    const { error } = await context.supabase.from("product_launches").upsert({ build_id: b.id, project_id: b.project_id, offer: offer as never }, { onConflict: "build_id" });
    if (error) return { status: "error", message: "Não foi possível salvar a oferta." };
    return { status: "ok", issues };
  });

export const createSalesProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ buildId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ status: "ok"; productId: string } | Fail> => {
    const sb = context.supabase;
    const b = await loadBuild(sb, data.buildId);
    if (!b) return { status: "not_found", message: "Produto não encontrado." };
    if (!(await canWrite(sb, b.project_id))) return FORBIDDEN;
    if (b.sales_product_id) return { status: "ok", productId: b.sales_product_id };
    if (!b.quality?.ok) return { status: "invalid", message: "Passe na revisão de qualidade antes de cadastrar em Vendas." };
    if (!b.planned_price_cents || b.planned_price_cents <= 0) return { status: "invalid", message: "Defina o preço planejado." };
    const { data: launch } = await sb.from("product_launches").select("offer").eq("build_id", b.id).maybeSingle();
    const offer = (launch?.offer ?? {}) as { description?: string; subtitle?: string };
    const { normalizeDoc } = await import("@/services/product-doc");
    const doc = normalizeDoc(b.doc);
    const { data: p, error } = await sb.from("products").insert({ project_id: b.project_id, name: b.title, type: b.product_type === "fisico" ? "physical" : "digital", description: (offer.description || doc.subtitle || "").slice(0, 2000) || null, status: "draft", price_cents: b.planned_price_cents, cost_cents: b.unit_cost_cents ?? 0, currency: b.currency }).select("id").single();
    if (error || !p) return { status: "error", message: "Não foi possível cadastrar em Vendas." };
    const { error: e2 } = await sb.from("product_builds").update({ sales_product_id: p.id }).eq("id", b.id);
    if (e2) return { status: "error", message: "Produto criado em Vendas, mas não foi possível ligar à Fábrica." };
    return { status: "ok", productId: p.id };
  });

async function gateFor(sb: unknown, buildId: string, explicitApproval: boolean) {
  const s = sb as import("@supabase/supabase-js").SupabaseClient;
  const b = await loadBuild(s, buildId);
  if (!b) return null;
  const [{ normalizeDoc }, { normalizeOffer, launchGate }] = await Promise.all([import("@/services/product-doc"), import("@/services/product-launch")]);
  const [rights, versions, launch, product, offers] = await Promise.all([
    b.candidate_id ? s.from("product_rights_evidence").select("*").eq("candidate_id", b.candidate_id).maybeSingle() : Promise.resolve({ data: null }),
    s.from("product_build_versions").select("id", { count: "exact", head: true }).eq("build_id", b.id).not("file_path", "is", null),
    s.from("product_launches").select("offer").eq("build_id", b.id).maybeSingle(),
    b.sales_product_id ? s.from("products").select("id,price_cents,currency").eq("id", b.sales_product_id).maybeSingle() : Promise.resolve({ data: null }),
    b.sales_product_id ? s.from("offers").select("id", { count: "exact", head: true }).eq("product_id", b.sales_product_id).eq("status", "active") : Promise.resolve({ count: 0 }),
  ]);
  const gate = launchGate({
    rightsBasis: b.rights_basis, ownContentConfirmed: b.own_content_confirmed, candidateRights: (rights as { data: unknown }).data as never,
    qualityOk: Boolean(b.quality?.ok), qualityStale: !b.quality_checked_at, exportedVersions: (versions as { count: number | null }).count ?? 0,
    plannedPriceCents: b.planned_price_cents, unitCostCents: b.unit_cost_cents, paymentFeePct: b.payment_fee_pct == null ? null : Number(b.payment_fee_pct), taxPct: b.tax_pct == null ? null : Number(b.tax_pct), currency: b.currency,
    offer: normalizeOffer((launch as { data: { offer: unknown } | null }).data?.offer), doc: normalizeDoc(b.doc),
    salesProduct: (product as { data: { id: string; price_cents: number; currency: string } | null }).data, activeCheckoutOffers: (offers as { count: number | null }).count ?? 0, explicitApproval,
  });
  return { b, gate };
}

export const reviewLaunch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ buildId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ status: "ok"; checks: LaunchCheck[]; marginCents: number | null } | Fail> => {
    const r = await gateFor(context.supabase, data.buildId, false);
    if (!r) return { status: "not_found", message: "Produto não encontrado." };
    return { status: "ok", checks: r.gate.checks, marginCents: r.gate.marginCents };
  });

/** Sale approval: recomputes every check on the server; nothing is published or charged. */
export const approveBuildForSale = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ buildId: z.string().uuid(), confirm: z.literal(true) }).parse(d))
  .handler(async ({ data, context }): Promise<{ status: "ok"; approved: boolean; checks: LaunchCheck[] } | Fail> => {
    const r = await gateFor(context.supabase, data.buildId, data.confirm);
    if (!r) return { status: "not_found", message: "Produto não encontrado." };
    if (!(await canWrite(context.supabase, r.b.project_id))) return FORBIDDEN;
    if (!r.gate.ok) return { status: "ok", approved: false, checks: r.gate.checks };
    const db = await admin();
    const { error } = await db.from("product_builds").update({ status: "aprovado_venda", approval_checks: r.gate.checks as never, approved_by: context.userId, approved_at: new Date().toISOString() }).eq("id", r.b.id).eq("updated_at", r.b.updated_at);
    if (error) return { status: "error", message: "Não foi possível registrar a aprovação." };
    return { status: "ok", approved: true, checks: r.gate.checks };
  });

export const sendLaunchToCampaign = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ buildId: z.string().uuid(), channel: z.enum(["google", "meta", "tiktok"]) }).parse(d))
  .handler(async ({ data, context }): Promise<{ status: "ok"; draftId: string } | Fail> => {
    const sb = context.supabase;
    const b = await loadBuild(sb, data.buildId);
    if (!b) return { status: "not_found", message: "Produto não encontrado." };
    if (!(await canWrite(sb, b.project_id))) return FORBIDDEN;
    if (b.status !== "aprovado_venda" && b.status !== "publicado") return { status: "invalid", message: "Aprove o produto para venda antes de planejar campanhas." };
    const { data: launch } = await sb.from("product_launches").select("offer").eq("build_id", b.id).maybeSingle();
    const { normalizeOffer } = await import("@/services/product-launch");
    const offer = normalizeOffer(launch?.offer);
    const { data: draft, error } = await sb.from("campaign_drafts").insert({
      project_id: b.project_id, name: `Lançamento — ${b.title}`.slice(0, 120), channel: data.channel, objective: "sales", product_id: b.sales_product_id,
      audience_note: (offer.audience || null)?.slice(0, 500) ?? null, headlines: offer.adTexts.slice(0, 15).map((t) => t.slice(0, 90)), descriptions: [offer.description.slice(0, 300)].filter(Boolean).slice(0, 5), currency: b.currency,
    }).select("id").single();
    if (error || !draft) return { status: "error", message: "Não foi possível criar o rascunho de campanha." };
    await sb.from("product_launches").upsert({ build_id: b.id, project_id: b.project_id, campaign_draft_id: draft.id, offer: offer as never }, { onConflict: "build_id" });
    return { status: "ok", draftId: draft.id };
  });
