import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { CalendarDays, CheckCircle2, Copy, ExternalLink, List, Plus, Send, Trash2, XCircle } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { formatDateTimeLocalized } from "@/i18n/runtime";
import { distributionErrorMessage, useAssetOptions, useDeletePost, useInsertPosts, usePosts, useSavePost, type PostRow } from "../lib/distribution-data";
import { DistributionCalendar, TrackingPanel } from "../components/distribution/DistributionCalendar";
import { MODE_LABEL, PLAYBOOK, composeBlockedReason, composeUrl, duplicateForChannels, formatCheck, localDayKey, parseMonthParam } from "../services/distribution-channels";
import { CHANNELS, STATUS_LABEL, bucketOf, buildTrackedUrl, channelInfo, summarizeQueue, validatePost, validatePublishedUrl, type Bucket, type Channel, type PostInput } from "../services/distribution-queue";

const TITLE = "Fila de publicação — NINJA PROMAX";
const DESCRIPTION = "Planeje posts para seus canais e grupos, com link rastreado. Você publica e marca como publicado; o app não posta por você.";

export const Route = createFileRoute("/fila-publicacao")({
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
  validateSearch: (search: Record<string, unknown>): { vista?: "calendario"; mes?: string } => ({
    ...(search["vista"] === "calendario" ? { vista: "calendario" as const } : {}),
    ...(typeof search["mes"] === "string" ? { mes: search["mes"] } : {}),
  }),
  component: QueuePage,
});

const input = "mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-red-400/50";
const BUCKETS: { id: Bucket; label: string; tone: string }[] = [
  { id: "atrasado", label: "Atrasados", tone: "text-orange-300" },
  { id: "hoje", label: "Hoje", tone: "text-white" },
  { id: "proximos", label: "Próximos", tone: "text-slate-200" },
  { id: "sem_data", label: "Rascunhos sem data", tone: "text-slate-400" },
  { id: "publicado", label: "Publicados", tone: "text-emerald-300" },
  { id: "cancelado", label: "Cancelados", tone: "text-slate-500" },
];

function QueuePage() {
  const { data: project, isLoading: projectLoading } = useCurrentProject();
  const projectId = project?.projectId;
  const posts = usePosts(projectId);
  const [creating, setCreating] = useState(false);
  const [show, setShow] = useState<Bucket | "todos">("todos");
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/fila-publicacao" });
  const calendar = search.vista === "calendario";
  const now = new Date();
  const [year, month] = parseMonthParam(search.mes, now);
  const list = useMemo(() => posts.data ?? [], [posts.data]);
  const counts = summarizeQueue(list, now);
  const grouped = useMemo(() => {
    const g = new Map<Bucket, PostRow[]>();
    for (const p of list) { const b = bucketOf(p, new Date()); g.set(b, [...(g.get(b) ?? []), p]); }
    return g;
  }, [list]);

  return (
    <AppShell>
      <main className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="DISTRIBUIÇÃO // FILA" title="Fila de publicação" description="Planeje o que vai sair em cada canal, com link rastreado para saber de onde vêm as vendas. O app não publica por você: você posta, cola o endereço do post e marca como publicado. Em grupos de outras pessoas, siga as regras do grupo." />

        {projectLoading ? <p className="text-sm text-slate-500">Carregando…</p> : !projectId ? (
          <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Entre na sua conta e selecione um projeto. <Link to="/auth" className="text-red-300 underline">Entrar</Link></p>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Modo de visualização">
              <button type="button" aria-pressed={!calendar} onClick={() => void navigate({ search: {} })} className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs ${!calendar ? "border-red-400/50 bg-red-500/10 text-white" : "border-white/10 text-slate-300"}`}><List size={12} />Lista</button>
              <button type="button" aria-pressed={calendar} onClick={() => void navigate({ search: (prev) => ({ ...prev, vista: "calendario" as const }) })} className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs ${calendar ? "border-red-400/50 bg-red-500/10 text-white" : "border-white/10 text-slate-300"}`}><CalendarDays size={12} />Calendário</button>
            </div>
            {calendar ? (
              <DistributionCalendar posts={list} year={year} month={month} todayKey={localDayKey(now.toISOString(), now.getTimezoneOffset())} tzOffset={now.getTimezoneOffset()} onMonth={(mes) => void navigate({ search: (prev) => ({ ...prev, mes }) })} />
            ) : null}
            {list.length ? <TrackingPanel posts={list} /> : null}
            <section className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por situação">
              <button type="button" aria-pressed={show === "todos"} onClick={() => setShow("todos")} className={`rounded-lg border px-3 py-1.5 text-xs ${show === "todos" ? "border-red-400/50 bg-red-500/10 text-white" : "border-white/10 text-slate-300"}`}>Todos ({list.length})</button>
              {BUCKETS.map((b) => (
                <button key={b.id} type="button" aria-pressed={show === b.id} onClick={() => setShow(b.id)} className={`rounded-lg border px-3 py-1.5 text-xs ${show === b.id ? "border-red-400/50 bg-red-500/10 text-white" : "border-white/10 text-slate-300"}`}>{b.label} ({counts[b.id]})</button>
              ))}
              <button type="button" onClick={() => setCreating(true)} className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-500"><Plus size={14} />Novo post</button>
            </section>

            {posts.isError ? <p role="alert" className="rounded-lg border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-200">Não foi possível carregar a fila.</p> : null}
            {creating ? <PostForm projectId={projectId} onDone={() => setCreating(false)} /> : null}
            {!posts.isLoading && !list.length && !creating && !posts.isError ? (
              <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Nenhum post na fila. Crie o primeiro e escolha o canal, o texto e o link.</p>
            ) : null}

            {BUCKETS.filter((b) => (show === "todos" || show === b.id) && (grouped.get(b.id)?.length ?? 0) > 0).map((b) => (
              <section key={b.id} aria-label={b.label}>
                <h2 className={`mb-2 text-xs font-semibold uppercase tracking-wider ${b.tone}`}>{b.label}</h2>
                <ul className="space-y-2">{grouped.get(b.id)!.map((p) => <PostCard key={p.id} projectId={projectId} p={p} />)}</ul>
              </section>
            ))}
          </div>
        )}
      </main>
    </AppShell>
  );
}

