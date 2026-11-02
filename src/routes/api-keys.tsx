import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Check, Clipboard, KeyRound, Trash2, X } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { useCurrentProject } from "@/lib/ninja-data";
import { supabase } from "@/integrations/supabase/client";
import { formatDateLocalized, formatDateTimeLocalized } from "@/i18n/runtime";
import { createProjectApiKey, listProjectApiKeys, revokeProjectApiKey, type NinjaApiKeyRow } from "@/lib/ninja-api-keys";
import type { ApiScope } from "@/services/ninja-public-api-contract";

const TITLE = "Chaves de API — NINJA PROMAX";
const DESCRIPTION = "Crie chaves para outros sistemas enviarem eventos ou lerem dados do seu projeto, com permissões mínimas e cancelamento na hora.";

export const Route = createFileRoute("/api-keys")({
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
  component: ApiKeysPage,
});

const SCOPES: { value: ApiScope; label: string }[] = [
  { value: "events:write", label: "Enviar eventos (visitas, contatos, compras)" },
  { value: "metrics:read", label: "Ler resumo de métricas" },
  { value: "orders:read", label: "Ler pedidos" },
  { value: "products:read", label: "Ler produtos" },
  { value: "campaigns:read", label: "Ler campanhas" },
];
const SCOPE_LABEL = Object.fromEntries(SCOPES.map((s) => [s.value, s.label])) as Record<string, string>;

type KeyState = "ativa" | "expirada" | "cancelada";
function keyState(r: NinjaApiKeyRow, now = Date.now()): KeyState {
  if (r.revoked_at) return "cancelada";
  if (r.expires_at && Date.parse(r.expires_at) <= now) return "expirada";
  return "ativa";
}
const STATE_TONE: Record<KeyState, string> = { ativa: "border-emerald-400/30 text-emerald-300", expirada: "border-orange-400/30 text-orange-200", cancelada: "border-white/10 text-slate-400" };

