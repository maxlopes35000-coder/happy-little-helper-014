/**
 * Cérebro do Projeto (A8) — tudo que fala com o GitHub ou guarda a chave roda só aqui, no servidor.
 * A chave fica cifrada numa tabela sem acesso de usuário; nunca volta para o navegador, log ou IA.
 */
import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";
import { decryptSecret, encryptSecret } from "@/services/integration-accounts.server";
import {
  cortarEmTrechos, detectarInstrucaoSuspeita, interpretarProvaEscrita, parseTokenExpiration, planejarIndexacao,
  redigir, repoChatInstructions, type TreeEntry,
} from "@/services/project-brain";

const API = "https://api.github.com";
const db = supabaseAdmin;

export type GithubCall = { status: number; headers: Headers; body: unknown };

export async function github(token: string, path: string, init: RequestInit & { etag?: string | null } = {}): Promise<GithubCall> {
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (!headers.has("Accept")) headers.set("Accept", "application/vnd.github+json");
  headers.set("X-GitHub-Api-Version", "2022-11-28");
  headers.set("User-Agent", "ninja-promax-cerebro");
  if (init.etag) headers.set("If-None-Match", init.etag);
  const res = await fetch(`${API}/${path.replace(/^\//, "")}`, { ...init, headers, signal: AbortSignal.timeout(15_000) });
  const text = await res.text();
  let body: unknown = text;
  try { body = text ? JSON.parse(text) : null; } catch { /* corpo em texto */ }
  return { status: res.status, headers: res.headers, body };
}

function rateFrom(h: Headers) {
  const limit = Number(h.get("x-ratelimit-limit"));
  const remaining = Number(h.get("x-ratelimit-remaining"));
  const reset = Number(h.get("x-ratelimit-reset"));
  if (!Number.isFinite(limit) || !h.get("x-ratelimit-limit")) return {};
  return { rate_limit: limit, rate_remaining: remaining, rate_reset_at: Number.isFinite(reset) ? new Date(reset * 1000).toISOString() : null };
}

export async function logTool(projectId: string, userId: string | null, tool: string, input: string, result: string, ok = true) {
  await db.from("ia_ferramentas_log").insert({
    project_id: projectId, user_id: userId, tool,
    input_summary: redigir(input).text.slice(0, 300), result: redigir(result).text.slice(0, 300), ok,
  });
}

export async function loadConnection(projectId: string) {
  const [{ data: conn }, { data: secret }] = await Promise.all([
    db.from("github_brain_connections").select("*").eq("project_id", projectId).maybeSingle(),
    db.from("github_brain_secrets").select("token_ciphertext").eq("project_id", projectId).maybeSingle(),
  ]);
  if (!conn || conn.status === "revoked" || !secret) return null;
  return { conn, token: decryptSecret(secret.token_ciphertext) };
}

export async function saveToken(input: { projectId: string; userId: string; repository: string; level: 1 | 2; token: string }) {
  const { error } = await db.from("github_brain_connections").upsert({
    project_id: input.projectId, repository: input.repository, level: input.level, status: "saved",
    created_by: input.userId, updated_at: new Date().toISOString(), last_test: {}, expires_at: null,
  }, { onConflict: "project_id" });
  if (error) throw new Error("save_connection_failed");
  const { error: secretError } = await db.from("github_brain_secrets").upsert({ project_id: input.projectId, token_ciphertext: encryptSecret(input.token), updated_at: new Date().toISOString() }, { onConflict: "project_id" });
  if (secretError) throw new Error("save_secret_failed");
  // Sucesso só depois de gravar e reler.
  const { data } = await db.from("github_brain_secrets").select("project_id").eq("project_id", input.projectId).maybeSingle();
  if (!data) throw new Error("save_secret_not_confirmed");
  await logTool(input.projectId, input.userId, "conexao_salvar", `repo=${input.repository} nivel=${input.level}`, "chave guardada cifrada");
}

export type TestResult = {
  ok: boolean; message: string; repository?: string; private?: boolean; defaultBranch?: string;
  permissions?: Record<string, boolean> | undefined; expiresAt?: string | null; writeProof?: { status: number; verdict: string };
  rate?: { limit?: number | undefined; remaining?: number | undefined };
};

