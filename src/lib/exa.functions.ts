import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import type { ExaResearchMode, ExaSearchRequest } from "@/services/intelligence/exa-provider";

const ALLOWED_ROLES = new Set(["Owner", "Admin", "Editor", "Viewer"]);
const VALID_MODES = new Set<ExaResearchMode>(["produtora", "radar", "criativos", "ia"]);

async function assertWorkspaceMember(supabase: SupabaseClient<Database>, userId: string) {
  const { data, error } = await supabase
    .from("organization_members")
    .select("role")
    .eq("user_id", userId)
    .limit(10);
  if (error) throw new Error("Não foi possível verificar sua permissão de acesso.");
  if (!(data ?? []).some((m) => ALLOWED_ROLES.has(String(m.role)))) {
    throw new Error("Acesso restrito a membros autorizados da organização.");
  }
}

const str = (v: unknown, max = 140) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);

/** Status real e telemetria segura da Exa AI (sem expor segredos ou saldos fictícios). */
export const getExaControlStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertWorkspaceMember(context.supabase, context.userId);
    const { getExaTelemetry } = await import("@/lib/exa.server");
    return getExaTelemetry();
  });

/** Executa teste real de autenticação contra a API oficial da Exa AI (fail-closed se EXA_API_KEY ausente). */
export const testExaConnectionFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertWorkspaceMember(context.supabase, context.userId);
    const { testExaConnection } = await import("@/lib/exa.server");
    return testExaConnection();
  });

/** Executa pesquisa de inteligência de mercado/infoprodutos/criativos via Exa AI com cache e fallback. */
export const runExaResearch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: Partial<ExaSearchRequest>): ExaSearchRequest => {
    const mode: ExaResearchMode = input?.mode && VALID_MODES.has(input.mode) ? input.mode : "radar";
    const out: ExaSearchRequest = {
      mode,
      query: typeof input?.query === "string" ? input.query.trim().slice(0, 240) : "",
      forceRefresh: Boolean(input?.forceRefresh),
    };
    const niche = str(input?.niche); if (niche) out.niche = niche;
    const country = str(input?.country, 40); if (country) out.country = country;
    const language = str(input?.language, 40); if (language) out.language = language;
    const audience = str(input?.audience); if (audience) out.audience = audience;
    const pain = str(input?.pain); if (pain) out.pain = pain;
    const desire = str(input?.desire); if (desire) out.desire = desire;
    const productType = str(input?.productType, 80); if (productType) out.productType = productType;
    const competition = str(input?.competition, 60); if (competition) out.competition = competition;
    const priceBand = str(input?.priceBand, 60); if (priceBand) out.priceBand = priceBand;
    if (typeof input?.numResults === "number" && Number.isFinite(input.numResults)) {
      out.numResults = Math.max(1, Math.min(10, Math.floor(input.numResults)));
    }
    return out;
  })
  .handler(async ({ data, context }) => {
    await assertWorkspaceMember(context.supabase, context.userId);
    const { searchExa } = await import("@/lib/exa.server");
    return searchExa(data);
  });

/** Extrai conteúdo sanitizado de páginas públicas HTTPS via Exa /contents. */
export const extractExaUrls = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { urls?: unknown }) => ({
    urls: Array.isArray(input?.urls)
      ? input.urls.filter((u): u is string => typeof u === "string" && u.trim().length > 0).slice(0, 5)
      : [],
  }))
  .handler(async ({ data, context }) => {
    await assertWorkspaceMember(context.supabase, context.userId);
    const { extractExaContents } = await import("@/lib/exa.server");
    return extractExaContents(data.urls);
  });