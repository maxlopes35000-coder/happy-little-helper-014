import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { MAX_IMPORT_ROWS, TREND_TO_DB, offerKey, validateOfferRow } from "@/services/radar/offer-import";

export type ImportOffersResult = { status: "ok"; saved: number; refused: { line: number; message: string }[] } | { status: "forbidden" | "error"; message: string };

/**
 * Radar — CSV/JSON import and manual entry. Rows are re-validated here (the browser is not trusted), the caller
 * must be able to edit the project, countries must exist, and every row is stamped MANUAL (entry_mode).
 * Re-importing the same name+country updates the row instead of duplicating it.
 */
export const importRadarOffers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    projectId: z.string().uuid(),
    mode: z.enum(["manual", "importado"]),
    rows: z.array(z.record(z.string(), z.unknown())).min(1).max(MAX_IMPORT_ROWS),
  }).parse(input))
  .handler(async ({ data, context }): Promise<ImportOffersResult> => {
    const sb = context.supabase;
    const { data: canWrite, error: permError } = await sb.rpc("can_write_project", { _project: data.projectId });
    if (permError) return { status: "error", message: "Não foi possível conferir sua permissão agora." };
    if (canWrite !== true) return { status: "forbidden", message: "Seu papel neste projeto só permite ver." };

    const { data: project, error: pErr } = await sb.from("projects").select("organization_id").eq("id", data.projectId).maybeSingle();
    if (pErr || !project) return { status: "error", message: "Projeto não encontrado." };

    const refused: { line: number; message: string }[] = [];
    const valid = data.rows.flatMap((raw, i) => {
      const r = validateOfferRow(raw);
      if (!r.ok) { refused.push({ line: i + 1, message: r.message }); return []; }
      return [{ line: i + 1, row: r.row }];
    });
    if (!valid.length) return { status: "ok", saved: 0, refused };

    const isos = [...new Set(valid.map((v) => v.row.countryCode))];
    const { data: known, error: cErr } = await sb.from("radar_countries").select("iso2").in("iso2", isos);
    if (cErr) return { status: "error", message: "Não foi possível conferir os países agora." };
    const knownSet = new Set((known ?? []).map((k) => String(k.iso2).trim()));

    const now = new Date().toISOString();
    const records = valid.flatMap(({ line, row }) => {
      if (!knownSet.has(row.countryCode)) { refused.push({ line, message: `"${row.name}": país ${row.countryCode} não existe na lista de países.` }); return []; }
      return [{
        project_id: data.projectId, organization_id: project.organization_id, offer_key: offerKey(row), offer_name: row.name,
        offer_type: row.offerType, country_code: row.countryCode, category: row.category, source: data.mode === "manual" ? "cadastro_manual" : "importacao_arquivo",
        source_url: row.sourceUrl, trend: row.trend ? TREND_TO_DB[row.trend] : "ESTÁVEL", trend_basis: row.trend ? "INFORMADO_PELO_USUARIO" : "SEM_BASE_TEMPORAL",
        entry_mode: data.mode, last_seen_at: now, created_by: context.userId,
      }];
    });
    if (!records.length) return { status: "ok", saved: 0, refused };

    const { error } = await sb.from("market_radar_offers").upsert(records, { onConflict: "project_id,offer_key" });
    if (error) {
      console.error("[radar-offers] import failed", error.message);
      return { status: "error", message: "Não foi possível salvar as ofertas agora." };
    }
    return { status: "ok", saved: records.length, refused: refused.sort((a, b) => a.line - b.line) };
  });