async function diagnoseRepoAccess(token: string, wanted: string): Promise<{ message: string; fixedRepository?: string }> {
  const [user, repos] = await Promise.all([
    github(token, "user"),
    github(token, "user/repos?per_page=100&sort=updated&affiliation=owner,collaborator,organization_member"),
  ]);
  const login = user.status === 200 ? (user.body as { login?: string }).login ?? null : null;
  const list = repos.status === 200 && Array.isArray(repos.body) ? (repos.body as { full_name: string; name: string }[]) : [];
  const wantedName = wanted.split("/").pop()?.toLowerCase() ?? "";
  const match = list.find((r) => r.full_name.toLowerCase() === wanted.toLowerCase()) ?? list.find((r) => r.name.toLowerCase() === wantedName);
  if (match && match.full_name !== wanted) return { message: "", fixedRepository: match.full_name };
  const who = login ? `Esta chave é da conta "${login}"` : "Esta chave";
  if (list.length === 0) {
    return { message: `${who}${login ? " e" : ""} não enxerga nenhum repositório. No GitHub, edite a chave: em "Repository access" escolha "Only select repositories" e marque ${wanted.split("/").pop()}; em Permissions, Contents: Read-only.` };
  }
  const names = list.slice(0, 5).map((r) => r.full_name).join(", ");
  const owner = wanted.split("/")[0];
  const ownerHint = login && owner && login.toLowerCase() !== owner.toLowerCase() ? ` A chave precisa ser criada logada na conta "${owner}".` : "";
  return { message: `${who} enxerga ${list.length} repositório(s) (${names}${list.length > 5 ? ", …" : ""}), mas não ${wanted}.${ownerHint} Edite a chave no GitHub e marque esse repositório.` };
}

export async function testConnection(projectId: string, userId: string): Promise<TestResult> {
  const loaded = await loadConnection(projectId);
  if (!loaded) return { ok: false, message: "Nenhuma chave do GitHub guardada para este projeto." };
  const { conn, token } = loaded;
  const repo = await github(token, `repos/${conn.repository}`);
  const now = new Date().toISOString();
  if (repo.status === 404) {
    // Diagnóstico: de qual conta é a chave e quais repositórios ela enxerga (nomes não são segredo).
    const diag = await diagnoseRepoAccess(token, conn.repository);
    if (diag.fixedRepository) {
      await db.from("github_brain_connections").update({ repository: diag.fixedRepository, updated_at: now }).eq("project_id", projectId);
      await logTool(projectId, userId, "conexao_corrigir_nome", `${conn.repository} -> ${diag.fixedRepository}`, "nome do repositório ajustado ao que a chave enxerga");
      return testConnection(projectId, userId);
    }
    const message = diag.message;
    await db.from("github_brain_connections").update({ status: "failed", last_test_at: now, last_test: { ok: false, message } as Json, updated_at: now }).eq("project_id", projectId);
    await logTool(projectId, userId, "conexao_testar", conn.repository, message, false);
    return { ok: false, message };
  }
  if (repo.status !== 200) {
    const message = repo.status === 401 ? "O GitHub recusou a chave (inválida ou vencida)." : repo.status === 404 ? "O GitHub não mostrou este repositório para esta chave. Confira o nome e se o repositório foi escolhido na chave." : `O GitHub respondeu ${repo.status}.`;
    await db.from("github_brain_connections").update({ status: "failed", last_test_at: now, last_test: { ok: false, message } as Json, updated_at: now }).eq("project_id", projectId);
    await logTool(projectId, userId, "conexao_testar", conn.repository, message, false);
    return { ok: false, message };
  }
  const body = repo.body as { full_name: string; private: boolean; default_branch: string; permissions?: Record<string, boolean> };
  const expiresAt = parseTokenExpiration(repo.headers.get("github-authentication-token-expiration"));
  // Prova de escrita sem criar nada: corpo vazio → 403 (sem permissão) ou 422 (título obrigatório).
  const probe = await github(token, `repos/${conn.repository}/issues`, { method: "POST", body: "{}", headers: { "Content-Type": "application/json" } });
  const verdict = interpretarProvaEscrita(probe.status);
  const levelOk = conn.level === 1 ? verdict === "recusado" : verdict === "permitido";
  const message = levelOk
    ? conn.level === 1 ? "Conectado: leitura. O GitHub RECUSOU criar issue (prova do Nível 1)." : "Conectado: leitura + anotar tarefas (Nível 2)."
    : conn.level === 1 ? "Atenção: esta chave consegue criar issues. Para o Nível 1, troque Issues para Read-only." : "Esta chave não consegue criar issues. Para o Nível 2, troque Issues para Read and write.";
  const result: TestResult = {
    ok: true, message, repository: body.full_name, private: body.private, defaultBranch: body.default_branch,
    permissions: body.permissions, expiresAt, writeProof: { status: probe.status, verdict },
    rate: { limit: Number(repo.headers.get("x-ratelimit-limit")) || undefined, remaining: Number(repo.headers.get("x-ratelimit-remaining")) || undefined },
  };
  await db.from("github_brain_connections").update({
    status: "connected", default_branch: body.default_branch, expires_at: expiresAt, last_test_at: now,
    last_test: { ...result, levelOk } as unknown as Json, updated_at: now, ...rateFrom(probe.headers),
  }).eq("project_id", projectId);
  await logTool(projectId, userId, "conexao_testar", conn.repository, `${message} prova=${probe.status}`);
  return result;
}

