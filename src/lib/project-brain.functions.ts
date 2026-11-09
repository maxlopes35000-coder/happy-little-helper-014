import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import {
  consultaBusca, detectarInstrucaoSuspeita, mapaDoProgresso, montarBriefing, REPO_PATTERN, redigir,
  type ModuleRow,
} from "@/services/project-brain";

const ProjectInput = z.object({ projectId: z.string().uuid() });

/** Só o dono (Owner) da organização mexe no Cérebro. Verificado como o próprio usuário (RLS). */
async function assertOwner(sb: SupabaseClient<Database>, projectId: string) {
  const { data: proj } = await sb.from("projects").select("organization_id").eq("id", projectId).maybeSingle();
  if (!proj) throw new Error("Você não tem acesso a este projeto.");
  const { data: ok } = await sb.rpc("has_org_role", { _org: proj.organization_id, _roles: ["Owner"] });
  if (ok !== true) throw new Error("Só a dona/o dono da conta pode usar o Cérebro do Projeto.");
}

export const saveGithubBrainToken = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({
    projectId: z.string().uuid(),
    repository: z.string().trim().regex(REPO_PATTERN, "Use o formato dono/repositorio"),
    level: z.union([z.literal(1), z.literal(2)]),
    token: z.string().trim().min(20).max(400).regex(/^(github_pat_|ghp_)[A-Za-z0-9_]+$/, "A chave do GitHub começa com github_pat_"),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, data.projectId);
    const { saveToken, testConnection } = await import("./project-brain.server");
    await saveToken({ ...data, userId: context.userId });
    return testConnection(data.projectId, context.userId);
  });

export const setGithubBrainLevel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid(), level: z.union([z.literal(1), z.literal(2)]) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, data.projectId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("github_brain_connections").update({ level: data.level, updated_at: new Date().toISOString() }).eq("project_id", data.projectId);
    const { testConnection, logTool } = await import("./project-brain.server");
    await logTool(data.projectId, context.userId, "conexao_nivel", `nivel=${data.level}`, "nível alterado");
    return testConnection(data.projectId, context.userId);
  });

export const testGithubBrain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ProjectInput.parse(d))
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, data.projectId);
    const { testConnection } = await import("./project-brain.server");
    return testConnection(data.projectId, context.userId);
  });

export const revokeGithubBrain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ProjectInput.parse(d))
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, data.projectId);
    const { revoke } = await import("./project-brain.server");
    await revoke(data.projectId, context.userId);
    return { ok: true };
  });

export const reindexGithubBrain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ProjectInput.parse(d))
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, data.projectId);
    const { runIndex } = await import("./project-brain.server");
    return runIndex(data.projectId, context.userId);
  });

type Hit = { path: string; line_start: number; line_end: number; content: string; rank: number };

async function search(sb: SupabaseClient<Database>, projectId: string, question: string, limit = 8): Promise<Hit[]> {
  const q = consultaBusca(question);
  if (!q) return [];
  const { data, error } = await sb.rpc("cerebro_buscar", { _project: projectId, _q: q, _limit: limit });
  if (error) throw new Error("Não consegui buscar no índice agora.");
  return (data ?? []) as Hit[];
}

export const askProjectBrain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid(), question: z.string().trim().min(2).max(1000) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, data.projectId);
    const { askPrivate, logTool } = await import("./project-brain.server");
    const hits = await search(context.supabase, data.projectId, data.question);
    const citations = hits.map((h) => ({ path: h.path, lineStart: h.line_start, lineEnd: h.line_end }));
    const suspicious = hits.map((h) => ({ path: h.path, excerpt: detectarInstrucaoSuspeita(h.content) })).filter((s): s is { path: string; excerpt: string } => !!s.excerpt);
    if (!hits.length) {
      await logTool(data.projectId, context.userId, "repo_buscar", data.question, "não encontrei no repositório");
      return { answer: "Não encontrei no repositório.", provider: null, citations, suspicious, unavailable: false };
    }
    const out = await askPrivate(hits, data.question);
    await logTool(data.projectId, context.userId, "repo_perguntar", data.question, out.error ?? `respondido por ${out.provider}; ${hits.length} trechos`, !out.error);
    return { answer: out.text ?? out.error!, provider: out.provider, citations, suspicious, unavailable: !!out.error };
  });

export const readRepoFile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid(), path: z.string().trim().min(1).max(400) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, data.projectId);
    const { data: rows, error } = await context.supabase.from("cerebro_trechos").select("chunk_no, line_start, line_end, content").eq("project_id", data.projectId).eq("path", data.path).order("chunk_no").limit(200);
    if (error) throw new Error("Não consegui ler o índice.");
    const { logTool } = await import("./project-brain.server");
    await logTool(data.projectId, context.userId, "repo_ler_arquivo", data.path, rows?.length ? `${rows.length} trechos` : "não encontrado");
    return { found: !!rows?.length, chunks: rows ?? [] };
  });

