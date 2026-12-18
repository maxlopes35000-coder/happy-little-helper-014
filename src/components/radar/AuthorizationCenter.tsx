import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, ShieldCheck, Circle, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Selo } from "../ninja-ui";
import { getFirstPartyStatus } from "@/lib/first-party-analytics.functions";
import type { RadarCollection } from "@/lib/radar-data";
import type { RadarSource } from "@/services/radar/sources";
import { AUTHORIZATION_LABELS, REDDIT_CHECKLIST, REDDIT_REQUEST_URL, authorizationCatalog, authorizationProgress, buildAuthorizationItem, type AuthorizationState, type ReportEvidence, type AuthorizationConfiguration } from "@/services/intelligence/authorization-center";
import { FirstPartyPanel } from "./FirstPartyPanel";
import { useCurrentProject } from "@/lib/ninja-data";

const TONES: Record<AuthorizationState, string> = {
  validated: "text-radar-positive", configured: "text-radar-info", approval: "text-radar-attention",
  credentials: "text-radar-attention", collector: "text-radar-muted", unavailable: "text-radar-muted",
};
const utc = (date: string | null) => date ? `${new Date(date).toLocaleString("pt-BR", { timeZone: "UTC" })} UTC` : "Não verificada";

export function AuthorizationCenter({ sources, collections, historyVerified }: { sources: readonly RadarSource[]; collections: readonly RadarCollection[]; historyVerified: boolean }) {
  const projectQ = useCurrentProject();
  const projectId = projectQ.data?.projectId ?? "";
  const readStatus = useServerFn(getFirstPartyStatus);
  const status = useQuery({
    queryKey: ["radar", "first-party-status", projectId],
    enabled: Boolean(projectId),
    queryFn: () => readStatus({ data: { projectId } }),
    staleTime: 5 * 60_000,
  });
  const [filter, setFilter] = useState<AuthorizationState | "all">("all");
  const [search, setSearch] = useState("");
  const [reports, setReports] = useState<Record<string, ReportEvidence | null>>({});
  const configs = new Map<string, AuthorizationConfiguration>();
  if (status.data) {
    configs.set("search_console", { ...status.data.searchConsole, report: reports["search_console"] ?? null });
    configs.set("ga4", { ...status.data.ga4, awaitingOAuth: status.data.ga4.mode === "measurement_id_only", report: reports["ga4"] ?? null });
    for (const external of status.data.externalAdapters) configs.set(external.adapter.id, { configured: external.canExecuteInApp, note: external.reason });
  }
  const items = authorizationCatalog(sources).map((spec) => {
    const configuration = configs.get(spec.id);
    return buildAuthorizationItem({
      spec, source: sources.find((s) => s.slug === spec.radarSlug) ?? null, collections, historyVerified,
      ...(configuration ? { configuration } : {}), now: new Date(),
    });
  });
  const progress = authorizationProgress(items, historyVerified && status.isSuccess);
  const visible = items.filter((item) => (filter === "all" || item.state === filter) && `${item.spec.name} ${item.purpose}`.toLocaleLowerCase("pt-BR").includes(search.trim().toLocaleLowerCase("pt-BR")));

  return (
    <section aria-label="Central de Autorizações" className="min-w-0 space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-radar-line pb-4">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-semibold text-radar-silver-bright"><ShieldCheck size={20} />CENTRAL DE AUTORIZAÇÕES</h3>
          <p className="mt-1 text-xs text-radar-muted">Acesso, evidência e próxima ação por fonte · {status.data ? `verificação de configuração: ${utc(status.data.checkedAt)}` : "configuração não verificada"}</p>
        </div>
        <div className="text-right">
          <p className="font-mono text-lg text-radar-silver-bright">{progress ? `${progress.validated} / ${progress.total}` : "—"}</p>
          <p className="text-[11px] text-radar-muted">fontes com dados validados nesta leitura</p>
        </div>
      </header>
      {status.isError || !historyVerified ? <p role="status" className="text-xs text-radar-attention">Leitura incompleta: progresso não verificado. Nenhuma ausência foi convertida em zero.</p> : null}
      <div aria-label="Progresso das autorizações" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {(Object.keys(AUTHORIZATION_LABELS) as AuthorizationState[]).map((key) => (
          <Button key={key} variant="outline" aria-pressed={filter === key} onClick={() => setFilter(filter === key ? "all" : key)} className={`h-auto min-h-16 justify-start whitespace-normal border-radar-line bg-radar-surface p-3 text-left ${filter === key ? "ring-1 ring-radar-silver" : ""}`}>
            <Circle size={10} aria-hidden="true" className={`shrink-0 fill-current ${TONES[key]}`} />
            <span className="min-w-0 flex-1 text-[10px] leading-relaxed text-radar-silver">{AUTHORIZATION_LABELS[key]}</span>
            <span className={`font-mono text-lg ${TONES[key]}`}>{progress?.counts[key] ?? "—"}</span>
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex min-w-0 flex-1 items-center gap-2 border border-radar-line bg-radar-bg px-3 py-2">
          <Search size={14} className="shrink-0 text-radar-muted" />
          <input type="search" aria-label="Buscar autorização" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar fonte ou finalidade" className="w-full min-w-0 bg-transparent text-xs text-radar-silver-bright outline-none" />
        </label>
        {filter !== "all" || search ? <Button variant="ghost" size="sm" onClick={() => { setFilter("all"); setSearch(""); }}>Limpar filtros</Button> : null}
      </div>
      <div className="grid min-w-0 gap-2 lg:grid-cols-2">
        {visible.map((item) => (
          <details key={item.spec.id} className="group min-w-0 border border-radar-line bg-radar-surface p-3 open:border-radar-silver/40">
            <summary className="cursor-pointer space-y-2 text-radar-silver-bright marker:text-radar-muted">
              <span className="text-sm font-medium">{item.spec.name}</span>
              <span className={`flex items-center gap-2 text-[10px] ${item.error ? "text-radar-danger" : TONES[item.state]}`}><Circle size={9} aria-hidden="true" className="shrink-0 fill-current" />{AUTHORIZATION_LABELS[item.state]}</span>
            </summary>
            <div className="mt-3 space-y-3 break-words border-t border-radar-line pt-3 text-xs">
              <p className="text-radar-silver">{item.purpose}</p>
              <dl className="space-y-2">
                <div><dt className="text-radar-muted">Autorização necessária</dt><dd className="text-radar-silver">{item.authorization}</dd></div>
                <div><dt className="text-radar-muted">Próxima ação</dt><dd className="text-radar-silver-bright">{item.nextAction}</dd></div>
                <div><dt className="text-radar-muted">Última sincronização real</dt><dd className="text-radar-silver">{utc(item.lastSync)}{item.stale ? " · DESATUALIZADO" : ""}</dd></div>
                <div><dt className="text-radar-muted">Registros recebidos / gravados na execução consultada</dt><dd className="font-mono text-radar-silver-bright">{item.rows === null ? "INDISPONÍVEL" : item.rows.toLocaleString("pt-BR")}</dd></div>
              </dl>
              <p className="text-[11px] text-radar-muted">{item.evidenceSource}</p>
              <p className="border-l-2 border-radar-line pl-2 text-radar-muted">{item.limitation}</p>
              {item.error ? <p className="text-radar-attention">{item.error}</p> : null}
              {item.spec.id === "reddit" ? <>
                <Selo tipo="AGUARDANDO CONEXÃO" />
                <h4 className="font-medium text-radar-silver-bright">Processo de autorização · etapas pendentes</h4>
                <ol className="list-decimal space-y-2 pl-5 text-radar-silver">{REDDIT_CHECKLIST.map((step) => <li key={step}>{step}</li>)}</ol>
                <Button asChild variant="outline" size="sm" className="h-auto whitespace-normal text-radar-silver"><a href={REDDIT_REQUEST_URL} target="_blank" rel="noopener noreferrer"><ExternalLink size={14} />Solicitar acesso ao Reddit</a></Button>
              </> : null}
              {item.spec.docUrl ? <Button asChild variant="ghost" size="sm" className="h-auto whitespace-normal text-radar-silver"><a href={item.spec.docUrl} target="_blank" rel="noopener noreferrer"><ExternalLink size={14} />Documentação oficial</a></Button> : <p className="text-radar-muted">Link oficial não verificado neste catálogo.</p>}
            </div>
          </details>
        ))}
      </div>
      {!visible.length ? <p className="text-sm text-radar-muted">Nenhuma fonte corresponde aos filtros.</p> : null}
      <FirstPartyPanel onReportEvidence={(id, evidence) => setReports((previous) => ({ ...previous, [id]: evidence }))} />
    </section>
  );
}