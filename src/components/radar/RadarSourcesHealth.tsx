import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, HelpCircle, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { collectRadarSourceNow } from "@/lib/radar.functions";
import { radarKeys, useRadarCollections, useRadarSources, type RadarCollection } from "@/lib/radar-data";
import { CONNECTION_GUIDES, KIND_LABEL, STATE_LABEL, STATE_TONE, cadenceLabel, formatDuration, manualCollectBlockReason, type RadarSource, type StateTone } from "@/services/radar/sources";

const TONE_CLASS: Record<StateTone, string> = {
  positivo: "border-radar-positive/40 text-radar-positive",
  atencao: "border-radar-attention/40 text-radar-attention",
  perigo: "border-radar-danger/50 text-radar-danger",
  info: "border-radar-info/40 text-radar-info",
  neutro: "border-radar-line text-radar-muted",
};

const ago = (iso: string | null, now: Date) => (iso ? `há ${formatDuration((now.getTime() - new Date(iso).getTime()) / 60_000)}` : "—");
const until = (iso: string | null, now: Date) => {
  if (!iso) return "—";
  const m = (new Date(iso).getTime() - now.getTime()) / 60_000;
  return m <= 0 ? "na próxima rodada (de hora em hora)" : `em ${formatDuration(m)}`;
};

