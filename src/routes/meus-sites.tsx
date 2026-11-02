import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, Download, ExternalLink, Plus, RefreshCw, Trash2, XCircle } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { formatDateTimeLocalized } from "@/i18n/runtime";
import { friendlyDbError, useDeleteSite, useGoogleConnected, useSaveSite, useSeoPagesLite, useSites, type SiteRow } from "../lib/sites-campaigns-data";
import { checkSite } from "../lib/sites-campaigns.functions";
import { checklist, normalizeBaseUrl, pagesForSite, type SiteCheck } from "../services/site-health";
import { buildSitemapXml, pageUrl } from "../services/ninja-seo-auto";
import { useQueryClient } from "@tanstack/react-query";

const TITLE = "Meus sites — NINJA PROMAX";
const DESCRIPTION = "Cadastre seus sites, confira se estão no ar, se o robots.txt libera o Google e se o sitemap existe.";

export const Route = createFileRoute("/meus-sites")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SitesPage,
});

const input = "mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-red-400/50";

function SitesPage() {
  const { data: project, isLoading } = useCurrentProject();
  const projectId = project?.projectId;
  const sites = useSites(projectId);
  const pages = useSeoPagesLite(projectId);
  const google = useGoogleConnected(projectId);
  const save = useSaveSite(projectId);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  const add = async () => {
    setError(null);
    const base = normalizeBaseUrl(url);
    if (!name.trim()) return setError("Dê um nome ao site.");
    if (!base) return setError("Use um endereço https público, como https://seusite.com");
    try { await save.mutateAsync({ name: name.trim(), base_url: base }); setName(""); setUrl(""); toast.success("Site cadastrado. Clique em Verificar agora."); }
    catch (e) { setError(friendlyDbError(e)); }
  };

  return (
    <AppShell>
      <main className="mx-auto max-w-[1200px] p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="SITES E SEO // MEUS SITES" title="Meus sites" description="Cadastre os sites onde você publica. A verificação abre o site agora, de verdade, e mostra o que encontrou: se está no ar, se o robots.txt deixa o Google entrar e se existe sitemap. Nada é suposto." />
        {isLoading ? <p className="text-sm text-slate-500">Carregando…</p> : !projectId ? (
          <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Entre na sua conta e selecione um projeto. <Link to="/auth" className="text-red-300 underline">Entrar</Link></p>
        ) : (
          <div className="space-y-5">
            <section className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <h2 className="text-sm font-semibold text-white">Cadastrar site</h2>
              <div className="mt-2 grid gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
                <label className="text-xs text-slate-400">Nome<input className={input} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Minha loja" /></label>
                <label className="text-xs text-slate-400">Endereço<input className={input} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://seusite.com" inputMode="url" /></label>
                <button type="button" onClick={add} disabled={save.isPending} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50"><Plus size={14} />Cadastrar</button>
              </div>
              {error ? <p role="alert" className="mt-2 text-xs text-red-300">{error}</p> : null}
            </section>

            <p className="rounded-lg border border-white/10 bg-black/30 p-3 text-xs text-slate-400">
              Search Console: {google.data ? "conta Google conectada — o envio do sitemap continua sendo feito por você no Search Console." : "não conectado. Sem a conta Google, o app não sabe quantas páginas o Google indexou; isso fica para a etapa de conexões."}
            </p>

            {sites.isError ? <p role="alert" className="rounded-lg border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-200">Não foi possível carregar seus sites.</p> : null}
            {!sites.isLoading && !sites.data?.length && !sites.isError ? <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Nenhum site cadastrado ainda.</p> : null}
            <ul className="space-y-3">
              {(sites.data ?? []).map((s) => <SiteCard key={s.id} site={s} projectId={projectId} pages={pagesForSite(s.base_url, pages.data ?? [])} />)}
            </ul>
          </div>
        )}
      </main>
    </AppShell>
  );
}

function SiteCard({ site, projectId, pages }: { site: SiteRow; projectId: string; pages: { id: string; site_url: string; slug: string; title: string | null }[] }) {
  const qc = useQueryClient();
  const del = useDeleteSite(projectId);
  const [checking, setChecking] = useState(false);
  const check = site.last_check as SiteCheck | null;
  const items = checklist(check);

  const run = async () => {
    setChecking(true);
    try {
      const r = await checkSite({ data: { siteId: site.id } });
      if (r.status !== "ok") toast.error(r.message); else toast.success("Verificação concluída.");
      await qc.invalidateQueries({ queryKey: ["sites", projectId] });
    } catch { toast.error("Não foi possível verificar agora."); }
    finally { setChecking(false); }
  };

  const downloadSitemap = () => {
    const xml = buildSitemapXml(pages.map((p) => pageUrl(site.base_url, p.slug)));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([xml], { type: "application/xml" }));
    a.download = "sitemap.xml";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <li className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-white">{site.name}</h3>
          <a href={site.base_url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white">{site.base_url}<ExternalLink size={11} /></a>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={run} disabled={checking} className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white hover:border-red-400/50 disabled:opacity-50"><RefreshCw size={13} className={checking ? "animate-spin" : ""} />{checking ? "Verificando…" : "Verificar agora"}</button>
          <button type="button" aria-label={`Remover ${site.name}`} onClick={() => { if (confirm("Remover este site da lista? Seus arquivos no site não são tocados.")) del.mutate(site.id, { onError: (e) => toast.error(friendlyDbError(e)) }); }} className="rounded-lg border border-white/10 p-1.5 text-slate-400 hover:text-red-300"><Trash2 size={14} /></button>
        </div>
      </div>

      {check ? (
        <>
          <p className="mt-3 text-[11px] text-slate-500">OBSERVADO na última verificação: {site.last_check_at ? formatDateTimeLocalized(site.last_check_at) : "—"}</p>
          <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {items.map((i) => (
              <li key={i.label} className="flex items-start gap-2 text-sm">
                {i.state === "ok" ? <CheckCircle2 size={15} className="mt-0.5 text-emerald-400" /> : i.state === "falha" ? <XCircle size={15} className="mt-0.5 text-red-400" /> : <AlertTriangle size={15} className="mt-0.5 text-orange-300" />}
                <span><span className="text-slate-200">{i.label}:</span> <span className="text-slate-400">{i.detail}</span></span>
              </li>
            ))}
          </ul>
        </>
      ) : <p className="mt-3 text-xs text-slate-500">Ainda não verificado.</p>}

      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-white/5 pt-3 text-xs text-slate-400">
        <span>{pages.length} página(s) de SEO criadas no app para este site.</span>
        {pages.length ? <button type="button" onClick={downloadSitemap} className="inline-flex items-center gap-1 text-red-300 hover:text-red-200"><Download size={12} />Baixar sitemap dessas páginas</button> : <Link to="/seo-auto" className="text-red-300 hover:text-red-200">Criar páginas de SEO</Link>}
      </div>
    </li>
  );
}