function ApiKeysPage() {
  const qc = useQueryClient();
  const { data: project, isLoading: projectLoading } = useCurrentProject();
  const projectId = project?.projectId;
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState<ApiScope[]>(["events:write"]);
  const [expires, setExpires] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const keys = useQuery({ enabled: Boolean(projectId), queryKey: ["api-keys", projectId], queryFn: () => listProjectApiKeys(projectId!) });
  const calls = useQuery({
    enabled: Boolean(projectId),
    queryKey: ["api-keys", projectId, "calls"],
    queryFn: async () => {
      const { data, error } = await supabase.from("ninja_api_audit").select("id,api_key_id,method,resource,response_status,occurred_at").eq("project_id", projectId!).order("occurred_at", { ascending: false }).limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId) return;
    if (!name.trim()) { setFormError("Dê um nome para lembrar onde a chave é usada."); return; }
    if (!scopes.length) { setFormError("Escolha pelo menos uma permissão."); return; }
    if (expires && Date.parse(`${expires}T23:59:59`) <= Date.now()) { setFormError("A data de validade precisa ser no futuro."); return; }
    setBusy(true); setFormError(null);
    try {
      const r = await createProjectApiKey({ projectId, name, scopes, expiresAt: expires ? new Date(`${expires}T23:59:59`).toISOString() : null });
      setNewKey(r.key); setCopied(false); setName(""); setExpires("");
      await qc.invalidateQueries({ queryKey: ["api-keys", projectId] });
    } catch (err) {
      const msg = (err as { message?: string; code?: string })?.message ?? "";
      setFormError(msg.includes("row-level security") || (err as { code?: string })?.code === "42501" ? "Seu acesso é só de leitura: Leitores não criam chaves." : "Não foi possível criar a chave.");
    } finally { setBusy(false); }
  };

  const revoke = async (id: string) => {
    if (!projectId || !window.confirm("Cancelar esta chave? O sistema que usa ela para de funcionar na hora. Não dá para desfazer.")) return;
    try { await revokeProjectApiKey(projectId, id); toast.success("Chave cancelada."); await qc.invalidateQueries({ queryKey: ["api-keys", projectId] }); }
    catch { toast.error("Não foi possível cancelar a chave."); }
  };

  const keyName = new Map((keys.data ?? []).map((k) => [k.id, k.name]));
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <AppShell>
      <main className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="INTEGRAÇÕES // CHAVES DE API" title="Chaves de API" description="Para outro sistema conversar com o seu projeto. A chave completa aparece uma única vez; guardamos só um resumo seguro (impossível de reverter)." />
        {projectLoading ? <p className="text-sm text-slate-500">Carregando…</p> : !projectId ? (
          <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Entre na sua conta e selecione um projeto. <Link to="/auth" className="text-red-300 underline">Entrar</Link></p>
        ) : (
          <div className="grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
            <div className="space-y-5">
              {newKey ? (
                <section className="rounded-2xl border border-emerald-400/25 bg-emerald-400/5 p-5" aria-label="Chave criada">
                  <div className="flex items-start justify-between gap-2"><p className="text-sm font-semibold text-emerald-200">Copie agora: esta chave não aparece de novo</p><button type="button" onClick={() => setNewKey(null)} aria-label="Fechar"><X size={14} className="text-slate-400" /></button></div>
                  <p className="mt-2 break-all font-mono text-xs text-emerald-100">{newKey}</p>
                  <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(newKey); setCopied(true); } catch { toast.error("Selecione a chave e copie manualmente."); } }} className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/30 px-3 py-1.5 text-xs text-emerald-200">{copied ? <Check size={12} /> : <Clipboard size={12} />}{copied ? "Copiada" : "Copiar chave"}</button>
                </section>
              ) : null}

              <section className="rounded-2xl border border-white/8 bg-black/25 p-5" aria-label="Chaves do projeto">
                <h2 className="text-base font-semibold text-white">Chaves deste projeto</h2>
                {keys.isError ? <p role="alert" className="mt-3 text-sm text-red-300">Não foi possível ler as chaves (Leitores não veem chaves).</p> : null}
                {keys.isLoading ? <p className="mt-3 text-sm text-slate-500">Carregando…</p> : null}
                {keys.data && !keys.data.length ? <p className="mt-3 text-sm text-slate-400">Nenhuma chave criada.</p> : null}
                <ul className="mt-3 space-y-2">
                  {(keys.data ?? []).map((k) => {
                    const st = keyState(k);
                    return (
                      <li key={k.id} className="rounded-xl border border-white/6 bg-white/[.02] p-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0"><p className="truncate text-sm text-white">{k.name}</p><code className="text-[11px] text-slate-400">{k.key_prefix}••••••••</code></div>
                          <div className="flex items-center gap-2">
                            <span className={`rounded-full border px-2 py-0.5 text-[10px] ${STATE_TONE[st]}`}>{st === "ativa" ? "Ativa" : st === "expirada" ? "Expirada" : "Cancelada"}</span>
                            {st === "ativa" ? <button type="button" onClick={() => void revoke(k.id)} className="inline-flex items-center gap-1 text-xs text-red-300 hover:text-red-200"><Trash2 size={12} />Cancelar</button> : null}
                          </div>
                        </div>
                        <p className="mt-2 text-[11px] text-slate-400">{k.scopes.map((s) => SCOPE_LABEL[s] ?? s).join(" · ")}</p>
                        <p className="mt-1 text-[10px] text-slate-500">Criada em {formatDateLocalized(k.created_at)} · {k.last_used_at ? `último uso ${formatDateTimeLocalized(k.last_used_at)}` : "nunca usada"} · {k.expires_at ? `vale até ${formatDateLocalized(k.expires_at)}` : "sem data de validade"}</p>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section className="rounded-2xl border border-white/8 bg-black/25 p-5" aria-label="Últimos usos">
                <h2 className="text-base font-semibold text-white">Últimos usos da API</h2>
                {calls.isError ? <p role="alert" className="mt-3 text-sm text-red-300">Não foi possível ler os usos (não verificado).</p> : null}
                {calls.data && !calls.data.length ? <p className="mt-3 text-sm text-slate-400">Nenhum uso registrado.</p> : null}
                <ul className="mt-3 space-y-1 text-xs">
                  {(calls.data ?? []).map((c) => (
                    <li key={c.id} className="flex flex-wrap justify-between gap-2 border-t border-white/5 py-1.5 text-slate-300">
                      <span>{formatDateTimeLocalized(c.occurred_at)} · {c.method} /{c.resource} · {c.api_key_id ? keyName.get(c.api_key_id) ?? "chave apagada" : "—"}</span>
                      <span className={c.response_status < 300 ? "text-emerald-300" : c.response_status < 500 ? "text-orange-300" : "text-red-300"}>{c.response_status}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <aside className="space-y-5">
              <form onSubmit={create} noValidate className="space-y-3 rounded-2xl border border-white/8 bg-black/25 p-5" aria-label="Nova chave">
                <h2 className="flex items-center gap-2 text-base font-semibold text-white"><KeyRound size={16} className="text-red-300" />Nova chave</h2>
                <label className="block text-xs text-slate-300">Nome (onde vai usar)<input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Ex.: site da loja" className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-red-400/50" /></label>
                <fieldset><legend className="text-xs text-slate-300">Permissões (marque só o necessário)</legend>
                  <div className="mt-1 space-y-1">{SCOPES.map((s) => { const on = scopes.includes(s.value); return (
                    <label key={s.value} className={`flex cursor-pointer items-center gap-2 rounded-md border px-2 py-1.5 text-xs ${on ? "border-red-400/40 bg-red-500/5 text-white" : "border-white/10 text-slate-300"}`}><input type="checkbox" checked={on} onChange={() => setScopes(on ? scopes.filter((x) => x !== s.value) : [...scopes, s.value])} />{s.label}</label>
                  ); })}</div>
                </fieldset>
                <label className="block text-xs text-slate-300">Válida até (opcional)<input type="date" value={expires} onChange={(e) => setExpires(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white" /></label>
                {formError ? <p role="alert" className="text-xs text-red-300">{formError}</p> : null}
                <button type="submit" disabled={busy} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-60">{busy ? "Criando…" : "Criar chave"}</button>
              </form>
              <section className="rounded-2xl border border-white/8 bg-black/25 p-5 text-xs text-slate-400" aria-label="Como usar">
                <h2 className="text-sm font-semibold text-white">Como usar</h2>
                <p className="mt-2">Envie a chave no cabeçalho <code className="text-slate-200">Authorization: Bearer SUA_CHAVE</code>.</p>
                <pre className="mt-2 overflow-x-auto rounded-lg bg-black/40 p-3 text-[10px] text-slate-300">{`curl "${origin}/api/v1/products?projectId=${projectId}" \\\n  -H "Authorization: Bearer SUA_CHAVE"`}</pre>
                <p className="mt-2">Cada uso fica registrado aqui ao lado. Até 120 chamadas por minuto por chave.</p>
              </section>
            </aside>
          </div>
        )}
      </main>
    </AppShell>
  );
}
