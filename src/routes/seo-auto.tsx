import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Circle, Copy, Download, FileCode2, Globe, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentProject } from "../lib/ninja-data";
import { useProducts } from "../lib/ninja-crud";
import { buildPageFile, buildSeoPage, normalizeSiteUrl, pageUrl, seoChecklist, sitemapsBySite, slugify, SLUG_PATTERN } from "../services/ninja-seo-auto";
import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/seo-auto")({
  head: () => ({
    meta: [
      { title: "Sites e SEO — páginas para o Google | NINJA PROMAX" },
      { name: "description", content: "Monte páginas de produto para o seu próprio site com título, descrição, dados estruturados e mapa do site prontos para o Google." },
      { property: "og:title", content: "Sites e SEO — NINJA PROMAX" },
      { property: "og:description", content: "Páginas de produto com checagem de SEO, dados estruturados e mapa do site para enviar ao Google." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SeoAutoPage,
});

type SeoPageRow = { id: string; site_url: string; slug: string; product_id: string | null; product_name: string; description: string; title: string | null; meta_description: string | null; locale: string; image_url: string | null; price_cents: number | null; currency: string | null; updated_at: string; sales_version: number };

const FILLED_BY_DATABASE = "00000000-0000-0000-0000-000000000000";
const inputCls = "w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:border-red-400/40 focus:outline-none";
const LOCALES = ["pt-BR", "pt-PT", "es-ES", "es-MX", "en-US", "en-GB", "fr-FR", "de-DE", "it-IT"];
const EMPTY = { site: "", slug: "", productId: "", productName: "", description: "", title: "", meta: "", locale: "pt-BR", image: "", price: "", currency: "" };

function usePages(projectId?: string) {
  return useQuery({
    queryKey: ["seo-pages", projectId], enabled: Boolean(projectId),
    queryFn: async (): Promise<SeoPageRow[]> => {
      const { data, error } = await supabase.from("seo_pages").select("id,site_url,slug,product_id,product_name,description,title,meta_description,locale,image_url,price_cents,currency,updated_at,sales_version").eq("project_id", projectId!).order("updated_at", { ascending: false }).limit(500);
      if (error) throw error;
      return data ?? [];
    },
  });
}

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}

function SeoAutoPage() {
  const qc = useQueryClient();
  const { data: project } = useCurrentProject();
  const projectId = project?.projectId;
  const pages = usePages(projectId);
  const products = useProducts(projectId);
  const [f, setF] = useState(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof EMPTY, v: string) => setF((s) => ({ ...s, [k]: v }));

  const siteUrl = normalizeSiteUrl(f.site);
  const priceCents = f.price.trim() ? Math.round(Number(f.price.replace(/\./g, "").replace(",", ".")) * 100) : null;
  const validPrice = priceCents != null && Number.isFinite(priceCents) && priceCents > 0 ? priceCents : null;
  const currency = validPrice != null && /^[A-Z]{3}$/.test(f.currency) ? f.currency : null;
  const checks = seoChecklist({ siteUrl, slug: f.slug, title: f.title || f.productName, metaDescription: f.meta || f.description.slice(0, 160), description: f.description, imageUrl: f.image, priceCents: validPrice, currency });
  const canBuild = Boolean(siteUrl && SLUG_PATTERN.test(f.slug) && f.productName.trim().length >= 2 && f.description.trim().length >= 20);

  const preview = useMemo(() => {
    if (!canBuild || !siteUrl) return null;
    try {
      const build = buildSeoPage({
        slug: f.slug, productName: f.productName, description: f.description, canonicalUrl: pageUrl(siteUrl, f.slug), locale: f.locale, evidence: "OBSERVED",
        ...(f.title.trim() ? { title: f.title } : {}), ...(f.meta.trim() ? { metaDescription: f.meta } : {}),
        ...(/^https:\/\//i.test(f.image.trim()) ? { imageUrl: f.image.trim() } : {}),
        ...(validPrice != null && currency ? { priceCents: validPrice, currency } : {}),
      });
      return { build, file: buildPageFile(build) };
    } catch { return null; }
  }, [canBuild, siteUrl, f, validPrice, currency]);

  const sitemaps = useMemo(() => sitemapsBySite(pages.data ?? []), [pages.data]);

  const pickProduct = (id: string) => {
    const p = (products.data ?? []).find((x) => x.id === id);
    if (!p) { set("productId", ""); return; }
    setF((s) => ({ ...s, productId: p.id, productName: p.name, slug: s.slug || slugify(p.name), description: s.description || p.description || "", price: p.price_cents > 0 ? (p.price_cents / 100).toFixed(2).replace(".", ",") : s.price, currency: p.price_cents > 0 ? p.currency : s.currency }));
  };

  const save = async () => {
    if (!projectId || !siteUrl || !canBuild) { toast.error("Preencha o site, o endereço, o nome e o texto da página."); return; }
    setBusy(true);
    const row = {
      project_id: projectId, workspace_id: FILLED_BY_DATABASE, site_url: siteUrl, slug: f.slug, product_id: f.productId || null, product_name: f.productName.trim(),
      description: f.description.trim(), title: f.title.trim() || null, meta_description: f.meta.trim() || null, locale: f.locale,
      image_url: /^https:\/\//i.test(f.image.trim()) ? f.image.trim() : null, price_cents: currency ? validPrice : null, currency,
    };
    const { error } = editingId ? await supabase.from("seo_pages").update(row).eq("id", editingId) : await supabase.from("seo_pages").insert(row);
    setBusy(false);
    if (error) {
      toast.error(error.code === "23505" ? "Já existe uma página com esse endereço neste site." : error.message.includes("row-level security") ? "Seu papel neste projeto só permite ver." : "Não foi possível salvar a página.");
      return;
    }
    toast.success(editingId ? "Página atualizada." : "Página salva. Ela já entra no mapa do site.");
    setEditingId(null);
    setF((s) => ({ ...EMPTY, site: s.site, locale: s.locale }));
    void qc.invalidateQueries({ queryKey: ["seo-pages", projectId] });
  };

  const edit = (p: SeoPageRow) => {
    setEditingId(p.id);
    setF({ site: p.site_url, slug: p.slug, productId: p.product_id ?? "", productName: p.product_name, description: p.description, title: p.title ?? "", meta: p.meta_description ?? "", locale: p.locale, image: p.image_url ?? "", price: p.price_cents ? (p.price_cents / 100).toFixed(2).replace(".", ",") : "", currency: p.currency ?? "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("seo_pages").delete().eq("id", id);
    if (error) { toast.error("Não foi possível apagar."); return; }
    void qc.invalidateQueries({ queryKey: ["seo-pages", projectId] });
  };

  const copy = async (text: string) => { await navigator.clipboard.writeText(text); toast.success("Copiado."); };
  const shownTitle = (f.title.trim() || f.productName.trim()).slice(0, 60);
  const shownMeta = (f.meta.trim() || f.description.trim()).slice(0, 160);

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 p-6 sm:p-8">
        <PageHeader eyebrow="SITES E SEO" title="Páginas para o Google" description="Monte a página de um produto para o seu próprio site: título, descrição de busca, dados estruturados e mapa do site. Você baixa o arquivo e coloca na sua hospedagem — publicar é grátis, mas o Google decide quando e onde mostrar." />

        {!projectId ? <p className="text-sm text-slate-400">Entre na sua conta e escolha um projeto.</p> : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
            <section className="space-y-4 rounded-2xl border border-white/10 bg-black/25 p-5" aria-label="Montar página">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-white">{editingId ? "Editando página" : "Nova página"}</h2>
                {editingId ? <button type="button" className="inline-flex min-h-9 items-center gap-1 rounded-md border border-slate-500/70 px-2.5 text-xs text-slate-100 transition hover:border-[var(--acc)] hover:bg-[var(--acc-suave)]" onClick={() => { setEditingId(null); setF((s) => ({ ...EMPTY, site: s.site })); }}>Cancelar edição</button> : null}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Seu site (domínio com https)"><input value={f.site} onChange={(e) => set("site", e.target.value)} placeholder="meusite.com.br" className={inputCls} /></Field>
                <Field label="Produto do catálogo (opcional)">
                  <select value={f.productId} onChange={(e) => pickProduct(e.target.value)} className={inputCls}>
                    <option value="">{products.data?.length ? "Escolher produto…" : "Nenhum produto no catálogo"}</option>
                    {(products.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </Field>
                <Field label="Nome do produto"><input value={f.productName} onChange={(e) => set("productName", e.target.value)} maxLength={120} className={inputCls} /></Field>
                <Field label="Endereço da página" hint={siteUrl && f.slug ? pageUrl(siteUrl, f.slug) : undefined}>
                  <div className="flex gap-2"><input value={f.slug} onChange={(e) => set("slug", e.target.value.toLowerCase())} placeholder="curso-de-confeitaria" className={inputCls} /><button type="button" onClick={() => set("slug", slugify(f.productName))} className="shrink-0 rounded-lg border border-white/10 px-2 text-[11px] text-slate-300">Gerar</button></div>
                </Field>
                <Field label="Título no Google (opcional)"><input value={f.title} onChange={(e) => set("title", e.target.value)} maxLength={70} placeholder="Usa o nome do produto se vazio" className={inputCls} /></Field>
                <Field label="Idioma e país"><select value={f.locale} onChange={(e) => set("locale", e.target.value)} className={inputCls}>{LOCALES.map((l) => <option key={l}>{l}</option>)}</select></Field>
              </div>
              <Field label="Descrição de busca (opcional)"><input value={f.meta} onChange={(e) => set("meta", e.target.value)} maxLength={170} placeholder="Usa o começo do texto da página se vazio" className={inputCls} /></Field>
              <Field label="Texto da página"><textarea value={f.description} onChange={(e) => set("description", e.target.value)} rows={6} maxLength={2000} placeholder="Explique o produto com suas palavras: para quem é, o que resolve, o que vem junto." className={inputCls} /></Field>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Imagem (link https, opcional)"><input value={f.image} onChange={(e) => set("image", e.target.value)} placeholder="https://" className={inputCls} /></Field>
                <Field label="Preço (opcional)"><input value={f.price} onChange={(e) => set("price", e.target.value)} inputMode="decimal" placeholder="47,00" className={inputCls} /></Field>
                <Field label="Moeda"><select value={f.currency} onChange={(e) => set("currency", e.target.value)} className={inputCls}><option value="">—</option>{["BRL", "USD", "EUR", "GBP", "CAD", "MXN"].map((c) => <option key={c}>{c}</option>)}</select></Field>
              </div>
              <p className="text-[11px] text-slate-500">Avaliações e estrelas não entram na página: só aparecem quando houver avaliações reais de clientes.</p>
              <button type="button" onClick={save} disabled={busy || !canBuild} className="rounded-lg bg-red-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-40">{busy ? "Salvando…" : editingId ? "Salvar alterações" : "Salvar página"}</button>
            </section>

            <aside className="space-y-4">
              <section className="rounded-2xl border border-white/10 bg-black/25 p-4" aria-label="Como aparece no Google">
                <p className="font-mono text-[10px] tracking-[.18em] text-slate-500">PRÉVIA NO GOOGLE (APROXIMADA)</p>
                <div className="mt-3 rounded-xl bg-white/[.03] p-3">
                  <p className="truncate text-[11px] text-slate-400">{siteUrl && f.slug ? pageUrl(siteUrl, f.slug) : "seu-site.com › pagina"}</p>
                  <p className="mt-1 truncate text-base text-sky-300">{shownTitle || "Título da página"}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-400">{shownMeta || "A descrição de busca aparece aqui."}</p>
                </div>
              </section>
              <section className="rounded-2xl border border-white/10 bg-black/25 p-4" aria-label="Checagem">
                <p className="font-mono text-[10px] tracking-[.18em] text-slate-500">CHECAGEM</p>
                <ul className="mt-2 space-y-1.5">
                  {checks.map((c) => <li key={c.id} className="flex gap-2 text-xs">{c.ok ? <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-300" /> : <Circle size={14} className="mt-0.5 shrink-0 text-amber-300" />}<span><span className="text-slate-200">{c.label}</span><span className="block text-[11px] text-slate-500">{c.detail}</span></span></li>)}
                </ul>
              </section>
              <section className="rounded-2xl border border-white/10 bg-black/25 p-4" aria-label="Arquivo da página">
                <p className="font-mono text-[10px] tracking-[.18em] text-slate-500">ARQUIVO DA PÁGINA</p>
                {preview ? (
                  <>
                    <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-black/40 p-2 text-[10px] text-slate-400">{preview.file}</pre>
                    <div className="mt-2 flex gap-2">
                      <button type="button" onClick={() => void copy(preview.file)} className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-200"><Copy size={12} />Copiar</button>
                      <button type="button" onClick={() => download(`${f.slug.replace(/\//g, "-")}.html`, preview.file, "text/html")} className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-200"><Download size={12} />Baixar .html</button>
                    </div>
                    {preview.build.warnings.filter((w) => !w.startsWith("Publicação operacional")).map((w) => <p key={w} className="mt-2 text-[10px] text-slate-500">{w.replace("AggregateRating bloqueado até existir review real e observado.", "Estrelas de avaliação ficam fora até existirem avaliações reais.")}</p>)}
                  </>
                ) : <p className="mt-2 text-xs text-slate-500">Preencha site, endereço, nome e texto para gerar o arquivo.</p>}
              </section>
            </aside>
          </div>
        )}

        {projectId ? (
          <section className="rounded-2xl border border-white/10 bg-black/25 p-5" aria-label="Minhas páginas">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-white">Minhas páginas e mapa do site</h2>
              <a href="/campaigns?aba=publicacao-gratuita" className="inline-flex min-h-9 items-center gap-1 rounded-md border border-slate-500/70 px-2.5 text-xs text-slate-100 transition hover:border-[var(--acc)] hover:bg-[var(--acc-suave)]"><Send size={12} />Enviar o mapa do site ao Google (Publicação gratuita)</a>
            </div>
            {pages.isLoading ? <p className="mt-3 text-xs text-slate-500">Carregando…</p> : pages.error ? <p role="alert" className="mt-3 text-xs text-red-300">Não foi possível ler as páginas agora.</p> : !pages.data?.length ? (
              <p className="mt-3 text-xs text-slate-500">Nenhuma página salva ainda.</p>
            ) : (
              <div className="mt-4 space-y-5">
                {sitemaps.map((sm) => (
                  <div key={sm.siteUrl}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="inline-flex items-center gap-1.5 text-xs text-slate-200"><Globe size={13} />{sm.siteUrl} · {sm.urls.length} página(s)</p>
                      <button type="button" onClick={() => download("sitemap.xml", sm.xml, "application/xml")} className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-200"><FileCode2 size={12} />Baixar sitemap.xml</button>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">Coloque o arquivo em {sm.siteUrl}/sitemap.xml. Depois, na Publicação gratuita, envie esse endereço ao Search Console.</p>
                    <ul className="mt-2 divide-y divide-white/5 rounded-xl border border-white/5">
                      {(pages.data ?? []).filter((p) => p.site_url === sm.siteUrl).map((p) => (
                        <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
                          <span className="min-w-0"><span className="text-slate-200">{p.product_name}</span><span className="block truncate text-[11px] text-slate-500">/{p.slug} · {p.locale} · atualizada {new Date(p.updated_at).toLocaleDateString("pt-BR")}</span></span>
                          <span className="flex gap-2">
                            {p.sales_version > 0 ? <Button asChild variant="outline" size="sm"><Link to="/previa-pagina/$id" params={{ id: p.id }}>Prévia</Link></Button> : <button type="button" onClick={() => edit(p)} className="inline-flex min-h-9 items-center gap-1 rounded-md border border-slate-500/70 px-2.5 text-xs text-slate-100 transition hover:border-[var(--acc)] hover:bg-[var(--acc-suave)]">Editar</button>}
                            <button type="button" aria-label={`Apagar ${p.product_name}`} onClick={() => void remove(p.id)} className="inline-grid size-9 place-items-center rounded-md border border-[#FF4D4D]/60 text-[#FF8080] hover:bg-[#FF4D4D]/10"><Trash2 size={13} /></button>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : null}
      </div>
    </AppShell>
  );
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string | undefined }) {
  return <label className="block text-xs"><span className="mb-1 block text-slate-400">{label}</span>{children}{hint ? <span className="mt-1 block truncate text-[10px] text-slate-500">{hint}</span> : null}</label>;
}
