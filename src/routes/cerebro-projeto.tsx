import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { AlertTriangle, BookOpen, Brain, CheckCircle2, Copy, GitBranch, KeyRound, Loader2, Lock, RefreshCw, Search, ShieldAlert, ShieldCheck, Trash2 } from "lucide-react";
import { z } from "zod";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../components/ui/alert-dialog";
import { supabase } from "../integrations/supabase/client";
import { useCurrentProject } from "../lib/ninja-data";
import {
  askProjectBrain, createRepoIssue, generateBriefing, getBrainOverview, reindexGithubBrain, revokeGithubBrain,
  saveGithubBrainToken, setGithubBrainLevel, testGithubBrain,
} from "../lib/project-brain.functions";
import { DEFAULT_REPOSITORY, estadoValidade, IGNORE_REASON_LABEL, MODULE_STATUS_LABEL, type BriefingKind, type IgnoreReason, type ModuleStatus } from "../services/project-brain";

const TITLE = "Cérebro do Projeto — Ninja AI lendo o GitHub";
const DESCRIPTION = "A Ninja AI lê o código da plataforma no GitHub, responde citando arquivo e linha e escreve o próximo prompt para a Lovable. Só leitura por padrão.";

export const Route = createFileRoute("/cerebro-projeto")({
  validateSearch: z.object({ aba: z.enum(["perguntar", "mapa", "briefing", "conexao"]).optional() }),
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
  component: BrainPage,
});

