import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, Download, ExternalLink, Plus, RefreshCw, Trash2, XCircle } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { formatDateTimeLocalized } from "@/i18n/runtime";
import { friendlyDbError, useDeleteSite, useSaveSite, useSeoPagesLite, useSiteSearchSnapshots, useSites, type SearchSnapshotRow, type SiteRow } from "../lib/sites-campaigns-data";
import { refreshSiteSearchData, searchConsoleVerificationTag, searchConsoleVerifySite } from "../lib/search-console.functions";
import type { SearchSnapshot } from "../services/search-console";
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
  const snapshots = useSiteSearchSnapshots(projectId);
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
              Search Console conectado: cada site verificado mostra o que as pessoas buscaram no Google antes de chegar nele (últimos 28 dias, atualizado todo dia). Sites ainda não verificados ganham um passo a passo para provar que são seus.
            </p>

            {sites.isError ? <p role="alert" className="rounded-lg border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-200">Não foi possível carregar seus sites.</p> : null}
            {!sites.isLoading && !sites.data?.length && !sites.isError ? <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Nenhum site cadastrado ainda.</p> : null}
            <ul className="space-y-3">
              {(sites.data ?? []).map((s) => <SiteCard key={s.id} site={s} projectId={projectId} pages={pagesForSite(s.base_url, pages.data ?? [])} snapshot={(snapshots.data ?? []).find((x) => x.site_id === s.id) ?? null} />)}
            </ul>
          </div>
        )}
      </main>
    </AppShell>
  );
}

function SiteCard({ site, projectId, pages, snapshot }: { site: SiteRow; projectId: string; pages: { id: string; site_url: string; slug: string; title: string | null }[]; snapshot: SearchSnapshotRow | null }) {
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

      <SearchPanel site={site} projectId={projectId} snapshot={snapshot} />

      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-white/5 pt-3 text-xs text-slate-400">
        <span>{pages.length} página(s) de SEO criadas no app para este site.</span>
        {pages.length ? <button type="button" onClick={downloadSitemap} className="inline-flex min-h-9 items-center gap-1 rounded-md border border-slate-500/70 px-2.5 text-xs text-slate-100 transition hover:border-[var(--acc)] hover:bg-[var(--acc-suave)]"><Download size={12} />Baixar sitemap dessas páginas</button> : <Link to="/seo-auto" className="inline-flex min-h-9 items-center gap-1 rounded-md border border-slate-500/70 px-2.5 text-xs text-slate-100 transition hover:border-[var(--acc)] hover:bg-[var(--acc-suave)]">Criar páginas de SEO</Link>}
      </div>
    </li>
  );
}

const fmtN = (n: number) => Math.round(n).toLocaleString("pt-BR");
const fmtPct = (n: number) => `${(n * 100).toFixed(1).replace(".", ",")}%`;
const fmtPos = (n: number) => n.toFixed(1).replace(".", ",");