export function RadarSourcesHealth() {
  const sources = useRadarSources();
  const collections = useRadarCollections();
  const [guide, setGuide] = useState<RadarSource | null>(null);
  const now = new Date();

  if (sources.isLoading) return <div className="space-y-2" aria-busy>{Array.from({ length: 5 }, (_, i) => <div key={i} className="h-16 animate-pulse bg-radar-surface" />)}</div>;
  if (sources.error) return <p role="alert" className="border border-radar-danger/40 p-4 text-sm text-radar-danger">Não foi possível ler as fontes agora. <button type="button" className="underline" onClick={() => sources.refetch()}>Tentar de novo</button></p>;
  const list = sources.data ?? [];
  if (!list.length) return <p className="border border-radar-line p-4 text-sm text-radar-muted">Nenhuma fonte cadastrada.</p>;

  const lastBySource = new Map<string, RadarCollection>();
  for (const c of collections.data ?? []) if (!lastBySource.has(c.source_id)) lastBySource.set(c.source_id, c);
  const groups: Array<{ title: string; items: RadarSource[] }> = [
    { title: "Funcionam hoje, sem credencial", items: list.filter((s) => s.collector_status === "pronto" && !s.credential_env.length) },
    { title: "API oficial — precisa de credencial sua", items: list.filter((s) => s.kind === "api_oficial" && s.credential_env.length) },
    { title: "Dependem de aprovação ou conta de afiliado", items: list.filter((s) => s.kind === "aprovacao") },
    { title: "Modo assistido (link pronto + registro manual, nunca raspar)", items: list.filter((s) => s.kind === "assistido") },
    { title: "Dados da própria plataforma", items: list.filter((s) => s.kind === "interno") },
  ];

  return (
    <div className="space-y-6">
      {groups.map((g) => g.items.length ? (
        <section key={g.title}>
          <h3 className="mb-2 font-mono text-[10px] tracking-[.2em] text-radar-muted">{g.title.toUpperCase()}</h3>
          <div className="grid gap-2 lg:grid-cols-2">
            {g.items.map((s) => <SourceCard key={s.id} source={s} last={lastBySource.get(s.id) ?? null} now={now} onGuide={() => setGuide(s)} />)}
          </div>
        </section>
      ) : null)}

      <section>
        <h3 className="mb-2 font-mono text-[10px] tracking-[.2em] text-radar-muted">ÚLTIMAS COLETAS</h3>
        {collections.data?.length ? (
          <div className="overflow-x-auto border border-radar-line">
            <table className="w-full min-w-[620px] text-left text-xs">
              <thead className="text-radar-muted"><tr><th className="p-2">Fonte</th><th className="p-2">Início</th><th className="p-2">Situação</th><th className="p-2">Linhas</th><th className="p-2">Cota usada</th><th className="p-2">Erro</th></tr></thead>
              <tbody>{collections.data.slice(0, 15).map((c) => (
                <tr key={c.id} className="border-t border-radar-line text-radar-silver">
                  <td className="p-2">{list.find((s) => s.id === c.source_id)?.name ?? "—"}</td>
                  <td className="p-2">{new Date(c.started_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })} <span className="text-radar-muted">({c.trigger})</span></td>
                  <td className={`p-2 ${c.status === "sucesso" ? "text-radar-positive" : c.status === "erro" ? "text-radar-danger" : c.status === "parcial" ? "text-radar-attention" : "text-radar-info"}`}>{c.status}</td>
                  <td className="p-2">{c.rows_written}</td><td className="p-2">{c.quota_used}</td>
                  <td className="max-w-[260px] truncate p-2 text-radar-muted" title={c.error ?? ""}>{c.error ?? "—"}</td>
                </tr>))}</tbody>
            </table>
          </div>
        ) : <p className="text-xs text-radar-muted">{collections.isLoading ? "Carregando…" : "Nenhuma coleta registrada ainda."}</p>}
      </section>

      <Dialog open={Boolean(guide)} onOpenChange={(o) => !o && setGuide(null)}>
        <DialogContent className="border-radar-line bg-radar-surface text-radar-silver">
          {guide ? <GuideBody source={guide} /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SourceCard({ source: s, last, now, onGuide }: { source: RadarSource; last: RadarCollection | null; now: Date; onGuide: () => void }) {
  const qc = useQueryClient();
  const collect = useServerFn(collectRadarSourceNow);
  const [busy, setBusy] = useState(false);
  // The browser cannot see saved keys: a "waiting for credentials" row stays clickable and the server re-checks the key.
  const awaitingKey = s.state === "aguardando_credenciais";
  const block = s.collector_status === "pronto" ? manualCollectBlockReason({ source: awaitingKey ? { ...s, state: "aguardando_primeira_coleta" } : s, lastStartedAt: last?.started_at ?? null, running: last?.status === "rodando", now }) : null;
  const today = now.toISOString().slice(0, 10);
  const used = s.quota_day === today ? s.quota_used_today : 0;

  const run = async () => {
    setBusy(true);
    try {
      const r = await collect({ data: { slug: s.slug } });
      if (r.ok) toast.success(`Coleta concluída: ${r.message}`); else toast.error(r.message);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível coletar agora.");
    } finally {
      setBusy(false);
      await Promise.all([radarKeys.sources, radarKeys.collections, radarKeys.globe, radarKeys.counters].map((k) => qc.invalidateQueries({ queryKey: k })));
    }
  };

  return (
    <article className="radar-cut border border-radar-line bg-radar-surface p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="text-sm font-medium text-radar-silver-bright">{s.name}</h4>
          <p className="mt-0.5 text-[11px] text-radar-muted">{KIND_LABEL[s.kind]} · {s.coverage}</p>
        </div>
        <span className={`border px-1.5 py-0.5 font-mono text-[9px] tracking-[.12em] ${TONE_CLASS[STATE_TONE[s.state]]}`}>{STATE_LABEL[s.state].toUpperCase()}</span>
      </div>
      <p className="mt-2 text-xs text-radar-silver">{s.delivers}</p>
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
        <dt className="text-radar-muted">Atualiza</dt><dd className="text-radar-silver">{cadenceLabel(s.cadence_minutes)}</dd>
        <dt className="text-radar-muted">Última coleta OK</dt><dd className="text-radar-silver">{ago(s.last_ok_at, now)}</dd>
        {s.collector_status === "pronto" ? <><dt className="text-radar-muted">Próxima</dt><dd className="text-radar-silver">{s.state === "aguardando_credenciais" ? "depois da credencial" : until(s.next_run_at, now)}</dd></> : null}
        {s.daily_quota ? <><dt className="text-radar-muted">Cota hoje</dt><dd className="text-radar-silver">{used} de {s.daily_quota.toLocaleString("pt-BR")} {s.quota_unit}</dd></> : null}
        <dt className="text-radar-muted">Coleta automática</dt><dd className="text-radar-silver">{s.collector_status === "pronto" ? "construída" : s.collector_status === "planejado" ? "planejada" : "não existe (sem API)"}</dd>
      </dl>
      {s.last_error ? <p className="mt-2 border-l-2 border-radar-attention/60 pl-2 text-[11px] text-radar-attention">{s.last_error}</p> : null}
      {!s.doc_confirmed ? <p className="mt-2 text-[10px] text-radar-muted">[CONFIRMAR NA DOC OFICIAL] detalhes de acesso ainda não verificados por nós.</p> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={onGuide} className="radar-cut-sm inline-flex items-center gap-1.5 border border-radar-line px-2.5 py-1.5 text-[11px] text-radar-silver hover:border-radar-silver/40"><HelpCircle size={12} />Como conectar</button>
        {s.kind === "assistido" && s.site_url ? <a href={s.site_url} target="_blank" rel="noreferrer" className="radar-cut-sm inline-flex items-center gap-1.5 border border-radar-line px-2.5 py-1.5 text-[11px] text-radar-silver hover:border-radar-silver/40"><ExternalLink size={12} />Abrir site</a> : null}
        {s.collector_status === "pronto" ? (
          <span className="inline-flex flex-col">
            <button type="button" onClick={run} disabled={busy || Boolean(block)} className="radar-cut-sm inline-flex items-center gap-1.5 border border-radar-silver/40 px-2.5 py-1.5 text-[11px] text-radar-silver-bright hover:bg-radar-silver/10 disabled:cursor-not-allowed disabled:opacity-50">
              {busy ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}{busy ? "Coletando…" : "Coletar agora"}
            </button>
            {block && !busy ? <span className="mt-1 text-[10px] text-radar-muted">{block}</span> : null}
          </span>
        ) : null}
      </div>
    </article>
  );
}

function GuideBody({ source }: { source: RadarSource }) {
  const g = CONNECTION_GUIDES[source.slug];
  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-radar-silver-bright">Como conectar: {source.name}</DialogTitle>
        <DialogDescription className="text-radar-muted">{source.delivers}</DialogDescription>
      </DialogHeader>
      {g ? (
        <div className="space-y-3 text-sm">
          <ol className="list-decimal space-y-1.5 pl-5">{g.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          {g.secretNames.length ? <p className="text-xs text-radar-muted">Nome do segredo: <span className="font-mono text-radar-silver-bright">{g.secretNames.join(", ")}</span>. Ele fica guardado no servidor; nunca no código nem no navegador.</p> : null}
          <p className="text-xs"><span className="text-radar-muted">Custo: </span>{g.cost}</p>
          {g.note ? <p className="border-l-2 border-radar-attention/60 pl-2 text-xs text-radar-attention">{g.note}</p> : null}
        </div>
      ) : <p className="text-sm text-radar-muted">Passo a passo ainda não escrito para esta fonte.</p>}
      {source.doc_url ? <a href={source.doc_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-radar-silver-bright underline"><ExternalLink size={12} />Documentação oficial</a> : null}
    </>
  );
}
