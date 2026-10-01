import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, Clipboard, KeyRound, Plus, RefreshCcw, ShieldCheck, Trash2, X } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { useCurrentProject } from "@/lib/ninja-data";
import { createProjectApiKey, listProjectApiKeys, revokeProjectApiKey, type NinjaApiKeyRow } from "@/lib/ninja-api-keys";
import type { ApiScope } from "@/services/ninja-public-api-contract";

export const Route = createFileRoute("/api-keys")({ component: ApiKeysPage });

const SCOPES: Array<{ value: ApiScope; label: string }> = [
  { value: "events:write", label: "events:write — enviar tracking" },
  { value: "metrics:read", label: "metrics:read — ler métricas" },
  { value: "campaigns:read", label: "campaigns:read — ler campanhas" },
  { value: "orders:read", label: "orders:read — ler pedidos" },
  { value: "attribution:read", label: "attribution:read — ler atribuição" },
  { value: "products:read", label: "products:read — ler produtos" },
];

const CONTINUITY_HANDOFF = `Continue o projeto NINJA PROMAX a partir do contexto já construído. Priorize continuidade segura, preserve a stack TanStack Start + React + TypeScript + Tailwind, não reescreva arquivos-base e faça somente alterações necessárias. O projeto possui módulos de API pública, gerenciamento de chaves, campanhas, integrações de anúncios, tracking, vendas e analytics. Antes de alterar qualquer fluxo, leia os arquivos relevantes e mantenha o sistema compilando.`;

