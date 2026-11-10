import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { AlertTriangle, BellOff, CheckCircle2, Database, ExternalLink, KeyRound, Loader2, MessageCircle, RefreshCw, Server, ShieldCheck } from "lucide-react";
import { z } from "zod";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { getInfraHealth, markInfraEvent, runDbAudit } from "../lib/infra-health.functions";
import {
  CUSTO_CONFERIDO_EM, INFRA_SOURCES, keyExpiring, perguntaSobreEvento, sourceState, type DbFinding, type Selo,
} from "../services/infra-health";
import { emitPromax } from "../services/promax-mascot";

const TITLE = "Infraestrutura — Saúde da plataforma NINJA PROMAX";
const DESCRIPTION = "A plataforma enxergando a si mesma: proteção do banco, fontes de desenvolvimento e avisos reais. Tudo só leitura.";
const TABS = ["painel", "banco", "fontes", "avisos"] as const;

export const Route = createFileRoute("/infraestrutura")({
  validateSearch: z.object({ aba: z.enum(TABS).optional() }),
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
  component: InfraPage,
});

const BTN = "inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50";
const GHOST = "inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-200 hover:border-white/30 disabled:opacity-40";
const fmt = (iso?: string | null) => (iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—");
const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Algo deu errado.");

const SELO_CLASS: Record<Selo, string> = {
  OBSERVADO: "border-emerald-400/30 text-emerald-300",
  MANUAL: "border-sky-400/30 text-sky-300",
  ESTIMADO: "border-amber-400/30 text-amber-300",
  "DEMONSTRAÇÃO": "border-fuchsia-400/30 text-fuchsia-300",
  "AGUARDANDO CONEXÃO": "border-white/20 text-slate-300",
  "INDISPONÍVEL": "border-amber-400/30 text-amber-300",
  DESATUALIZADO: "border-amber-400/30 text-amber-300",
};
function SeloTag({ selo }: { selo: Selo }) {
  return <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide ${SELO_CLASS[selo]}`}>{selo}</span>;
}
function Help({ children }: { children: React.ReactNode }) {
  return (
    <details className="mt-2 rounded-lg border border-white/8 bg-white/[.02] px-3 py-2 text-[12px] text-slate-400">
      <summary className="cursor-pointer font-semibold text-slate-300">O que é isso?</summary>
      <div className="mt-2 leading-5">{children}</div>
    </details>
  );
}
function Panel({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="ninja-cyber-panel rounded-2xl p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-[14px] font-semibold text-white">{icon}{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}
function Metric({ label, value, selo, origem }: { label: string; value: React.ReactNode; selo: Selo; origem: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/30 p-3">
      <div className="flex items-center justify-between gap-2"><span className="text-[11px] text-slate-400">{label}</span><SeloTag selo={selo} /></div>
      <div className="mt-1.5 text-[15px] font-semibold text-white">{value}</div>
      <p className="mt-1 text-[10.5px] text-slate-500">De onde vem: {origem}</p>
    </div>
  );
}

type DbState = { atencao: number; total_tabelas: number; findings: DbFinding[] };

function InfraPage() {
  const { aba = "painel" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: project, isLoading: loadingProject } = useCurrentProject();
  const projectId = project?.projectId;
  const qc = useQueryClient();
  const getFn = useServerFn(getInfraHealth);
  const auditFn = useServerFn(runDbAudit);
  const markFn = useServerFn(markInfraEvent);

  const health = useQuery({
    queryKey: ["infra-health", projectId],
    enabled: Boolean(projectId),
    queryFn: () => getFn({ data: { projectId: projectId! } }),
  });

  const audit = useMutation({
    mutationFn: () => auditFn({ data: { projectId: projectId! } }),
    onSuccess: (r) => {
      toast.success(r.atencao ? `Auditoria feita: ${r.atencao} ponto(s) de atenção.` : "Auditoria feita: nenhum ponto de atenção.");
      if (r.eventoNovo) emitPromax({ type: "signal", kind: r.atencao ? "warning" : "success" });
      void qc.invalidateQueries({ queryKey: ["infra-health", projectId] });
    },
    onError: (e) => toast.error(errMsg(e)),
  });
  const mark = useMutation({
    mutationFn: (v: { eventId: string; acao: "lido" | "silenciar" }) => markFn({ data: { projectId: projectId!, ...v } }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["infra-health", projectId] }),
    onError: (e) => toast.error(errMsg(e)),
  });

  const banco = health.data?.estados.find((e) => e.provedor === "banco");
  const dbState = (banco?.estado ?? null) as DbState | null;
  const eventos = health.data?.eventos ?? [];
  const pendentes = eventos.filter((e) => !e.lido_em && !e.silenciado_em && e.severidade !== "info");
  const presentes = useMemo(() => new Set(health.data?.segredosPresentes ?? []), [health.data]);
  const ghExp = keyExpiring(health.data?.github?.expiraEm, new Date());

  // Mascote só reage a aviso real ainda não lido — uma vez por carregamento.
  const warned = useRef(false);
  useEffect(() => {
    if (!warned.current && pendentes.length > 0) {
      warned.current = true;
      emitPromax({ type: "signal", kind: pendentes.some((e) => e.severidade === "critico") ? "error" : "warning" });
    }
  }, [pendentes]);

  const setTab = (t: (typeof TABS)[number]) => void navigate({ search: { aba: t }, replace: true });

  let body: React.ReactNode;
  if (loadingProject || (projectId && health.isLoading)) {
    body = <div className="flex items-center gap-2 py-10 text-sm text-slate-400"><Loader2 className="h-4 w-4 animate-spin" />Lendo o estado da plataforma…</div>;
  } else if (!projectId) {
    body = <p className="py-10 text-sm text-slate-400">Nenhum projeto selecionado. <Link to="/onboarding" className="underline">Criar ou escolher projeto</Link>.</p>;
  } else if (health.isError) {
    body = (
      <div className="rounded-xl border border-amber-400/30 bg-amber-500/5 p-4 text-sm text-amber-200">
        <p>{errMsg(health.error)}</p>
        <button type="button" className={`${GHOST} mt-3`} onClick={() => void health.refetch()}><RefreshCw className="h-3.5 w-3.5" />Tentar de novo</button>
      </div>
    );
  } else if (aba === "painel") {
    body = (
      <div className="space-y-4">
        <Panel title="Resumo" icon={<ShieldCheck className="h-4 w-4 text-emerald-300" />}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Metric label="Banco" selo={banco ? "OBSERVADO" : "AGUARDANDO CONEXÃO"} origem={banco ? `auditoria interna em ${fmt(banco.verificado_em)}` : "ainda não auditado"}
              value={dbState ? `${dbState.atencao} ${dbState.atencao === 1 ? "ponto" : "pontos"} de atenção` : <button type="button" className={BTN} onClick={() => audit.mutate()} disabled={audit.isPending}>Auditar agora</button>} />
            <Metric label="Publicação mais recente" selo="AGUARDANDO CONEXÃO" origem="Vercel/Railway (leitura planejada)" value="Sem leitura" />
            <Metric label="Site no ar" selo="AGUARDANDO CONEXÃO" origem="Monitor de disponibilidade (planejado)" value="Sem leitura" />
            <Metric label="Erros novos em 24 h" selo="AGUARDANDO CONEXÃO" origem="Sentry (planejado)" value="Sem leitura" />
            <Metric label="Custo do mês (serviços pagos)" selo="AGUARDANDO CONEXÃO" origem="só quando a fonte informa — nenhuma conectada" value="Sem leitura" />
            <Metric label="Chave do GitHub" selo={health.data?.github ? "OBSERVADO" : "AGUARDANDO CONEXÃO"} origem="Cérebro do Projeto"
              value={!health.data?.github ? "Não conectada" : ghExp === "expirando" ? "Vence em até 7 dias" : ghExp === "expirada" ? "Vencida" : ghExp === "sem_validade" ? "Sem validade informada" : `Válida até ${fmt(health.data.github.expiraEm)}`} />
          </div>
          <Help>Cada quadro mostra só o que foi lido de verdade. "AGUARDANDO CONEXÃO" quer dizer que a fonte ainda não está ligada — nenhum número é inventado. Veja a aba <b>Fontes</b> para o passo a passo.</Help>
        </Panel>
        {pendentes.length > 0 && (
          <Panel title={`Avisos não lidos (${pendentes.length})`} icon={<AlertTriangle className="h-4 w-4 text-amber-300" />}>
            <EventList eventos={pendentes} onMark={(eventId, acao) => mark.mutate({ eventId, acao })} busy={mark.isPending} />
          </Panel>
        )}
      </div>
    );
  } else if (aba === "banco") {
    const atencao = dbState?.findings.filter((f) => f.severidade !== "info") ?? [];
    const info = dbState?.findings.filter((f) => f.severidade === "info") ?? [];
    body = (
      <Panel title="Auditoria interna do banco" icon={<Database className="h-4 w-4 text-sky-300" />}>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={BTN} onClick={() => audit.mutate()} disabled={audit.isPending}>
            {audit.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}Auditar agora
          </button>
          {banco && <span className="text-[12px] text-slate-400">Última: {fmt(banco.verificado_em)} · {dbState?.total_tabelas ?? "—"} tabelas lidas</span>}
          {banco && <SeloTag selo="OBSERVADO" />}
        </div>
        <Help>Confere o catálogo do seu próprio banco: tabelas sem proteção, proteção sem regra, funções especiais sem caminho fixo, pastas públicas e tabelas sem ligação a projeto. <b>Nunca corrige sozinha</b> — se algo precisar mudar, peça à Lovable (ou à Ninja, para escrever o pedido).</Help>
        {!dbState ? (
          <p className="mt-4 text-sm text-slate-400">Ainda não auditado.</p>
        ) : (
          <div className="mt-4 space-y-4">
            <p className="text-[15px] font-semibold text-white">Banco: {dbState.atencao} {dbState.atencao === 1 ? "ponto" : "pontos"} de atenção</p>
            {atencao.length === 0 && <p className="flex items-center gap-2 text-sm text-emerald-300"><CheckCircle2 className="h-4 w-4" />Nenhuma tabela sem proteção e nenhum ponto de atenção.</p>}
            <FindingList items={atencao} />
            {info.length > 0 && (
              <details className="rounded-lg border border-white/8 p-3">
                <summary className="cursor-pointer text-[12px] text-slate-300">Itens informativos ({info.length}) — normalmente não precisam de ação</summary>
                <div className="mt-3"><FindingList items={info} /></div>
              </details>
            )}
          </div>
        )}
      </Panel>
    );
  } else if (aba === "fontes") {
    body = (
      <div className="space-y-3">
        <p className="text-[12px] text-slate-400">Custos: {CUSTO_CONFERIDO_EM}. Nesta parte, <b>nenhuma chave de escrita</b>. Nunca cole chave no chat — só no formulário seguro do app.</p>
        <div className="grid gap-3 lg:grid-cols-2">
          {INFRA_SOURCES.map((src) => {
            const st = sourceState(src, { secretsPresentes: presentes, githubConectado: Boolean(health.data?.github?.conectado), bancoAuditadoEm: banco ? fmt(banco.verificado_em) : null });
            return (
              <article key={src.id} className="rounded-2xl border border-white/10 bg-black/30 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-[13.5px] font-semibold text-white">{src.ordem}. {src.nome}</h3>
                  <SeloTag selo={st.selo} />
                </div>
                <p className="mt-1 text-[12px] text-slate-400">{st.motivo}</p>
                <Help>{src.oQueE}</Help>
                <div className="mt-3 grid gap-2 text-[12px] sm:grid-cols-2">
                  <div><p className="font-semibold text-emerald-300">Permite (só leitura)</p><ul className="mt-1 list-disc pl-4 text-slate-300">{src.le.map((x) => <li key={x}>{x}</li>)}</ul></div>
                  <div><p className="font-semibold text-red-300">NÃO permite</p><ul className="mt-1 list-disc pl-4 text-slate-300">{src.naoPermite.map((x) => <li key={x}>{x}</li>)}</ul></div>
                </div>
                <p className="mt-3 text-[12px] text-slate-300"><b>Custo:</b> {src.custo}</p>
                <details className="mt-2 text-[12px] text-slate-300">
                  <summary className="cursor-pointer font-semibold">Passo a passo</summary>
                  <ol className="mt-2 list-decimal space-y-1 pl-4">{src.passos.map((p) => <li key={p}>{p}</li>)}</ol>
                </details>
                <div className="mt-3 flex flex-wrap gap-2">
                  {src.id === "banco" && <button type="button" className={BTN} onClick={() => audit.mutate()} disabled={audit.isPending}>Auditar agora</button>}
                  {src.href && <Link to={src.href as "/cerebro-projeto"} className={GHOST}><KeyRound className="h-3.5 w-3.5" />Abrir</Link>}
                  <a href={src.docOficial} target="_blank" rel="noreferrer" className={GHOST}><ExternalLink className="h-3.5 w-3.5" />Doc oficial</a>
                  {src.coleta === "planejado" && <span className="self-center text-[11px] text-slate-500">Leitura: planejada</span>}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  } else {
    body = (
      <Panel title="Avisos de infraestrutura" icon={<AlertTriangle className="h-4 w-4 text-amber-300" />}>
        {eventos.length === 0 ? <p className="text-sm text-slate-400">Nenhum aviso ainda. Avisos só aparecem quando algo real muda.</p>
          : <EventList eventos={eventos} onMark={(eventId, acao) => mark.mutate({ eventId, acao })} busy={mark.isPending} />}
      </Panel>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-6xl space-y-4 px-3 pb-24 pt-4 sm:px-6">
        <PageHeader eyebrow="A9 · SAÚDE DA PLATAFORMA" title="Infraestrutura" description="A plataforma enxergando a si mesma: proteção do banco, fontes de desenvolvimento e avisos reais. Tudo só leitura." />
        <nav className="flex gap-1 overflow-x-auto rounded-xl border border-white/10 bg-black/30 p-1" aria-label="Abas da infraestrutura">
          {TABS.map((t) => (
            <button key={t} type="button" onClick={() => setTab(t)} aria-current={aba === t ? "page" : undefined}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold ${aba === t ? "bg-white/10 text-white" : "text-slate-400 hover:text-white"}`}>
              {{ painel: "Painel", banco: "Banco", fontes: "Fontes", avisos: `Avisos${pendentes.length ? ` (${pendentes.length})` : ""}` }[t]}
            </button>
          ))}
        </nav>
        {body}
      </div>
    </AppShell>
  );
}