export async function revoke(projectId: string, userId: string) {
  await db.from("github_brain_secrets").delete().eq("project_id", projectId);
  const { data } = await db.from("github_brain_secrets").select("project_id").eq("project_id", projectId).maybeSingle();
  if (data) throw new Error("revoke_not_confirmed");
  await db.from("github_brain_connections").update({ status: "revoked", updated_at: new Date().toISOString() }).eq("project_id", projectId);
  await logTool(projectId, userId, "conexao_revogar", "", "chave apagada do cofre");
}

type IndexRun = { ok: boolean; message: string; fetched: number; deleted: number; pending: number; unchanged?: boolean };

/** Indexação incremental: baixa só arquivos cujo SHA mudou, no máximo FILES_PER_RUN por chamada. */
export async function runIndex(projectId: string, userId: string | null): Promise<IndexRun> {
  const loaded = await loadConnection(projectId);
  if (!loaded) return { ok: false, message: "Sem chave do GitHub.", fetched: 0, deleted: 0, pending: 0 };
  const { conn, token } = loaded;
  const { data: idx } = await db.from("cerebro_indice").select("*").eq("project_id", projectId).maybeSingle();
  if (idx?.status === "running" && idx.started_at && Date.now() - new Date(idx.started_at).getTime() < 5 * 60_000) {
    return { ok: false, message: "Já existe uma leitura em andamento.", fetched: 0, deleted: 0, pending: idx.files_pending };
  }
  const startedAt = new Date().toISOString();
  await db.from("cerebro_indice").upsert({ project_id: projectId, status: "running", started_at: startedAt, error: null, updated_at: startedAt }, { onConflict: "project_id" });
  const fail = async (message: string) => {
    await db.from("cerebro_indice").update({ status: "error", error: message, updated_at: new Date().toISOString() }).eq("project_id", projectId);
    await logTool(projectId, userId, "github_indexar", conn.repository, message, false);
    return { ok: false, message, fetched: 0, deleted: 0, pending: idx?.files_pending ?? 0 };
  };
  try {
    const branch = conn.default_branch || "main";
    const head = await github(token, `repos/${conn.repository}/commits/${encodeURIComponent(branch)}`, { headers: { Accept: "application/vnd.github.sha" }, etag: idx?.files_pending ? null : (idx?.tree_etag ?? null) });
    if (head.status === 304 && idx?.last_commit_sha) {
      await db.from("cerebro_indice").update({ status: "ok", indexed_at: new Date().toISOString(), last_run_files: 0, last_run_deleted: 0, updated_at: new Date().toISOString() }).eq("project_id", projectId);
      await logTool(projectId, userId, "github_indexar", conn.repository, "sem mudanças (304, não gasta cota)");
      return { ok: true, message: "Nada mudou desde a última leitura.", fetched: 0, deleted: 0, pending: 0, unchanged: true };
    }
    if (head.status !== 200) return fail(`O GitHub respondeu ${head.status} ao ler o último commit.`);
    const sha = String(head.body).trim();
    const tree = await github(token, `repos/${conn.repository}/git/trees/${sha}?recursive=1`);
    if (tree.status !== 200) return fail(`O GitHub respondeu ${tree.status} ao ler a lista de arquivos.`);
    const entries = ((tree.body as { tree?: TreeEntry[] }).tree ?? []);

    const indexed = new Map<string, string>();
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from("cerebro_trechos").select("path, file_sha").eq("project_id", projectId).eq("chunk_no", 0).range(from, from + 999);
      if (error) return fail("Não consegui ler o índice atual.");
      for (const r of data ?? []) indexed.set(r.path, r.file_sha);
      if (!data || data.length < 1000) break;
    }
    const plan = planejarIndexacao(entries, indexed);
    const ignored = [...plan.ignored];
    const prevSuspicious = (Array.isArray(idx?.suspicious) ? idx!.suspicious : []) as Array<{ path: string; excerpt: string }>;
    const touched = new Set([...plan.toFetch.map((e) => e.path), ...plan.toDelete]);
    const suspicious = prevSuspicious.filter((s) => !touched.has(s.path));
    const rows: Array<{ project_id: string; path: string; file_sha: string; chunk_no: number; line_start: number; line_end: number; content: string }> = [];
    const done: string[] = [];
    let redactions = 0;

    const blobs = await Promise.all(plan.toFetch.map((e) => github(token, `repos/${conn.repository}/git/blobs/${e.sha}`).then((r) => ({ e, r }))));
    for (const { e, r } of blobs) {
      if (r.status !== 200) continue;
      const b = r.body as { content?: string; encoding?: string };
      const raw = b.encoding === "base64" ? Buffer.from(b.content ?? "", "base64").toString("utf8") : String(b.content ?? "");
      done.push(e.path);
      if (raw.includes("\u0000")) { ignored.push({ path: e.path, reason: "binario" }); continue; }
      const red = redigir(raw);
      redactions += red.count;
      const sus = detectarInstrucaoSuspeita(red.text);
      if (sus) suspicious.push({ path: e.path, excerpt: sus.slice(0, 200) });
      for (const c of cortarEmTrechos(red.text)) rows.push({ project_id: projectId, path: e.path, file_sha: e.sha, chunk_no: c.chunkNo, line_start: c.lineStart, line_end: c.lineEnd, content: c.content });
    }
    const replace = [...done, ...plan.toDelete];
    for (let i = 0; i < replace.length; i += 100) {
      const { error } = await db.from("cerebro_trechos").delete().eq("project_id", projectId).in("path", replace.slice(i, i + 100));
      if (error) return fail("Não consegui atualizar o índice.");
    }
    for (let i = 0; i < rows.length; i += 400) {
      const { error } = await db.from("cerebro_trechos").insert(rows.slice(i, i + 400));
      if (error) return fail("Não consegui gravar os trechos.");
    }
    const failedFetches = plan.toFetch.length - done.length;
    const pending = plan.pending + failedFetches;
    const { count } = await db.from("cerebro_trechos").select("id", { count: "exact", head: true }).eq("project_id", projectId);
    const now = new Date().toISOString();
    await db.from("cerebro_indice").update({
      status: pending ? "partial" : "ok", last_commit_sha: sha, tree_etag: pending ? null : head.headers.get("etag"),
      files_total: plan.readable, files_indexed: plan.readable - pending, files_pending: pending, chunks: count ?? 0,
      last_run_files: done.length, last_run_deleted: plan.toDelete.length,
      ignored: ignored.slice(0, 400) as unknown as Json, suspicious: suspicious.slice(0, 100) as unknown as Json,
      indexed_at: now, error: null, updated_at: now,
    }).eq("project_id", projectId);
    await db.from("github_brain_connections").update({ ...rateFrom(tree.headers), updated_at: now }).eq("project_id", projectId);
    await logTool(projectId, userId, "github_indexar", `${conn.repository}@${sha.slice(0, 7)}`, `lidos=${done.length} apagados=${plan.toDelete.length} faltam=${pending} redigidos=${redactions}`);
    return { ok: true, message: pending ? `Li ${done.length} arquivos; faltam ${pending}.` : `Índice em dia (${done.length} arquivos lidos agora).`, fetched: done.length, deleted: plan.toDelete.length, pending };
  } catch (error) {
    return fail(error instanceof Error && error.name === "TimeoutError" ? "O GitHub demorou demais para responder." : "Falha inesperada ao ler o repositório.");
  }
}