function ApiKeysPage() {
  const project = useCurrentProject();
  const projectId = project.data?.projectId;
  const [rows, setRows] = useState<NinjaApiKeyRow[]>([]);
  const [name, setName] = useState("NINJA Integration");
  const [selectedScopes, setSelectedScopes] = useState<ApiScope[]>(["events:write", "metrics:read"]);
  const [expiresAt, setExpiresAt] = useState("");
  const [loading, setLoading] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [continuityCopied, setContinuityCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    try { setRows(await listProjectApiKeys(projectId)); }
    catch { setError("Não foi possível carregar as credenciais deste projeto."); }
    finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, [projectId]);

  const create = async () => {
    if (!projectId || !name.trim() || !selectedScopes.length) return;
    setLoading(true); setError(null); setNewKey(null);
    try {
      const result = await createProjectApiKey({
        projectId,
        name,
        scopes: selectedScopes,
        expiresAt: expiresAt ? new Date(`${expiresAt}T23:59:59`).toISOString() : null,
      });
      setNewKey(result.key); setCopied(false); setShowCreate(false); setName("NINJA Integration"); setExpiresAt(""); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível criar a chave de API."); }
    finally { setLoading(false); }
  };

  const revoke = async (id: string) => {
    if (!projectId || !window.confirm("Revogar esta chave de API? Esta ação não pode ser desfeita.")) return;
    setLoading(true); setError(null);
    try { await revokeProjectApiKey(projectId, id); await load(); }
    catch { setError("Não foi possível revogar a chave de API."); }
    finally { setLoading(false); }
  };

  const copy = async () => { if (!newKey) return; await navigator.clipboard.writeText(newKey); setCopied(true); };

  const copyContinuityHandoff = async () => {
    await navigator.clipboard.writeText(CONTINUITY_HANDOFF);
    setContinuityCopied(true);
    window.setTimeout(() => setContinuityCopied(false), 2500);
  };

  return (
    <AppShell>
      <main className="mx-auto max-w-[1400px] space-y-6 p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="NINJA API PÚBLICA / SEGURANÇA" title="Gerenciamento de chaves de API" description="Credenciais server-to-server por projeto. O segredo completo aparece somente uma vez; o banco mantém apenas o hash SHA-256." />
        <section className="rounded-2xl border border-amber-400/20 bg-amber-400/[.06] p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-[10px] font-semibold tracking-[.22em] text-amber-300">CONTINUIDADE DA CONVERSA</p>
              <h2 className="mt-2 text-lg font-semibold text-white">Chaves de API não estendem o limite do chat</h2>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">As chaves desta página autenticam integrações server-to-server da sua plataforma. Elas não liberam limite adicional nem retomam automaticamente uma conversa em outro acesso. Copie uma instrução de continuidade para preservar o direcionamento técnico ao iniciar uma nova conversa.</p>
            </div>
            <button type="button" onClick={() => void copyContinuityHandoff()} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-amber-300/25 bg-amber-300/10 px-4 py-3 text-sm font-semibold text-amber-100 transition hover:bg-amber-300/20">
              {continuityCopied ? <Check size={16}/> : <Clipboard size={16}/>} {continuityCopied ? "Instrução copiada" : "Copiar continuidade"}
            </button>
          </div>
        </section>
        <section className="rounded-3xl border border-red-500/20 bg-[#0D0809] p-5 sm:p-7"><div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between"><div className="flex items-start gap-4"><div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-3"><KeyRound className="text-red-300" size={22}/></div><div><p className="text-[10px] font-semibold tracking-[.25em] text-red-300">API PÚBLICA V1</p><h2 className="mt-2 text-xl font-semibold">Credenciais do projeto atual</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Scopes mínimos, expiração opcional e revogação imediata. O console nunca revela credenciais já criadas.</p></div></div><button type="button" onClick={()=>setShowCreate(true)} disabled={!projectId} className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-400 disabled:opacity-40"><Plus size={16}/>Nova chave de API</button></div></section>
        {newKey && <section className="rounded-2xl border border-emerald-400/25 bg-emerald-400/5 p-5"><div className="flex items-start justify-between gap-4"><div className="min-w-0"><p className="text-[10px] font-semibold tracking-[.22em] text-emerald-300">SEGREDO / EXIBIDO UMA VEZ</p><p className="mt-2 break-all font-mono text-sm text-emerald-100">{newKey}</p><p className="mt-2 text-xs text-slate-500">Copie agora. O segredo completo não poderá ser recuperado depois.</p></div><button type="button" onClick={()=>void copy()} className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-emerald-400/20 px-3 py-2 text-xs text-emerald-200">{copied?<Check size={14}/>:<Clipboard size={14}/>} {copied?"Copiado":"Copiar"}</button></div></section>}
        {showCreate && <section className="rounded-2xl border border-white/10 bg-white/[.025] p-5 sm:p-6"><div className="flex items-center justify-between"><div><p className="text-[10px] tracking-[.22em] text-slate-500">CRIAR CREDENCIAL</p><h3 className="mt-2 text-lg font-semibold">Nova chave de API</h3></div><button type="button" onClick={()=>setShowCreate(false)} aria-label="Fechar"><X size={18}/></button></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-xs text-slate-400">Nome<input value={name} onChange={e=>setName(e.target.value)} maxLength={80} className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm text-white"/></label><label className="text-xs text-slate-400">Expiração opcional<input type="date" value={expiresAt} onChange={e=>setExpiresAt(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm text-white"/></label></div><div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{SCOPES.map(scope=>{const checked=selectedScopes.includes(scope.value);return <label key={scope.value} className={`rounded-xl border p-3 text-xs transition ${checked?"border-red-500/40 bg-red-500/5 text-red-100":"border-white/10 bg-black/20 text-slate-400"}`}><input type="checkbox" checked={checked} onChange={()=>setSelectedScopes(current=>checked?current.filter(v=>v!==scope.value):[...current,scope.value])} className="mr-2"/>{scope.label}</label>})}</div><button type="button" disabled={loading||!name.trim()||!selectedScopes.length} onClick={()=>void create()} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-red-500 px-4 py-3 text-sm font-semibold disabled:opacity-40"><KeyRound size={15}/>{loading?"Gerando...":"Gerar chave"}</button></section>}
        <section className="rounded-2xl border border-white/10 bg-white/[.025] p-5 sm:p-6"><div className="flex items-center justify-between"><div><p className="text-[10px] tracking-[.22em] text-slate-500">INVENTÁRIO DE CHAVES</p><h3 className="mt-2 text-lg font-semibold">Chaves deste projeto</h3></div><button type="button" onClick={()=>void load()} disabled={loading||!projectId} aria-label="Atualizar" className="rounded-lg border border-white/10 p-2 text-slate-400 hover:text-white"><RefreshCwIcon spinning={loading}/></button></div>{error&&<p className="mt-4 rounded-xl border border-red-400/20 bg-red-500/5 p-3 text-xs text-red-200">{error}</p>}{!projectId?<p className="mt-8 text-sm text-slate-500">Carregando o projeto atual…</p>:rows.length===0?<div className="mt-6 rounded-xl border border-dashed border-white/10 px-5 py-10 text-center"><ShieldCheck className="mx-auto text-slate-600" size={24}/><p className="mt-3 text-sm text-slate-300">Nenhuma chave de API cadastrada</p></div>:<div className="mt-5 space-y-3">{rows.map(row=><article key={row.id} className="rounded-xl border border-white/10 bg-black/20 p-4"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-medium text-white">{row.name}</h3><span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${row.revoked_at?"bg-red-500/10 text-red-300":"bg-emerald-400/10 text-emerald-300"}`}>{row.revoked_at?"REVOGADA":"ATIVA"}</span></div><code className="mt-1 block text-[11px] text-slate-400">{row.key_prefix}••••••••</code></div>{!row.revoked_at&&<button type="button" onClick={()=>void revoke(row.id)} disabled={loading} className="inline-flex items-center gap-2 self-start rounded-lg border border-red-400/20 px-3 py-2 text-xs text-red-300 hover:bg-red-500/10"><Trash2 size={14}/>Revogar</button>}</div><div className="mt-3 flex flex-wrap gap-2">{row.scopes.map(scope=><span key={scope} className="rounded-md border border-white/10 px-2 py-1 text-[10px] text-slate-400">{scope}</span>)}</div><p className="mt-3 text-[10px] text-slate-500">Criada {new Date(row.created_at).toLocaleString("pt-BR")}{row.last_used_at?` • usada ${new Date(row.last_used_at).toLocaleString("pt-BR")}`:" • nunca usada"}{row.expires_at?` • expira ${new Date(row.expires_at).toLocaleDateString("pt-BR")}`:" • sem expiração"}</p></article>)}</div>}</section>
      </main>
    </AppShell>
  );
}
function RefreshCwIcon({ spinning }: { spinning: boolean }) { return <RefreshCcw size={16} className={spinning?"animate-spin":""}/>; }
