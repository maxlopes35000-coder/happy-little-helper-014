import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { SalesDocument } from "@/services/sales-page-agent";
export const loadSalesPreview = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((v: unknown) => z.object({ id: z.string().uuid() }).parse(v)).handler(async ({ data, context }) => {
  const { data: page, error } = await context.supabase.from("seo_pages").select("sales_document,sales_version,publication_status").eq("id", data.id).maybeSingle();
  if (error || !page) throw new Error("Página não encontrada ou acesso não permitido.");
  const since = new Date(Date.now() - 30 * 86400000).toISOString();
  const ev = await context.supabase.from("sales_page_events").select("kind").eq("page_id", data.id).gte("created_at", since).limit(20000);
  const { summarizeSalesEvents } = await import("@/services/sales-page-tracking");
  return { document: SalesDocument.parse(page.sales_document), version: page.sales_version, status: page.publication_status, stats: ev.error ? null : summarizeSalesEvents(ev.data ?? []) };
});
export const loadPublicSalesPage = createServerFn({ method: "GET" }).inputValidator((v: unknown) => z.object({ slug: z.string().regex(/^[a-z0-9-]{1,120}$/) }).parse(v)).handler(async ({ data }) => {
  const { readPublicSalesPage } = await import("./sales-pages.server");
  return readPublicSalesPage(data.slug);
});