function SearchPanel({ site, projectId, snapshot }: { site: SiteRow; projectId: string; snapshot: SearchSnapshotRow | null }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const reload = () => qc.invalidateQueries({ queryKey: ["site-search-snapshots", projectId] });

  const refresh = async (property?: string) => {
    setBusy("refresh");
    try {
      const r = await refreshSiteSearchData({ data: { siteId: site.id, property } });
      if (r.status !== "ok") toast.error(r.message);
      else if (r.result.status === "ok") toast.success("Dados do Google atualizados.");
      else if (r.result.message) toast.message(r.result.message);
      await reload();
    } catch { toast.error("Não foi possível falar com o Google agora."); }
    finally { setBusy(null); }
  };
  const getTag = async () => {
    setBusy("tag");
    try { const r = await searchConsoleVerificationTag({ data: { siteId: site.id } }); if (r.status === "ok") setTag(r.tag); else toast.error(r.message); }
    catch { toast.error("Não foi possível falar com o Google agora."); }
    finally { setBusy(null); }
  };
  const verify = async () => {
    setBusy("verify");
    try {
      const r = await searchConsoleVerifySite({ data: { siteId: site.id } });
      if (r.status === "ok") { toast.success("Site verificado e adicionado ao Search Console."); setTag(null); }
      else toast.error(r.message);
      await reload();
    } catch { toast.error("Não foi possível falar com o Google agora."); }
    finally { setBusy(null); }
  };

  const data = snapshot?.status === "ok" ? (snapshot.data as SearchSnapshot | null) : null;
  return (
    <section className="mt-3 rounded-lg border border-white/10 bg-black/30 p-3" aria-label="Buscas no Google">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-white">Buscas no Google (Search Console)</h4>
        <button type="button" onClick={() => void refresh()} disabled={!!busy} className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-1 text-xs text-white hover:border-red-400/50 disabled:opacity-50"><RefreshCw size={12} className={busy === "refresh" ? "animate-spin" : ""} />{snapshot ? "Atualizar" : "Ler dados do Google"}</button>
      </div>

      {!snapshot ? <p className="mt-2 text-xs text-slate-500">Ainda não consultado.</p> : null}

      {snapshot?.status === "escolher_propriedade" ? (
        <div className="mt-2 text-xs text-slate-300">
          <p>{snapshot.message}</p>
          <div className="mt-2 flex flex-wrap gap-2">{snapshot.candidates.map((c) => <button key={c} type="button" disabled={!!busy} onClick={() => void refresh(c)} className="rounded border border-white/15 px-2 py-1 text-white hover:border-red-400/50">{c}</button>)}</div>
        </div>
      ) : null}

      {snapshot?.status === "sem_propriedade" ? (
        <div className="mt-2 space-y-2 text-xs text-slate-300">
          <p>{snapshot.message} Para ver as buscas, prove ao Google que o site é seu:</p>
          {!tag ? <button type="button" onClick={getTag} disabled={!!busy} className="rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-500 disabled:opacity-50">{busy === "tag" ? "Pedindo código…" : "1. Pegar código do Google"}</button> : (
            <>
              <p>Copie esta linha e cole dentro do <code>&lt;head&gt;</code> da página inicial do site. Depois publique o site:</p>
              <pre className="overflow-x-auto rounded border border-white/10 bg-black/50 p-2 text-[11px] text-slate-200">{tag}</pre>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => { void navigator.clipboard?.writeText(tag); toast.success("Código copiado."); }} className="rounded border border-white/15 px-2 py-1 text-white">Copiar</button>
                <button type="button" onClick={verify} disabled={!!busy} className="rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-500 disabled:opacity-50">{busy === "verify" ? "Verificando no Google…" : "2. Já colei, verificar"}</button>
              </div>
            </>
          )}
        </div>
      ) : null}

      {snapshot && ["sem_acesso", "nao_conectado", "erro"].includes(snapshot.status) ? <p role="alert" className="mt-2 text-xs text-orange-300">{snapshot.message ?? "Não foi possível ler os dados."} (NÃO VERIFICADO)</p> : null}

      {snapshot?.status === "ok" ? (
        <div className="mt-2 space-y-3">
          <p className="text-[11px] text-slate-500">OBSERVADO · {snapshot.property} · {snapshot.period_start?.split("-").reverse().join("/")} a {snapshot.period_end?.split("-").reverse().join("/")} · lido em {formatDateTimeLocalized(snapshot.refreshed_at)}</p>
          {data?.totals ? (
            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[["Cliques", fmtN(data.totals.clicks)], ["Aparições no Google", fmtN(data.totals.impressions)], ["Taxa de clique", fmtPct(data.totals.ctr)], ["Posição média", fmtPos(data.totals.position)]].map(([k, v]) => <div key={k}><dt className="text-[11px] text-slate-500">{k}</dt><dd className="text-lg font-semibold text-white">{v}</dd></div>)}
            </dl>
          ) : <p className="text-xs text-slate-500">O Google ainda não tem buscas registradas para este site no período (sites novos levam alguns dias para aparecer).</p>}
          {data?.queries.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-xs">
                <thead className="text-slate-500"><tr><th className="py-1 pr-2 font-medium">O que buscaram</th><th className="py-1 pr-2 font-medium">Cliques</th><th className="py-1 pr-2 font-medium">Aparições</th><th className="py-1 font-medium">Posição</th></tr></thead>
                <tbody>{data.queries.map((r) => <tr key={r.key} className="border-t border-white/5"><td className="py-1 pr-2 text-slate-200">{r.key}</td><td className="py-1 pr-2 text-white">{fmtN(r.clicks)}</td><td className="py-1 pr-2 text-slate-300">{fmtN(r.impressions)}</td><td className="py-1 text-slate-300">{fmtPos(r.position)}</td></tr>)}</tbody>
              </table>
            </div>
          ) : null}
          {data?.countries.length ? <p className="text-xs text-slate-400">Países: {data.countries.map((c) => `${c.key} (${fmtN(c.clicks)} cliques)`).join(", ")}</p> : null}
        </div>
      ) : null}
    </section>
  );
}