/** Commits recentes, issues abertas, mapa do PROGRESS.md e aviso de PROGRESS desatualizado — leitura direta do GitHub. */
export const getBrainOverview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ProjectInput.parse(d))
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, data.projectId);
    const { loadConnection, github, logTool } = await import("./project-brain.server");
    const loaded = await loadConnection(data.projectId);
    if (!loaded) return { connected: false as const };
    const { conn, token } = loaded;
    const since = new Date(Date.now() - 24 * 3600_000).toISOString();
    const [commits, progressCommit, progressFile, issues] = await Promise.all([
      github(token, `repos/${conn.repository}/commits?since=${since}&per_page=30`),
      github(token, `repos/${conn.repository}/commits?path=PROGRESS.md&per_page=1`),
      github(token, `repos/${conn.repository}/contents/PROGRESS.md`, { headers: { Accept: "application/vnd.github.raw" } }),
      github(token, `repos/${conn.repository}/issues?state=open&per_page=15`),
    ]);
    type C = { sha: string; commit: { message: string; author?: { date?: string } } };
    const list = commits.status === 200 ? (commits.body as C[]) : [];
    const recent = list.map((c) => ({ sha: c.sha.slice(0, 7), message: redigir(c.commit.message.split("\n")[0] ?? "").text.slice(0, 160), date: c.commit.author?.date ?? null }));
    const lastProgress = progressCommit.status === 200 ? (progressCommit.body as C[])[0] : undefined;
    const latest = await github(token, `repos/${conn.repository}/commits?per_page=1`);
    const latestCommit = latest.status === 200 ? (latest.body as C[])[0] : undefined;
    const progressStale = !!(latestCommit && lastProgress && latestCommit.sha !== lastProgress.sha && (latestCommit.commit.author?.date ?? "") > (lastProgress.commit.author?.date ?? ""));
    const map: ModuleRow[] = progressFile.status === 200 && typeof progressFile.body === "string" ? mapaDoProgresso(redigir(progressFile.body).text) : [];
    type I = { number: number; title: string; html_url: string; pull_request?: unknown };
    const openIssues = issues.status === 200 ? (issues.body as I[]).filter((i) => !i.pull_request).map((i) => ({ number: i.number, title: redigir(i.title).text.slice(0, 160), url: i.html_url })) : [];
    await logTool(data.projectId, context.userId, "repo_resumir_mudancas", `desde ${since}`, `${recent.length} commits, ${openIssues.length} issues`);
    return {
      connected: true as const, recent, commitsOk: commits.status === 200, progressStale,
      progressUpdatedAt: lastProgress?.commit.author?.date ?? null, latestCommitAt: latestCommit?.commit.author?.date ?? null,
      map, mapOk: progressFile.status === 200, openIssues, issuesOk: issues.status === 200,
    };
  });

export const generateBriefing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid(), kind: z.enum(["correcao", "nova_funcao", "auditoria"]), objetivo: z.string().trim().min(5).max(800) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, data.projectId);
    const hits = await search(context.supabase, data.projectId, data.objetivo, 10);
    const seen = new Set<string>();
    const arquivos = hits.filter((h) => !seen.has(h.path) && seen.add(h.path)).slice(0, 8).map((h) => ({ path: h.path, lineStart: h.line_start, lineEnd: h.line_end }));
    const { data: idx } = await context.supabase.from("cerebro_indice").select("last_commit_sha").eq("project_id", data.projectId).maybeSingle();
    const { logTool } = await import("./project-brain.server");
    await logTool(data.projectId, context.userId, "gerar_briefing", `${data.kind}: ${data.objetivo}`, `${arquivos.length} arquivos citados`);
    return { text: montarBriefing({ kind: data.kind, objetivo: redigir(data.objetivo).text, arquivos, commit: idx?.last_commit_sha ?? null }) };
  });

/** Nível 2 apenas. O texto exato foi mostrado no cartão de confirmação e volta aqui com confirmed=true. */
export const createRepoIssue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({
    projectId: z.string().uuid(), confirmed: z.literal(true),
    title: z.string().trim().min(3).max(200), body: z.string().trim().max(20_000), number: z.number().int().positive().optional(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, data.projectId);
    const { loadConnection, github, logTool } = await import("./project-brain.server");
    const loaded = await loadConnection(data.projectId);
    if (!loaded) throw new Error("Sem chave do GitHub.");
    if (loaded.conn.level !== 2) throw new Error("Anotar tarefas exige o Nível 2.");
    const body = redigir(data.body).text;
    const res = data.number
      ? await github(loaded.token, `repos/${loaded.conn.repository}/issues/${data.number}/comments`, { method: "POST", body: JSON.stringify({ body }), headers: { "Content-Type": "application/json" } })
      : await github(loaded.token, `repos/${loaded.conn.repository}/issues`, { method: "POST", body: JSON.stringify({ title: redigir(data.title).text, body }), headers: { "Content-Type": "application/json" } });
    const ok = res.status === 201;
    await logTool(data.projectId, context.userId, data.number ? "repo_issue_comentar" : "repo_issue_criar", data.number ? `#${data.number}` : data.title, ok ? "criado" : `GitHub ${res.status}`, ok);
    if (!ok) throw new Error(res.status === 403 ? "O GitHub recusou: a chave não tem permissão de escrita em Issues." : `O GitHub respondeu ${res.status}.`);
    return { url: (res.body as { html_url?: string }).html_url ?? null };
  });