function PostForm({ projectId, onDone }: { projectId: string; onDone: () => void }) {
  const save = useSavePost(projectId);
  const insertMany = useInsertPosts(projectId);
  const assets = useAssetOptions(projectId);
  const [copies, setCopies] = useState<Channel[]>([]);
  const [f, setF] = useState<PostInput>({ channel: "instagram", body: "", link_url: "", utm_campaign: "", scheduled_for: null, status: "draft" });
  const [assetId, setAssetId] = useState("");
  const [errors, setErrors] = useState<Partial<Record<keyof PostInput, string>>>({});
  const err = (k: keyof PostInput) => (errors[k] ? <p role="alert" className="mt-1 text-[11px] text-red-300">{errors[k]}</p> : null);
  const tracked = f.link_url.trim() ? buildTrackedUrl(f.link_url, f.channel, f.utm_campaign || null) : null;
  const info = channelInfo(f.channel);
  const asset = (assets.data ?? []).find((a) => a.id === assetId);
  const pb = PLAYBOOK[f.channel];
  const fit = formatCheck(f.channel, f.body, tracked);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = validatePost(f);
    setErrors(v);
    if (Object.keys(v).length) return;
    save.mutate({
      channel: f.channel, body: f.body.trim(), link_url: f.link_url.trim() || null, final_url: tracked, utm_campaign: f.utm_campaign.trim() || null,
      creator_asset_id: assetId || null, scheduled_for: f.scheduled_for ? new Date(f.scheduled_for).toISOString() : null, status: f.status,
    }, {
      onSuccess: () => {
        const extra = duplicateForChannels({ body: f.body.trim(), link_url: f.link_url.trim() || null, utm_campaign: f.utm_campaign.trim() || null, creator_asset_id: assetId || null }, copies, f.channel);
        const done = () => { toast.success(f.status === "scheduled" ? "Post agendado na fila." : "Rascunho salvo."); onDone(); };
        if (!extra.length) return done();
        insertMany.mutate(extra, {
          onSuccess: () => { toast.success(`${extra.length} rascunho(s) criado(s) para outros canais.`); done(); },
          onError: (er) => { toast.error(`O post principal foi salvo, mas as cópias falharam: ${distributionErrorMessage(er)}`); onDone(); },
        });
      },
      onError: (er) => toast.error(distributionErrorMessage(er)),
    });
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl border border-red-400/20 bg-black/25 p-4 sm:p-5" aria-label="Novo post">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs text-slate-300">Canal
          <select value={f.channel} onChange={(e) => setF({ ...f, channel: e.target.value as Channel })} className={input}>
            <optgroup label="Seus canais">{CHANNELS.filter((c) => c.kind === "own").map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</optgroup>
            <optgroup label="Grupos de outras pessoas (envio manual)">{CHANNELS.filter((c) => c.kind === "third_party").map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</optgroup>
          </select>
        </label>
        <label className="block text-xs text-slate-300">Mídia do cofre (opcional)
          <select value={assetId} onChange={(e) => setAssetId(e.target.value)} className={input}>
            <option value="">Sem mídia</option>
            {(assets.data ?? []).map((a) => <option key={a.id} value={a.id}>{a.name} · {a.asset_type}</option>)}
          </select>
          {asset && (asset.usage_rights === "nao_informado" || !asset.usage_rights) ? <p className="mt-1 text-[11px] text-orange-300">Confira se você tem direito de publicar esta mídia.</p> : null}
        </label>
      </div>
      <div className="rounded-lg border border-white/8 bg-black/30 p-2.5 text-[11px] text-slate-300" data-testid="modo-canal">
        <p><span className="font-semibold text-white">{MODE_LABEL[pb.mode]}</span> · formatos: {pb.formats.join(", ")}</p>
        <p className="mt-0.5 text-slate-400">{pb.mode === "assistida" ? "O app abre a publicação oficial já preenchida; você confirma na plataforma." : "Você copia o texto e publica na plataforma."}</p>
        <p className="mt-0.5 text-slate-500">{pb.officialAutoNote}</p>
      </div>
      {info.kind === "third_party" ? <p className="rounded-lg border border-orange-400/30 bg-orange-500/5 p-2.5 text-[11px] text-orange-200">Grupo de outras pessoas: você envia manualmente, só onde é permitido divulgar. Nada de envio em massa nem perfis falsos.</p> : null}
      <label className="block text-xs text-slate-300">Texto do post <span className={fit.over ? "text-orange-300" : "text-slate-500"}>({fit.limit != null ? `${fit.used}/${fit.limit} em ${info.label}` : `${f.body.length}/5000`})</span>
        <textarea rows={5} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} maxLength={5000} className={input} />{err("body")}
        {fit.over ? <p className="mt-1 text-[11px] text-orange-300">Passa do limite de {info.label} (link incluído). O app não corta o texto — ajuste antes de publicar.</p> : null}
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs text-slate-300">Link (opcional)<input value={f.link_url} onChange={(e) => setF({ ...f, link_url: e.target.value })} className={input} placeholder="https://seusite.com/oferta" />{err("link_url")}</label>
        <label className="block text-xs text-slate-300">Nome da campanha no link (opcional)<input value={f.utm_campaign} onChange={(e) => setF({ ...f, utm_campaign: e.target.value })} maxLength={80} className={input} placeholder="Ex.: lançamento novembro" />{err("utm_campaign")}</label>
      </div>
      {tracked ? <p className="break-all rounded-lg border border-white/8 bg-black/30 p-2.5 font-mono text-[11px] text-slate-300">Link rastreado: {tracked}</p> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <fieldset className="text-xs text-slate-300">
          <legend className="mb-1">Situação</legend>
          <div className="flex gap-2">
            {(["draft", "scheduled"] as const).map((s) => (
              <label key={s} className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 ${f.status === s ? "border-red-400/50 bg-red-500/10 text-white" : "border-white/10"}`}><input type="radio" name="st" checked={f.status === s} onChange={() => setF({ ...f, status: s })} />{s === "draft" ? "Rascunho" : "Agendar"}</label>
            ))}
          </div>
        </fieldset>
        <label className="block text-xs text-slate-300">Data e hora {f.status === "draft" ? "(opcional)" : ""}<input type="datetime-local" value={f.scheduled_for ?? ""} onChange={(e) => setF({ ...f, scheduled_for: e.target.value || null })} className={input} />{err("scheduled_for")}</label>
      </div>
      <fieldset className="text-xs text-slate-300">
        <legend className="mb-1">Criar também rascunhos para (mesmo texto, link rastreado por canal)</legend>
        <div className="flex flex-wrap gap-1.5">
          {CHANNELS.filter((c) => c.id !== f.channel && c.kind === "own").map((c) => (
            <label key={c.id} className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] ${copies.includes(c.id) ? "border-red-400/50 bg-red-500/10 text-white" : "border-white/10"}`}>
              <input type="checkbox" checked={copies.includes(c.id)} onChange={(e) => setCopies(e.target.checked ? [...copies, c.id] : copies.filter((x) => x !== c.id))} />{c.label}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="text-[11px] text-slate-500">Agendar não publica sozinho: na hora, o post aparece em "Hoje" ou "Atrasados" para você postar.</p>
      <div className="flex gap-2">
        <button type="submit" disabled={save.isPending || insertMany.isPending} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50">{save.isPending || insertMany.isPending ? "Salvando…" : "Salvar na fila"}</button>
        <button type="button" onClick={onDone} className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300">Cancelar</button>
      </div>
    </form>
  );
}

function PostCard({ projectId, p }: { projectId: string; p: PostRow }) {
  const save = useSavePost(projectId);
  const del = useDeletePost(projectId);
  const [publishing, setPublishing] = useState(false);
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const info = channelInfo(p.channel);
  const open = p.status === "draft" || p.status === "scheduled";
  const pb = PLAYBOOK[p.channel];
  const compose = open ? composeUrl(p.channel, p.body, p.final_url) : null;
  const blocked = open ? composeBlockedReason(p.channel, p.final_url) : null;
  const fit = formatCheck(p.channel, p.body, p.final_url);

  const copy = async () => {
    try { await navigator.clipboard.writeText(p.final_url ? `${p.body}\n\n${p.final_url}` : p.body); toast.success("Texto copiado."); }
    catch { toast.error("Não foi possível copiar. Selecione o texto e copie manualmente."); }
  };
  const markPublished = () => {
    const msg = validatePublishedUrl(p.channel, url);
    setError(msg);
    if (msg) return;
    save.mutate({ id: p.id, status: "published", published_url: url.trim() || null }, { onSuccess: () => { toast.success("Marcado como publicado."); setPublishing(false); }, onError: (e) => toast.error(distributionErrorMessage(e)) });
  };

  return (
    <li className="rounded-xl border border-white/8 bg-black/25 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-full border border-white/10 px-2 py-0.5 text-slate-200">{info.label}</span>
          {info.kind === "third_party" ? <span className="rounded-full border border-orange-400/30 px-2 py-0.5 text-orange-300">Envio manual</span> : <span className="rounded-full border border-white/10 px-2 py-0.5 text-slate-400">{MODE_LABEL[pb.mode]}</span>}
          {fit.over ? <span className="rounded-full border border-orange-400/30 px-2 py-0.5 text-orange-300">Acima do limite ({fit.used}/{fit.limit})</span> : null}
          <span className="text-slate-500">{STATUS_LABEL[p.status]}{p.scheduled_for ? ` · ${formatDateTimeLocalized(p.scheduled_for)}` : ""}{p.published_at ? ` · publicado em ${formatDateTimeLocalized(p.published_at)}` : ""}</span>
        </span>
        <span className="flex gap-1.5">
          <button type="button" onClick={() => void copy()} className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2 py-1 text-slate-200 hover:border-white/25"><Copy size={11} />Copiar</button>
          {p.final_url ? <a href={p.final_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2 py-1 text-slate-200 hover:border-white/25"><ExternalLink size={11} />Link</a> : null}
          {p.published_url ? <a href={p.published_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md border border-emerald-400/30 px-2 py-1 text-emerald-300"><ExternalLink size={11} />Ver post</a> : null}
        </span>
      </div>
      <p className="mt-2 whitespace-pre-wrap text-sm text-slate-200">{p.body.length > 400 ? `${p.body.slice(0, 400)}…` : p.body}</p>
      {p.final_url ? <p className="mt-1 break-all font-mono text-[10px] text-slate-500">{p.final_url}</p> : null}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {compose ? <a href={compose} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md border border-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:border-white/30"><Send size={12} />Abrir em {info.label}</a> : null}
        {blocked ? <span className="text-[11px] text-orange-300">{blocked}</span> : null}
        {open && !publishing ? <button type="button" onClick={() => setPublishing(true)} className="inline-flex items-center gap-1 rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500"><CheckCircle2 size={12} />Já publiquei</button> : null}
        {open ? <button type="button" onClick={() => save.mutate({ id: p.id, status: "canceled" }, { onError: (e) => toast.error(distributionErrorMessage(e)) })} className="inline-flex items-center gap-1 rounded-md border border-white/10 px-3 py-1.5 text-xs text-slate-300"><XCircle size={12} />Cancelar</button> : null}
        {p.status === "canceled" ? <button type="button" onClick={() => save.mutate({ id: p.id, status: "draft" }, { onError: (e) => toast.error(distributionErrorMessage(e)) })} className="rounded-md border border-white/10 px-3 py-1.5 text-xs text-slate-300">Voltar para rascunho</button> : null}
        <button type="button" aria-label="Apagar post" onClick={() => { if (confirm("Apagar este post da fila?")) del.mutate(p.id, { onSuccess: () => toast.success("Post apagado."), onError: (e) => toast.error(distributionErrorMessage(e)) }); }} className="ml-auto rounded-md border border-white/10 px-2 py-1.5 text-slate-500 hover:text-red-300"><Trash2 size={12} /></button>
      </div>
      {publishing ? (
        <div className="mt-3 grid gap-2 rounded-lg border border-white/8 p-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
          <label className="text-[11px] text-slate-400">Endereço do post publicado {info.kind === "third_party" || p.channel === "email_list" ? "(opcional)" : ""}<input value={url} onChange={(e) => setUrl(e.target.value)} className={input} placeholder="https://…" /></label>
          <button type="button" disabled={save.isPending} onClick={markPublished} className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Confirmar</button>
          <button type="button" onClick={() => setPublishing(false)} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">Voltar</button>
          {error ? <p role="alert" className="text-[11px] text-red-300 sm:col-span-3">{error}</p> : null}
        </div>
      ) : null}
    </li>
  );
}
