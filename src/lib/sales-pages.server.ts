import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";
import { applyPageCommand, makeSalesDocument, normalizeCommand, pageIntent, publicationGaps, SalesDocument, type SalesPageDocument } from "@/services/sales-page-agent";
import { runFreeJson } from "./free-ai.server";
import { z } from "zod";

export function publicSalesClient() {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Configuração indisponível.");
  return createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => {
    const h = new Headers(init?.headers); if (h.get("Authorization") === `Bearer ${key}` && key.startsWith("sb_")) h.delete("Authorization"); h.set("apikey", key); return fetch(input, { ...init, headers: h });
  } } });
}
export async function readPublicSalesPage(slug: string) {
  const { data, error } = await publicSalesClient().from("sales_page_publications").select("slug,version,document,verified_at").eq("slug", slug).maybeSingle();
  if (error) throw new Error("Não foi possível carregar a página.");
  if (!data) return null;
  const parsed = SalesDocument.safeParse(data.document);
  return parsed.success ? { slug: data.slug, version: data.version, document: parsed.data } : null;
}
type SB = SupabaseClient<Database>;
export async function executeSalesPage(input: { sb: SB; userId: string; projectId: string; messageId: string; text: string; origin: string; signal?: AbortSignal }): Promise<string | null> {
  const { sb, userId, projectId, text } = input;
  const { data: last } = await sb.from("sales_page_operations").select("page_id").eq("project_id", projectId).eq("user_id", userId).not("page_id", "is", null).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const intent = pageIntent(text, Boolean(last?.page_id));
  if (!intent) return null;
  const { data: write } = await sb.rpc("can_write_project", { _project: projectId });
  if (write !== true) return "Max, seu acesso permite ler, mas não criar ou alterar páginas.";
  const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
  const claimed = await admin.rpc("sales_page_claim", { _project: projectId, _user: userId, _message: input.messageId, _intent: intent });
  if (claimed.error) return "Max, não consegui iniciar esta operação com segurança.";
  const claim = z.object({ id: z.string().optional(), existing: z.boolean().optional(), blocked: z.string().optional(), result: z.unknown().optional() }).parse(claimed.data);
  if (claim.blocked) return claim.blocked === "limit" ? "Max, o limite de segurança é de 20 operações de páginas por projeto por dia UTC. Tente amanhã." : "Max, já há uma página sendo preparada. Espere a operação terminar.";
  if (claim.existing) return z.object({ text: z.string() }).safeParse(claim.result).data?.text ?? "Max, esta solicitação já está em andamento.";
  if (!claim.id) return "Max, não consegui registrar a solicitação.";
  const operation = claim.id;
  let pageId: string | null = null;
  const finish = async (reply: string, failed = false) => {
    const { error } = await admin.from("sales_page_operations").update({ status: failed ? "failed" : "done", page_id: pageId, result: { text: reply } }).eq("id", operation);
    return error ? "Max, a operação terminou, mas não consegui registrar o resultado. Confira sua página antes de repetir." : reply;
  };
  try {
    const { data: project } = await sb.from("projects").select("organization_id").eq("id", projectId).single();
    if (!project) return finish("Max, projeto não encontrado.", true);
    const { data: owner } = await sb.rpc("has_org_role", { _org: project.organization_id, _roles: ["Owner"] });
    if (intent === "auto_on" || intent === "auto_off") {
      if (owner !== true) return finish("Só o dono pode autorizar a publicação automática.", true);
      const { error } = await sb.from("ninja_ai_governance").upsert({ project_id: projectId, sales_auto_publish: intent === "auto_on" }, { onConflict: "project_id" });
      return finish(error ? "Max, não consegui salvar sua autorização." : intent === "auto_on" ? "Max, publicação automática autorizada para páginas com dados comerciais e direitos completos. Você pode dizer ‘revogar publicação automática’ a qualquer momento." : "Max, autorização automática revogada. Novas publicações exigem seu comando.", Boolean(error));
    }
    const explicitId = text.match(/(?:página|pagina)\s+([0-9a-f]{8}-[0-9a-f-]{27})/i)?.[1];
    const targetId = explicitId ?? last?.page_id;
    const { data: target } = targetId ? await sb.from("seo_pages").select("id,product_id,public_slug,sales_document,sales_version").eq("id", targetId).eq("project_id", projectId).maybeSingle() : { data: null };
    if (intent !== "create" && !target) return finish("Max, indique qual página quer alterar ou crie a primeira página.", true);
    pageId = target?.id ?? null;
    let document: SalesPageDocument;
    let productId: string | null = target?.product_id ?? null;
    let provider = "template";
    if (intent === "create") {
      const { data: products, error } = await sb.from("products").select("id,name,description,price_cents,currency").eq("project_id", projectId).limit(200);
      if (error) return finish("Max, não consegui ler seus produtos.", true);
      const matches = (products ?? []).filter(p => normalizeCommand(text).includes(normalizeCommand(p.name)));
      const name = text.match(/(?:^|\n|;)\s*produto\s*:\s*([^\n;]+)/i)?.[1]?.trim();
      const description = text.match(/(?:^|\n|;)\s*descri(?:ção|cao)\s*:\s*([^\n;]+)/i)?.[1]?.trim();
      const selected = name && description ? null : matches.length === 1 ? matches[0] : matches.length === 0 && products?.length === 1 ? products[0] : null;
      if (!selected && (!name || !description)) return finish(`Max, ${products?.length ? "qual produto devo usar? " + products.map(p => p.name).join(", ") : "envie o nome e a descrição real do produto"}. Você também pode informar ‘produto: …; descrição: …’.`);
      productId = selected?.id ?? null;
      document = makeSalesDocument({ name: selected?.name ?? name ?? "", description: selected?.description || description || "", priceCents: selected?.price_cents ?? null, currency: selected?.currency ?? null, source: selected ? "PRODUCT" : "MANUAL" });
      document = applyPageCommand(document, text);
    } else {
      document = SalesDocument.parse(target?.sales_document);
      if (intent === "edit") document = applyPageCommand(document, text);
    }
    if (["create", "edit", "duplicate"].includes(intent)) {
      // AI may choose presentation only; commercial facts and copy remain supplied facts.
      if (intent !== "duplicate") {
        const selection = await runFreeJson(z.object({ appearance: z.enum(["original", "premium", "impacto"]) }), { task: "conteudo", privacy: "privado", system: "Escolha só a composição visual adequada. Não gere fatos, preços, promessas ou código. Responda appearance: original, premium ou impacto.", prompt: `${text}\nProduto: ${document.name}\nDescrição: ${document.description}` });
        if (selection.ok) { document.appearance = selection.value.appearance; provider = selection.provider; }
      }
      const fallbackOrigin = process.env["PUBLIC_SITE_URL"]?.trim()?.startsWith("https://")
        ? process.env["PUBLIC_SITE_URL"].trim().replace(/\/$/, "")
        : "https://happy-little-helper-014.lovable.app";
      const hostingOrigin = input.origin.startsWith("https://") ? input.origin : fallbackOrigin;
      const { data: savedId, error } = await admin.rpc("sales_page_save", { _operation: operation, _page: intent === "edit" && target ? target.id : null as unknown as string, _expected: target?.sales_version ?? 0, _product: productId as unknown as string, _origin: hostingOrigin, _document: document as unknown as Json, _provider: provider });
      if (error || !savedId) return finish("Max, não consegui salvar. Se a página mudou durante o pedido, atualize e tente novamente.", true);
      pageId = savedId;
      const { data: saved } = await sb.from("seo_pages").select("sales_document,sales_version").eq("id", savedId).single();
      if (!saved || !SalesDocument.safeParse(saved.sales_document).success) return finish("Max, a gravação não pôde ser confirmada.", true);
      const { data: consent } = await sb.from("ninja_ai_governance").select("sales_auto_publish").eq("project_id", projectId).maybeSingle();
      if (!consent?.sales_auto_publish) return finish(`Max, ${intent === "edit" ? "alterei" : "criei"} **${document.name}** e confirmei a versão ${saved.sales_version} salva. [Abrir prévia](/previa-pagina/${savedId}).\n\n${provider === "template" ? "Usei a estrutura determinística; nenhuma IA respondeu. " : `Composição escolhida por ${provider}; conteúdo fornecido preservado. `}A página não foi publicada. Para publicar, diga ‘publique a página’.${publicationGaps(document).length ? " Faltam: " + publicationGaps(document).join(", ") + "." : ""}`);
    }
    if (intent === "preview") return finish(`Max, **${document.name}**: [Abrir prévia](/previa-pagina/${pageId}).${target?.public_slug ? ` [Consultar endereço público](${input.origin}/p/${target.public_slug}) — só abre se houver uma versão publicada.` : ""}`);
    if (intent === "unpublish") {
      const { data: page } = await sb.from("seo_pages").select("public_slug").eq("id", pageId ?? "").single();
      if (page?.public_slug) { const { error } = await admin.from("sales_page_publications").delete().eq("slug", page.public_slug); if (error) return finish("Max, não consegui retirar a página.", true); }
      await admin.from("seo_pages").update({ publication_status: "draft" }).eq("id", pageId ?? "");
      return finish("Max, a versão pública foi retirada; rascunho e versões foram preservados.");
    }
    const { gatekeeper } = await import("@/services/offer-to-page");
    const gate = gatekeeper(document).block;
    if (gate.length) return finish("Max, o porteiro bloqueou a publicação: " + gate.join(" ") + " Corrija e peça de novo.");
    const gaps = publicationGaps(document);
    if (gaps.length) return finish("Max, publicação bloqueada. Faltam: " + gaps.join(", ") + ". Envie os dados reais em uma alteração da página.");
    // Reload permissions and permanent consent before touching the public projection.
    const { data: stillWrite } = await sb.rpc("can_write_project", { _project: projectId });
    const { data: consent } = await sb.from("ninja_ai_governance").select("sales_auto_publish").eq("project_id", projectId).maybeSingle();
    if (!stillWrite || (intent !== "publish" && !consent?.sales_auto_publish)) return finish("Max, publicação não autorizada.", true);
    const { data: page } = await sb.from("seo_pages").select("public_slug,sales_version,sales_document").eq("id", pageId ?? "").eq("project_id", projectId).single();
    if (!page?.public_slug || JSON.stringify(SalesDocument.parse(page.sales_document)) !== JSON.stringify(document)) return finish("Max, a página mudou; revise antes de publicar.", true);
    // Do not expose content before its deployed route exists. No cookies/bearer are sent.
    const probe = await fetch(`${input.origin}/api/public/paginas/_disponibilidade`, { signal: AbortSignal.timeout(10000), redirect: "error", headers: { "Cache-Control": "no-cache" } });
    const readiness = await probe.json().catch(() => null) as { salesPages?: number } | null;
    if (!probe.ok || readiness?.salesPages !== 1) return finish("Max, a prévia está salva, mas a hospedagem ainda não tem a nova habilidade. Publique a atualização do aplicativo antes de publicar páginas.");
    const { error: publicError } = await admin.rpc("sales_page_release", { _operation: operation, _page: pageId ?? "", _version: page.sales_version, _explicit: intent === "publish" });
    if (publicError) return finish("Max, não consegui disponibilizar a versão pública.", true);
    await admin.from("seo_pages").update({ publication_status: "verifying" }).eq("id", pageId ?? "");
    const check = await fetch(`${input.origin}/api/public/paginas/${page.public_slug}`, { signal: AbortSignal.timeout(10000), redirect: "error", headers: { "Cache-Control": "no-cache" } });
    const payload = await check.json().catch(() => null) as { version?: number } | null;
    const html = await fetch(`${input.origin}/p/${page.public_slug}`, { signal: AbortSignal.timeout(10000), redirect: "error", headers: { "Cache-Control": "no-cache" } });
    const rendered = await html.text();
    if (!check.ok || payload?.version !== page.sales_version || !html.ok || !rendered.includes(`data-sales-version="${page.sales_version}"`)) return finish("Max, a versão foi disponibilizada, mas o endereço público não pôde ser confirmado. Estado: publicação não verificada; não considere concluída.");
    const verifiedAt = new Date().toISOString();
    const updates = await Promise.all([admin.from("sales_page_publications").update({ verified_at: verifiedAt }).eq("slug", page.public_slug).eq("version", page.sales_version), admin.from("seo_pages").update({ publication_status: "published" }).eq("id", pageId ?? "").eq("sales_version", page.sales_version)]);
    if (updates.some(x => x.error)) return finish("Max, o endereço abriu, mas o registro de confirmação falhou. Publicação não verificada.");
    return finish(`Max, **${document.name}** publicada: versão ${page.sales_version}, endereço conferido sem login. [Abrir página](${input.origin}/p/${page.public_slug}).`);
  } catch { return finish("Max, não consegui concluir a operação com segurança. Seu rascunho permanece salvo quando a gravação já foi confirmada; publicação não verificada.", true); }
}