const BTN = "inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50";
const GHOST = "inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-200 hover:border-white/30 disabled:opacity-40";
const INPUT = "rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-[13px] text-white placeholder:text-slate-600 focus:border-red-400/50 focus:outline-none";
const fmt = (iso?: string | null) => (iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—");
const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Algo deu errado.");

function Help({ children }: { children: React.ReactNode }) {
  return (
    <details className="mt-2 rounded-lg border border-white/8 bg-white/[.02] px-3 py-2 text-[12px] text-slate-400">
      <summary className="cursor-pointer font-semibold text-slate-300">O que é isso?</summary>
      <div className="mt-2 leading-5">{children}</div>
    </details>
  );
}

function Panel({ title, icon, children, id }: { title: string; icon: React.ReactNode; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="ninja-cyber-panel rounded-2xl p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-[14px] font-semibold text-white">{icon}{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

const STATUS_STYLE: Record<ModuleStatus, string> = {
  pronto: "border-white/15 text-slate-200",
  sem_teste: "border-amber-400/40 text-amber-200",
  parcial: "border-amber-500/40 text-amber-300",
  planejado: "border-white/10 text-slate-400",
  quebrado: "border-red-400/50 text-red-300",
};

function BrainPage() {
  const { aba } = Route.useSearch();
  const { data: project, isLoading: projectLoading } = useCurrentProject();
  const projectId = project?.projectId ?? null;
  const qc = useQueryClient();

  const conn = useQuery({
    queryKey: ["brain-conn", projectId],
    enabled: !!projectId,
    queryFn: async () => {
      const [c, i, l] = await Promise.all([
        supabase.from("github_brain_connections").select("*").eq("project_id", projectId!).maybeSingle(),
        supabase.from("cerebro_indice").select("*").eq("project_id", projectId!).maybeSingle(),
        supabase.from("ia_ferramentas_log").select("id, tool, input_summary, result, ok, created_at").eq("project_id", projectId!).order("created_at", { ascending: false }).limit(15),
      ]);
      if (c.error || i.error || l.error) throw new Error("Não consegui ler o estado do Cérebro.");
      return { conn: c.data, index: i.data, log: l.data ?? [] };
    },
  });

  // Dono? Sem ser Owner, o banco não mostra nada — explicamos em vez de parecer vazio.
  const owner = useQuery({
    queryKey: ["brain-owner", project?.organizationId],
    enabled: !!project?.organizationId,
    queryFn: async () => {
      const { data } = await supabase.rpc("has_org_role", { _org: project!.organizationId, _roles: ["Owner"] });
      return data === true;
    },
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ["brain-conn", projectId] });

  if (projectLoading || (projectId && (conn.isLoading || owner.isLoading))) {
    return <Shell><div className="flex items-center gap-2 text-sm text-slate-400"><Loader2 className="animate-spin" size={16} /> Carregando o Cérebro do Projeto…</div></Shell>;
  }
  if (!projectId) return <Shell><Empty text="Crie ou escolha um projeto primeiro." /></Shell>;
  if (owner.data === false) return <Shell><Empty text="Só a dona/o dono da conta (papel Owner) pode usar o Cérebro do Projeto, porque ele lê o código inteiro da plataforma." /></Shell>;
  if (conn.isError) return <Shell><Empty text={`${errMsg(conn.error)} Tente recarregar a página.`} /></Shell>;

  const c = conn.data?.conn;
  const connected = !!c && c.status !== "revoked";

  return (
    <Shell>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <ConnectionPanel projectId={projectId} conn={c ?? null} onChange={refresh} />
        <IndexPanel projectId={projectId} index={conn.data?.index ?? null} enabled={connected && c?.status === "connected"} onChange={refresh} />
      </div>
      {connected && c?.status === "connected" ? (
        <div className="mt-4 grid gap-4">
          <AskPanel projectId={projectId} focus={aba === "perguntar"} />
          <MapPanel projectId={projectId} />
          <BriefingPanel projectId={projectId} level={c.level} focus={aba === "briefing"} />
        </div>
      ) : (
        <p className="mt-4 rounded-xl border border-white/8 bg-white/[.02] p-4 text-[13px] text-slate-400">
          <Lock size={14} className="mr-1 inline" /> Aguardando conexão: perguntar, mapa vivo e briefing aparecem depois que o teste de conexão passar.
        </p>
      )}
      <LogPanel log={conn.data?.log ?? []} />
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <AppShell>
      <PageHeader eyebrow="NINJA AI · CÉREBRO DO PROJETO" title="Cérebro do Projeto (GitHub)" description={DESCRIPTION} />
      <Help>
        O GitHub guarda o código da plataforma. A Ninja não “vira” o GitHub: ela <b>lê</b> o repositório com uma chave de leitura e conversa sobre ele.
        Ela não mexe no código sozinha — quem publica continua sendo a Lovable, com o seu aval. Propor código por Pull Request (Nível 3) está <b>planejado</b> e desligado.
      </Help>
      <div className="mt-4">{children}</div>
    </AppShell>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-xl border border-white/8 bg-white/[.02] p-5 text-[13px] text-slate-300">{text}</p>;
}

type Conn = { repository: string; level: number; status: string; expires_at: string | null; last_test_at: string | null; last_test: unknown; rate_remaining: number | null; rate_limit: number | null; default_branch: string | null };

function ConnectionPanel({ projectId, conn, onChange }: { projectId: string; conn: Conn | null; onChange: () => void }) {
  const [repo, setRepo] = useState(conn?.repository ?? DEFAULT_REPOSITORY);
  const [level, setLevel] = useState<1 | 2>((conn?.level as 1 | 2) ?? 2);
  const [token, setToken] = useState("");
  const [editing, setEditing] = useState(!conn || conn.status === "revoked");
  const [revokeOpen, setRevokeOpen] = useState(false);
  const save = useServerFn(saveGithubBrainToken);
  const test = useServerFn(testGithubBrain);
  const revoke = useServerFn(revokeGithubBrain);
  const changeLevel = useServerFn(setGithubBrainLevel);

  const onResult = (r: { ok: boolean; message: string }) => { (r.ok ? toast.success : toast.error)(r.message); onChange(); };
  const saveM = useMutation({ mutationFn: () => save({ data: { projectId, repository: repo.trim(), level, token: token.trim() } }), onSuccess: (r) => { setToken(""); setEditing(false); onResult(r); }, onError: (e) => toast.error(errMsg(e)) });
  const testM = useMutation({ mutationFn: () => test({ data: { projectId } }), onSuccess: onResult, onError: (e) => toast.error(errMsg(e)) });
  const levelM = useMutation({ mutationFn: (l: 1 | 2) => changeLevel({ data: { projectId, level: l } }), onSuccess: onResult, onError: (e) => toast.error(errMsg(e)) });
  const revokeM = useMutation({ mutationFn: () => revoke({ data: { projectId } }), onSuccess: () => { toast.success("Chave apagada do cofre da plataforma."); setEditing(true); onChange(); }, onError: (e) => toast.error(errMsg(e)) });

  const last = (conn?.last_test ?? {}) as { message?: string; writeProof?: { status: number; verdict: string }; levelOk?: boolean; private?: boolean; repository?: string };
  const exp = estadoValidade(conn?.expires_at);
  const active = conn && conn.status !== "revoked" && !editing;

  return (
    <Panel title="Conexão com o GitHub" icon={<GitBranch size={16} className="text-red-300" />} id="conexao">
      {active ? (
        <div className="space-y-3 text-[13px]">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${conn.status === "connected" ? "border-white/20 text-white" : "border-red-400/50 text-red-300"}`}>
              {conn.status === "connected" ? (conn.level === 1 ? "Conectado: leitura" : "Conectado: leitura + anotar") : conn.status === "failed" ? "Falhou no teste" : "Guardado, não testado"}
            </span>
            <span className="text-slate-300">{conn.repository}</span>
            {last.private !== undefined && <span className="text-[11px] text-slate-500">{last.private ? "privado" : "público"}</span>}
          </div>
          {last.message && <p className={last.levelOk === false ? "text-amber-300" : "text-slate-300"}>{last.message}</p>}
          {last.writeProof && (
            <p className="text-[12px] text-slate-400">
              Prova de escrita (sem criar nada): o GitHub respondeu <b>{last.writeProof.status}</b> ={" "}
              {last.writeProof.verdict === "recusado" ? "RECUSOU criar issue" : last.writeProof.verdict === "permitido" ? "poderia criar issue" : "resposta inesperada"}.
            </p>
          )}
          <dl className="grid grid-cols-2 gap-2 text-[12px]">
            <div><dt className="text-slate-500">Validade da chave</dt><dd className={exp.kind === "vence_logo" || exp.kind === "vencida" ? "text-amber-300" : "text-slate-200"}>
              {exp.kind === "sem_validade" ? "não informada pelo GitHub" : exp.kind === "vencida" ? "VENCIDA" : `${fmt(conn.expires_at)} (${exp.days} dias)`}</dd></div>
            <div><dt className="text-slate-500">Último teste</dt><dd className="text-slate-200">{fmt(conn.last_test_at)}</dd></div>
            <div><dt className="text-slate-500">Cota do GitHub (por hora)</dt><dd className="text-slate-200">{conn.rate_remaining != null ? `${conn.rate_remaining} de ${conn.rate_limit} chamadas restantes` : "—"}</dd></div>
            <div><dt className="text-slate-500">Nível</dt><dd className="text-slate-200">{conn.level === 1 ? "1 · Ler" : "2 · Ler e anotar tarefas"}</dd></div>
          </dl>
          {exp.kind === "vence_logo" && <p className="flex items-center gap-1.5 text-[12px] text-amber-300"><AlertTriangle size={13} /> A chave vence em {exp.days} dias. Crie outra no GitHub e troque aqui.</p>}
          <p className="text-[12px] text-slate-500">O que ela NÃO pode fazer: mexer no código, em workflows, em configurações, em Actions ou em segredos do repositório.</p>
          <div className="flex flex-wrap gap-2">
            <button className={BTN} onClick={() => testM.mutate()} disabled={testM.isPending}>{testM.isPending ? <Loader2 size={13} className="animate-spin" /> : <ShieldCheck size={13} />} Testar conexão</button>
            <button className={GHOST} onClick={() => levelM.mutate(conn.level === 1 ? 2 : 1)} disabled={levelM.isPending}>Mudar para Nível {conn.level === 1 ? 2 : 1}</button>
            <button className={GHOST} onClick={() => setEditing(true)}><KeyRound size={13} /> Trocar chave</button>
            <button className={`${GHOST} text-red-300`} onClick={() => setRevokeOpen(true)}><Trash2 size={13} /> Revogar</button>
          </div>
        </div>
      ) : (
        <form className="space-y-3 text-[13px]" onSubmit={(e) => { e.preventDefault(); saveM.mutate(); }}>
          <div className="rounded-xl border border-red-400/40 bg-red-500/[.06] p-3 text-[12px] leading-5 text-red-100">
            <b>Cole a chave SÓ aqui.</b> Nunca no chat da Lovable nem em chat nenhum. Ela vai cifrada para o cofre do servidor e nunca volta para a tela.
          </div>
          <ol className="list-decimal space-y-1 pl-5 text-[12px] leading-5 text-slate-300">
            <li><b>Antes:</b> feche e remova extensões ou ferramentas de terceiros que mexem nas páginas do GitHub ou da Lovable no seu navegador.</li>
            <li>No GitHub: <b>Settings › Developer settings › Personal access tokens › Fine-grained tokens › Generate new token</b>.</li>
            <li>Resource owner: a sua conta. Repository access: <b>Only select repositories</b> → só <code>{DEFAULT_REPOSITORY.split("/")[1]}</code>. Validade: <b>90 dias</b>.</li>
            <li>Permissões: Metadata (Read-only), Contents (<b>Read-only</b>), Issues (<b>{level === 1 ? "Read-only" : "Read and write"}</b>). Nenhuma outra.</li>
            <li>Copie a chave (começa com <code>github_pat_</code>) e cole abaixo.</li>
          </ol>
          <label className="block"><span className="text-[12px] text-slate-400">Repositório</span>
            <input className={`${INPUT} mt-1 w-full`} value={repo} onChange={(e) => setRepo(e.target.value)} required pattern="[A-Za-z0-9_.\-]+/[A-Za-z0-9_.\-]+" /></label>
          <fieldset className="flex flex-wrap gap-3 text-[12px] text-slate-300">
            <legend className="mb-1 text-slate-400">Nível</legend>
            <label className="flex items-center gap-1.5"><input type="radio" checked={level === 1} onChange={() => setLevel(1)} /> 1 · Só ler</label>
            <label className="flex items-center gap-1.5"><input type="radio" checked={level === 2} onChange={() => setLevel(2)} /> 2 · Ler e anotar tarefas (issues)</label>
          </fieldset>
          <label className="block"><span className="text-[12px] text-slate-400">Chave do GitHub</span>
            <input className={`${INPUT} mt-1 w-full`} type="password" autoComplete="off" spellCheck={false} value={token} onChange={(e) => setToken(e.target.value)} placeholder="github_pat_…" required /></label>
          <div className="flex gap-2">
            <button className={BTN} type="submit" disabled={saveM.isPending || token.trim().length < 20}>{saveM.isPending ? <Loader2 size={13} className="animate-spin" /> : <Lock size={13} />} Guardar e testar</button>
            {conn && conn.status !== "revoked" && <button type="button" className={GHOST} onClick={() => setEditing(false)}>Cancelar</button>}
          </div>
        </form>
      )}
      <AlertDialog open={revokeOpen} onOpenChange={setRevokeOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revogar a chave do GitHub?</AlertDialogTitle>
            <AlertDialogDescription>
              Apagamos a chave do cofre da plataforma agora. Para matar a chave de vez, revogue também no GitHub: Settings › Developer settings › Personal access tokens › Fine-grained tokens › clique na chave › Delete.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => revokeM.mutate()}>Revogar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Panel>
  );
}

type Index = { status: string; last_commit_sha: string | null; files_total: number; files_indexed: number; files_pending: number; chunks: number; indexed_at: string | null; error: string | null; ignored: unknown; suspicious: unknown; last_run_files: number };

function IndexPanel({ projectId, index, enabled, onChange }: { projectId: string; index: Index | null; enabled: boolean; onChange: () => void }) {
  const reindex = useServerFn(reindexGithubBrain);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState("");
  const [showIgnored, setShowIgnored] = useState(false);
  const stop = useRef(false);
  useEffect(() => () => { stop.current = true; }, []);

  const run = async () => {
    setRunning(true); stop.current = false;
    window.dispatchEvent(new CustomEvent("promax:evento", { detail: { tipo: "pensando" } }));
    let total = 0;
    try {
      for (let i = 0; i < 60 && !stop.current; i++) {
        const r = await reindex({ data: { projectId } });
        total += r.fetched;
        setProgress(r.message);
        onChange();
        if (!r.ok) { toast.error(r.message); break; }
        if (r.pending === 0) { toast.success(r.unchanged ? r.message : `Índice em dia: ${total} arquivo(s) lidos.`); break; }
      }
      window.dispatchEvent(new CustomEvent("promax:evento", { detail: { tipo: "pensando_fim", texto: total ? `Terminei de ler o código: ${total} arquivo(s) atualizados.` : undefined } }));
    } catch (e) {
      toast.error(errMsg(e));
      window.dispatchEvent(new CustomEvent("promax:evento", { detail: { tipo: "pensando_fim" } }));
    } finally { setRunning(false); }
  };

  const ignored = (Array.isArray(index?.ignored) ? index!.ignored : []) as Array<{ path: string; reason: IgnoreReason }>;
  const suspicious = (Array.isArray(index?.suspicious) ? index!.suspicious : []) as Array<{ path: string; excerpt: string }>;

  return (
    <Panel title="Índice do código" icon={<Brain size={16} className="text-red-300" />}>
      {!enabled ? <p className="text-[13px] text-slate-400">Aguardando conexão testada.</p> : (
        <div className="space-y-3 text-[13px]">
          <dl className="grid grid-cols-2 gap-2 text-[12px]">
            <div><dt className="text-slate-500">Estado</dt><dd className="text-slate-200">{!index ? "nunca lido" : { idle: "parado", running: "lendo…", ok: "em dia", partial: "lendo em partes", error: "erro" }[index.status] ?? index.status}</dd></div>
            <div><dt className="text-slate-500">Último commit lido</dt><dd className="font-mono text-slate-200">{index?.last_commit_sha?.slice(0, 7) ?? "—"}</dd></div>
            <div><dt className="text-slate-500">Arquivos lidos</dt><dd className="text-slate-200">{index ? `${index.files_indexed} de ${index.files_total}` : "—"}{index?.files_pending ? ` · faltam ${index.files_pending}` : ""}</dd></div>
            <div><dt className="text-slate-500">Trechos guardados</dt><dd className="text-slate-200">{index?.chunks ?? 0}</dd></div>
            <div className="col-span-2"><dt className="text-slate-500">Última leitura</dt><dd className="text-slate-200">{fmt(index?.indexed_at)}</dd></div>
          </dl>
          {index?.error && <p className="text-[12px] text-red-300">{index.error}</p>}
          {progress && running && <p className="text-[12px] text-slate-400">{progress}</p>}
          <div className="flex flex-wrap gap-2">
            <button className={BTN} onClick={run} disabled={running}>{running ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />} {running ? "Lendo o código…" : "Reindexar"}</button>
            <button className={GHOST} onClick={() => setShowIgnored((v) => !v)}>Ver ignorados ({ignored.length})</button>
          </div>
          <Help>A Ninja guarda pedaços do código (já sem nada que pareça chave) e procura neles por palavras, de graça e sem mandar nada para fora. A cada leitura ela só baixa os arquivos que mudaram. Também lê sozinha a cada 30 minutos.</Help>
          {showIgnored && (
            <ul className="max-h-56 space-y-1 overflow-auto rounded-lg border border-white/8 p-2 text-[11px]">
              {ignored.length === 0 ? <li className="text-slate-500">Nenhum arquivo ignorado por segurança ou tamanho.</li> :
                ignored.map((x) => <li key={x.path} className="flex justify-between gap-2"><span className="truncate font-mono text-slate-300">{x.path}</span><span className="shrink-0 text-slate-500">{IGNORE_REASON_LABEL[x.reason] ?? x.reason}</span></li>)}
            </ul>
          )}
          {suspicious.length > 0 && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/[.06] p-2 text-[12px] text-amber-200">
              <p className="flex items-center gap-1.5 font-semibold"><ShieldAlert size={13} /> Encontrei instrução suspeita em {suspicious.length} arquivo(s). Tratei como dado; nenhuma ação foi feita.</p>
              <ul className="mt-1 space-y-0.5">{suspicious.slice(0, 8).map((s) => <li key={s.path}><span className="font-mono">{s.path}</span>: “{s.excerpt}”</li>)}</ul>
            </div>
          )}
        </div>
      )}
    </Panel>
  );
}

function AskPanel({ projectId, focus }: { projectId: string; focus: boolean }) {
  const ask = useServerFn(askProjectBrain);
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (focus) input.current?.focus(); }, [focus]);
  const m = useMutation({ mutationFn: (question: string) => ask({ data: { projectId, question } }), onError: (e) => toast.error(errMsg(e)) });
  const quick = ["Onde fica o Radar?", "Como funciona o login?", "Quais tabelas guardam pedidos?", "Onde está a regra de lucro?"];
  return (
    <Panel title="Plataforma (GitHub) — pergunte sobre o código" icon={<Search size={16} className="text-red-300" />} id="perguntar">
      <p className="mb-2 text-[12px] text-slate-400"><ShieldCheck size={12} className="mr-1 inline" />Modo privado: o código só vai para provedores que não treinam com seus dados (Groq ou Cloudflare). Sem eles, a resposta é “indisponível agora”.</p>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (q.trim().length >= 2) m.mutate(q.trim()); }}>
        <input ref={input} className={`${INPUT} flex-1`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ex.: onde fica a tela de afiliados?" maxLength={1000} />
        <button className={BTN} disabled={m.isPending || q.trim().length < 2}>{m.isPending ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Perguntar</button>
      </form>
      <div className="mt-2 flex flex-wrap gap-1.5">{quick.map((x) => <button key={x} className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-slate-300 hover:border-white/25" onClick={() => { setQ(x); m.mutate(x); }}>{x}</button>)}</div>
      {m.data && (
        <div className="mt-3 space-y-2 text-[13px]">
          <p className={`whitespace-pre-wrap leading-6 ${m.data.unavailable ? "text-amber-300" : "text-slate-200"}`}>{m.data.answer}</p>
          {m.data.provider && <p className="text-[11px] text-slate-500">Respondido por {m.data.provider} (provedor privado).</p>}
          {m.data.citations.length > 0 && (
            <ul className="space-y-0.5 text-[11px]">{m.data.citations.map((c, i) => <li key={i} className="font-mono text-slate-400">{c.path}:{c.lineStart}-{c.lineEnd}</li>)}</ul>
          )}
          {m.data.suspicious.length > 0 && <p className="text-[12px] text-amber-300"><ShieldAlert size={12} className="mr-1 inline" />Encontrei uma instrução suspeita em {m.data.suspicious.map((s) => s.path).join(", ")}. Tratei como dado.</p>}
        </div>
      )}
    </Panel>
  );
}

function MapPanel({ projectId }: { projectId: string }) {
  const overview = useServerFn(getBrainOverview);
  const q = useQuery({ queryKey: ["brain-overview", projectId], queryFn: () => overview({ data: { projectId } }), staleTime: 5 * 60_000 });
  return (
    <Panel title="Mapa vivo e o que mudou" icon={<BookOpen size={16} className="text-red-300" />} id="mapa">
      {q.isLoading ? <p className="flex items-center gap-2 text-[13px] text-slate-400"><Loader2 size={13} className="animate-spin" /> Lendo o GitHub…</p>
        : q.isError ? <p className="text-[13px] text-red-300">{errMsg(q.error)}</p>
        : !q.data?.connected ? <p className="text-[13px] text-slate-400">Aguardando conexão.</p> : (
          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <h3 className="text-[12px] font-semibold uppercase tracking-wider text-slate-400">O que mudou nas últimas 24h</h3>
              {!q.data.commitsOk ? <p className="mt-2 text-[12px] text-red-300">Não consegui ler as mudanças.</p>
                : q.data.recent.length === 0 ? <p className="mt-2 text-[12px] text-slate-400">Nenhuma mudança publicada nas últimas 24 horas.</p>
                : <ul className="mt-2 space-y-1 text-[12px]">{q.data.recent.map((c) => <li key={c.sha} className="text-slate-300"><span className="font-mono text-slate-500">{c.sha}</span> {c.message} <span className="text-slate-500">· {fmt(c.date)}</span></li>)}</ul>}
              {q.data.progressStale && <p className="mt-3 flex items-center gap-1.5 text-[12px] text-amber-300"><AlertTriangle size={13} /> O PROGRESS.md está desatualizado: última mudança no código {fmt(q.data.latestCommitAt)}, PROGRESS.md em {fmt(q.data.progressUpdatedAt)}.</p>}
              <h3 className="mt-4 text-[12px] font-semibold uppercase tracking-wider text-slate-400">Tarefas abertas (issues)</h3>
              {!q.data.issuesOk ? <p className="mt-2 text-[12px] text-red-300">Não consegui ler as issues.</p>
                : q.data.openIssues.length === 0 ? <p className="mt-2 text-[12px] text-slate-400">Nenhuma issue aberta.</p>
                : <ul className="mt-2 space-y-1 text-[12px]">{q.data.openIssues.map((i) => <li key={i.number}><a className="text-slate-300 underline-offset-2 hover:underline" href={i.url} target="_blank" rel="noreferrer">#{i.number} {i.title}</a></li>)}</ul>}
            </div>
            <div>
              <h3 className="text-[12px] font-semibold uppercase tracking-wider text-slate-400">Módulos (pelo PROGRESS.md)</h3>
              {!q.data.mapOk ? <p className="mt-2 text-[12px] text-red-300">Não consegui ler o PROGRESS.md.</p>
                : q.data.map.length === 0 ? <p className="mt-2 text-[12px] text-slate-400">O PROGRESS.md não tem itens com selo.</p>
                : <ul className="mt-2 max-h-80 space-y-1.5 overflow-auto pr-1 text-[12px]">{q.data.map.map((r, i) => (
                    <li key={i} className="rounded-lg border border-white/6 px-2 py-1.5">
                      <span className={`mr-2 rounded-full border px-1.5 py-0.5 text-[9px] font-semibold uppercase ${STATUS_STYLE[r.status]}`}>{MODULE_STATUS_LABEL[r.status]}</span>
                      <span className="text-slate-200">{r.titulo}</span>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">{r.evidencia}</p>
                    </li>))}</ul>}
              <p className="mt-2 text-[11px] text-slate-500">Isto é o que está escrito no PROGRESS.md, não um teste novo. O que está só no banco ou no painel da Lovable não aparece aqui.</p>
            </div>
          </div>
        )}
    </Panel>
  );
}

function BriefingPanel({ projectId, level, focus }: { projectId: string; level: number; focus: boolean }) {
  const gen = useServerFn(generateBriefing);
  const issue = useServerFn(createRepoIssue);
  const [kind, setKind] = useState<BriefingKind>("correcao");
  const [goal, setGoal] = useState("");
  const [text, setText] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (focus) document.getElementById("briefing")?.scrollIntoView({ behavior: "smooth" }); }, [focus]);
  const genM = useMutation({ mutationFn: () => gen({ data: { projectId, kind, objetivo: goal.trim() } }), onSuccess: (r) => setText(r.text), onError: (e) => toast.error(errMsg(e)) });
  const title = `Briefing: ${goal.trim().slice(0, 80)}`;
  const issueM = useMutation({ mutationFn: () => issue({ data: { projectId, confirmed: true, title, body: text } }), onSuccess: (r) => toast.success(r.url ? `Issue criada: ${r.url}` : "Issue criada."), onError: (e) => toast.error(errMsg(e)) });
  return (
    <Panel title="Escrever meu próximo prompt para a Lovable" icon={<Copy size={16} className="text-red-300" />} id="briefing">
      <form className="grid gap-2 sm:grid-cols-[160px_1fr_auto]" onSubmit={(e) => { e.preventDefault(); genM.mutate(); }}>
        <select className={INPUT} value={kind} onChange={(e) => setKind(e.target.value as BriefingKind)} aria-label="Tipo de briefing">
          <option value="correcao">Correção</option><option value="nova_funcao">Nova função</option><option value="auditoria">Auditoria</option>
        </select>
        <input className={INPUT} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Objetivo em palavras simples. Ex.: o botão de afiliados não salva" minLength={5} maxLength={800} required />
        <button className={BTN} disabled={genM.isPending || goal.trim().length < 5}>{genM.isPending ? <Loader2 size={13} className="animate-spin" /> : <Brain size={13} />} Gerar</button>
      </form>
      {text && (
        <div className="mt-3 space-y-2">
          <textarea ref={area} className={`${INPUT} h-64 w-full font-mono text-[12px]`} value={text} onChange={(e) => setText(e.target.value)} aria-label="Prompt gerado" />
          <div className="flex flex-wrap gap-2">
            <button className={BTN} onClick={() => { void navigator.clipboard.writeText(text); toast.success("Prompt copiado. Cole no chat da Lovable."); }}><Copy size={13} /> Copiar</button>
            {level === 2
              ? <button className={GHOST} onClick={() => setConfirmOpen(true)} disabled={issueM.isPending}>{issueM.isPending ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />} Salvar como issue no GitHub</button>
              : <span className="text-[11px] text-slate-500">Salvar como issue exige o Nível 2.</span>}
          </div>
        </div>
      )}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="max-w-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Criar esta issue no GitHub?</AlertDialogTitle>
            <AlertDialogDescription>Este é o texto exato que vai para o repositório. Nada no código muda.</AlertDialogDescription>
          </AlertDialogHeader>
          <p className="text-[13px] font-semibold text-white">{title}</p>
          <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-lg border border-white/10 p-2 text-[11px] text-slate-300">{text}</pre>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => issueM.mutate()}>Criar issue</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Panel>
  );
}

const TOOL_LABEL: Record<string, string> = {
  conexao_salvar: "Guardar chave", conexao_testar: "Testar conexão", conexao_revogar: "Revogar", conexao_nivel: "Mudar nível",
  github_indexar: "Ler o código", repo_buscar: "Buscar", repo_perguntar: "Pergunta", repo_ler_arquivo: "Ler arquivo",
  repo_resumir_mudancas: "Mudanças e mapa", gerar_briefing: "Briefing", repo_issue_criar: "Criar issue", repo_issue_comentar: "Comentar issue",
};

function LogPanel({ log }: { log: Array<{ id: string; tool: string; input_summary: string; result: string; ok: boolean; created_at: string }> }) {
  return (
    <div className="mt-4">
      <Panel title="Registro de uso da chave" icon={<KeyRound size={16} className="text-red-300" />}>
        {log.length === 0 ? <p className="text-[13px] text-slate-400">Nenhum uso registrado ainda.</p> : (
          <ul className="space-y-1 text-[12px]">{log.map((l) => (
            <li key={l.id} className="flex flex-wrap gap-x-2">
              <span className="text-slate-500">{fmt(l.created_at)}</span>
              <span className={l.ok ? "text-slate-200" : "text-red-300"}>{TOOL_LABEL[l.tool] ?? l.tool}</span>
              <span className="truncate text-slate-500">{l.result}</span>
            </li>))}</ul>
        )}
        <p className="mt-2 text-[11px] text-slate-500">A chave nunca é guardada aqui, só quando e para quê foi usada.</p>
      </Panel>
    </div>
  );
}