function FindingList({ items }: { items: DbFinding[] }) {
  return (
    <ul className="space-y-2">
      {items.map((f) => (
        <li key={`${f.kind}:${f.alvo}`} className={`rounded-lg border p-3 text-[12.5px] ${f.severidade === "critico" ? "border-red-400/40 bg-red-500/5" : f.severidade === "atencao" ? "border-amber-400/30 bg-amber-500/5" : "border-white/8"}`}>
          <p className="font-mono text-[12px] text-white">{f.alvo}</p>
          <p className="mt-1 text-slate-300">{f.motivo}</p>
          <p className="mt-1 text-slate-400"><b>O que fazer:</b> {f.oQueFazer}</p>
        </li>
      ))}
    </ul>
  );
}

type Ev = { id: string; provedor: string; severidade: string; titulo: string; resumo_redigido: string; ocorrido_em: string; lido_em: string | null; silenciado_em: string | null; selo: string };
function EventList({ eventos, onMark, busy }: { eventos: Ev[]; onMark: (id: string, acao: "lido" | "silenciar") => void; busy: boolean }) {
  return (
    <ul className="space-y-2">
      {eventos.map((e) => (
        <li key={e.id} className={`rounded-lg border p-3 text-[12.5px] ${e.severidade === "critico" ? "border-red-400/40" : e.severidade === "atencao" ? "border-amber-400/30" : "border-white/10"} ${e.lido_em ? "opacity-70" : ""}`}>
          <div className="flex flex-wrap items-center gap-2">
            <Server className="h-3.5 w-3.5 text-slate-400" />
            <span className="font-semibold text-white">{e.titulo}</span>
            <span className="text-[11px] text-slate-500">{fmt(e.ocorrido_em)} · {e.provedor}</span>
            {e.silenciado_em && <span className="text-[11px] text-slate-500">silenciado</span>}
          </div>
          <p className="mt-1 text-slate-300">{e.resumo_redigido}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Link to="/conversa-ia" search={{ pergunta: perguntaSobreEvento({ titulo: e.titulo, resumo: e.resumo_redigido }) }} className={GHOST}><MessageCircle className="h-3.5 w-3.5" />Perguntar à Ninja</Link>
            {!e.lido_em && <button type="button" className={GHOST} disabled={busy} onClick={() => onMark(e.id, "lido")}><CheckCircle2 className="h-3.5 w-3.5" />Marcar como lido</button>}
            {!e.silenciado_em && <button type="button" className={GHOST} disabled={busy} onClick={() => onMark(e.id, "silenciar")}><BellOff className="h-3.5 w-3.5" />Silenciar</button>}
          </div>
        </li>
      ))}
    </ul>
  );
}