/** Provedores que não treinam com os dados: Groq e Cloudflare. Nenhum outro recebe código. */
export function privateProviders() {
  const list: Array<{ id: "groq" | "cloudflare"; label: string; make: () => ReturnType<ReturnType<typeof createOpenAI>["chat"]> }> = [];
  const groq = process.env.GROQ_API_KEY?.trim();
  if (groq) list.push({ id: "groq", label: "Groq", make: () => createOpenAI({ baseURL: "https://api.groq.com/openai/v1", apiKey: groq, name: "groq" }).chat(process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b") });
  const cfAccount = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const cfToken = process.env.CLOUDFLARE_API_TOKEN?.trim();
  if (cfAccount && cfToken) list.push({ id: "cloudflare", label: "Cloudflare", make: () => createOpenAI({ baseURL: `https://api.cloudflare.com/client/v4/accounts/${cfAccount}/ai/v1`, apiKey: cfToken, name: "cloudflare" }).chat(process.env.CLOUDFLARE_AI_MODEL?.trim() || "@cf/meta/llama-3.3-70b-instruct-fp8-fast") });
  return list;
}

export async function askPrivate(trechos: Array<{ path: string; line_start: number; line_end: number; content: string }>, question: string) {
  const providers = privateProviders();
  if (!providers.length) return { text: null, provider: null, error: "indisponível agora: nenhum provedor privado (Groq ou Cloudflare) está ligado." };
  const system = repoChatInstructions(trechos.map((t) => ({ ...t, content: redigir(t.content).text })));
  for (const p of providers) {
    try {
      const out = await generateText({ model: p.make(), system, prompt: redigir(question).text, maxRetries: 0, abortSignal: AbortSignal.timeout(25_000) });
      const text = out.text.trim();
      if (text) return { text: redigir(text).text, provider: p.label, error: null };
    } catch (error) {
      console.error(`[cerebro] ${p.id} failed`, error instanceof Error ? error.message.slice(0, 200) : "unknown");
    }
  }
  return { text: null, provider: null, error: "indisponível agora: os provedores privados não responderam." };
}
