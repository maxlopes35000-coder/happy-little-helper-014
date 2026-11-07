import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { productKey, textHash, validateProductRow, type RadarProduct } from "@/services/radar/product-heat";

export const listRadarProducts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ projectId: z.string().uuid(), iso2: z.string().length(2) }).parse(i))
  .handler(async ({ data, context }): Promise<{ products: RadarProduct[]; error?: string }> => {
    const { data: rows, error } = await context.supabase.from("radar_products")
      .select("id, platform, product_kind, country_code, title, price, currency, commission_pct, affiliate_url, sales_signal, origin")
      .eq("project_id", data.projectId).eq("country_code", data.iso2.toUpperCase()).limit(200);
    if (error) return { products: [], error: "Não foi possível ler os produtos agora." };
    return { products: (rows ?? []) as RadarProduct[] };
  });

export const saveRadarProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({
    projectId: z.string().uuid(),
    row: z.object({ platform: z.string(), product_kind: z.string(), country_code: z.string(), title: z.string(), price: z.number().nullable().optional(), currency: z.string().nullable().optional(), commission_pct: z.number().nullable().optional(), affiliate_url: z.string().nullable().optional() }),
  }).parse(i))
  .handler(async ({ data, context }): Promise<{ ok: boolean; message: string }> => {
    const v = validateProductRow(data.row);
    if (!v.ok) return { ok: false, message: v.message };
    const { data: canWrite } = await context.supabase.rpc("can_write_project", { _project: data.projectId });
    if (canWrite !== true) return { ok: false, message: "Seu papel neste projeto só permite ver." };
    const { error } = await context.supabase.from("radar_products").upsert({
      ...v.row, project_id: data.projectId, origin: "MANUAL", natural_key: productKey(v.row), created_by: context.userId, updated_at: new Date().toISOString(),
    }, { onConflict: "project_id,natural_key" });
    return error ? { ok: false, message: "Não foi possível salvar agora." } : { ok: true, message: "Produto salvo (MANUAL)." };
  });

/** Translation runs only when the person presses "Traduzir"; results are cached to avoid paying twice. */
export const translateText = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ text: z.string().min(1).max(2000) }).parse(i))
  .handler(async ({ data, context }): Promise<{ ok: boolean; text: string }> => {
    const key = textHash(data.text);
    const { data: cached } = await context.supabase.from("radar_translations").select("translated").eq("text_hash", key).maybeSingle();
    if (cached?.translated) return { ok: true, text: cached.translated };
    const { createGatewayProvider, gatewayErrorMessage, DEFAULT_AI_MODEL } = await import("@/lib/ai-gateway.server");
    try {
      const { generateText } = await import("ai");
      const { provider } = createGatewayProvider();
      const out = await generateText({ model: provider.responses(DEFAULT_AI_MODEL), system: "Traduza para português do Brasil. Responda só com a tradução, sem comentários.", prompt: data.text });
      const text = out.text.trim();
      if (text) await context.supabase.from("radar_translations").insert({ text_hash: key, translated: text });
      return { ok: true, text };
    } catch (e) {
      return { ok: false, text: gatewayErrorMessage(e).replace("gerar novos diagnósticos", "traduzir") };
    }
  });

export const listTrendingProducts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ projectId: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase.from("radar_products")
      .select("id, title, product_kind, country_code, price, currency, sales_signal, origin, created_at, updated_at")
      .eq("project_id", data.projectId).order("updated_at", { ascending: false }).limit(300);
    if (error) return { rows: [], error: "Não foi possível ler os produtos agora." };
    return { rows: (rows ?? []) as import("@/services/radar/evidence-light").TrendingRow[], error: null as string | null };
  });
