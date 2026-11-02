import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Check, Clipboard, Trash2, UserPlus, X } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { supabase } from "@/integrations/supabase/client";
import { formatDateLocalized, formatDateTimeLocalized } from "@/i18n/runtime";
import {
  INVITABLE_ROLES, INVITE_STATE_LABEL, ROLES, ROLE_INFO, assignableRoles, buildInviteLink, canManageTeam, canRemove, inviteState,
  teamErrorMessage, validateInvite, type AppRole, type InviteRow,
} from "../services/team-roles";

const TITLE = "Papéis e permissões — NINJA PROMAX";
const DESCRIPTION = "Convide pessoas para a sua organização e defina o que cada uma pode ver e fazer.";

export const Route = createFileRoute("/permissoes")({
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
  component: PermissionsPage,
});

type Member = { member_id: string; user_id: string; role: AppRole; email: string | null; full_name: string | null; joined_at: string; is_me: boolean };

function randomToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
async function sha256Hex(v: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
}

function PermissionsPage() {
  const qc = useQueryClient();
  const { data: project, isLoading: projectLoading } = useCurrentProject();
  const orgId = project?.organizationId;
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AppRole>("Viewer");
  const [formError, setFormError] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const members = useQuery({
    enabled: Boolean(orgId),
    queryKey: ["team", orgId, "members"],
    queryFn: async (): Promise<Member[]> => {
      const { data, error } = await supabase.rpc("organization_member_directory", { _org: orgId! });
      if (error) throw error;
      return (data ?? []) as Member[];
    },
  });
  const me = members.data?.find((m) => m.is_me)?.role ?? null;
  const manager = canManageTeam(me);
  const ownerCount = (members.data ?? []).filter((m) => m.role === "Owner").length;

  const invites = useQuery({
    enabled: Boolean(orgId) && manager,
    queryKey: ["team", orgId, "invites"],
    queryFn: async (): Promise<InviteRow[]> => {
      const { data, error } = await supabase.from("organization_invitations").select("id,email,role,expires_at,accepted_at,revoked_at,created_at").eq("organization_id", orgId!).order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return (data ?? []) as InviteRow[];
    },
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["team", orgId] });

  const changeRole = useMutation({
    mutationFn: async ({ id, next }: { id: string; next: AppRole }) => {
      const { error } = await supabase.from("organization_members").update({ role: next }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Papel atualizado."); refresh(); },
    onError: (e) => { toast.error(teamErrorMessage(e)); refresh(); },
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("organization_members").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Pessoa removida da organização."); refresh(); },
    onError: (e) => toast.error(teamErrorMessage(e)),
  });
  const invite = useMutation({
    mutationFn: async () => {
      const token = randomToken();
      const { error } = await supabase.from("organization_invitations").insert({ organization_id: orgId!, email: email.trim(), role, token_hash: await sha256Hex(token) });
      if (error) throw error;
      return buildInviteLink(window.location.origin, token);
    },
    onSuccess: (l) => { setLink(l); setCopied(false); setEmail(""); toast.success("Convite criado."); refresh(); },
    onError: (e) => setFormError(teamErrorMessage(e)),
  });
  const revoke = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("organization_invitations").update({ revoked_at: new Date().toISOString() }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Convite cancelado."); refresh(); },
    onError: (e) => toast.error(teamErrorMessage(e)),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validateInvite(email, role);
    setFormError(problem);
    if (!problem) invite.mutate();
  };

  return (
    <AppShell>
      <main className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="SEGURANÇA // PAPÉIS" title="Papéis e permissões" description="Quem faz parte da sua organização e o que cada pessoa pode fazer. Sempre fica pelo menos um Dono, e só um Dono mexe em outro Dono." />
        {projectLoading ? <p className="text-sm text-slate-500">Carregando…</p> : !orgId ? (
          <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Entre na sua conta e selecione um projeto. <Link to="/auth" className="text-red-300 underline">Entrar</Link></p>
        ) : (
          <div className="grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
            <div className="space-y-5">
              <section className="rounded-2xl border border-white/8 bg-black/25 p-5" aria-label="Pessoas">
                <h2 className="text-base font-semibold text-white">Pessoas na organização</h2>
                <p className="text-[11px] text-slate-500">{project?.organizationName}{me ? ` · seu papel: ${ROLE_INFO[me].label}` : ""}</p>
                {members.isError ? <p role="alert" className="mt-3 text-sm text-red-300">Não foi possível carregar as pessoas.</p> : null}
                {members.isLoading ? <p className="mt-3 text-sm text-slate-500">Carregando…</p> : null}
                <ul className="mt-3 space-y-2">
                  {(members.data ?? []).map((m) => {
                    const options = assignableRoles(me, m.role);
                    const removable = canRemove(me, m.role, ownerCount, m.is_me);
                    return (
                      <li key={m.member_id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/6 bg-white/[.02] p-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm text-white">{m.full_name || m.email || "Pessoa da equipe"}{m.is_me ? <span className="ml-2 text-[10px] text-slate-400">(você)</span> : null}</p>
                          <p className="truncate text-[11px] text-slate-500">{m.email ?? "E-mail visível só para Donos e Administradores"} · desde {formatDateLocalized(m.joined_at)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {options.length && !m.is_me ? (
                            <select value={m.role} onChange={(e) => changeRole.mutate({ id: m.member_id, next: e.target.value as AppRole })} aria-label={`Papel de ${m.full_name || m.email || "pessoa"}`} className="rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-xs text-white">
                              {options.map((r) => <option key={r} value={r}>{ROLE_INFO[r].label}</option>)}
                            </select>
                          ) : <span className="rounded-full border border-white/10 px-2 py-0.5 text-[11px] text-slate-300">{ROLE_INFO[m.role].label}</span>}
                          {removable ? (
                            <button type="button" onClick={() => { if (window.confirm(m.is_me ? "Sair desta organização? Você perde o acesso aos projetos dela." : "Remover esta pessoa da organização?")) remove.mutate(m.member_id); }} aria-label={m.is_me ? "Sair da organização" : "Remover pessoa"} className="text-slate-500 hover:text-red-300"><Trash2 size={14} /></button>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>

              {manager ? (
                <section className="rounded-2xl border border-white/8 bg-black/25 p-5" aria-label="Convites">
                  <h2 className="text-base font-semibold text-white">Convites</h2>
                  {invites.isError ? <p role="alert" className="mt-3 text-sm text-red-300">Não foi possível carregar os convites.</p> : null}
                  {!invites.isLoading && !invites.data?.length ? <p className="mt-3 text-sm text-slate-500">Nenhum convite enviado.</p> : null}
                  <ul className="mt-3 space-y-2">
                    {(invites.data ?? []).map((i) => {
                      const st = inviteState(i);
                      return (
                        <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/6 bg-white/[.02] p-3 text-xs">
                          <div className="min-w-0"><p className="truncate text-sm text-white">{i.email}</p><p className="text-slate-500">{ROLE_INFO[i.role].label} · vale até {formatDateTimeLocalized(i.expires_at)}</p></div>
                          <div className="flex items-center gap-2">
                            <span className={`rounded-full border px-2 py-0.5 ${st === "pendente" ? "border-orange-400/30 text-orange-200" : st === "aceito" ? "border-emerald-400/30 text-emerald-300" : "border-white/10 text-slate-400"}`}>{INVITE_STATE_LABEL[st]}</span>
                            {st === "pendente" ? <button type="button" onClick={() => revoke.mutate(i.id)} className="text-red-300 hover:text-red-200">Cancelar</button> : null}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ) : null}
            </div>

            <aside className="space-y-5">
              {manager ? (
                <form onSubmit={submit} noValidate className="space-y-3 rounded-2xl border border-white/8 bg-black/25 p-5" aria-label="Convidar pessoa">
                  <h2 className="flex items-center gap-2 text-base font-semibold text-white"><UserPlus size={16} className="text-red-300" />Convidar pessoa</h2>
                  <label className="block text-xs text-slate-300">E-mail da pessoa<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-red-400/50" /></label>
                  <label className="block text-xs text-slate-300">Papel<select value={role} onChange={(e) => setRole(e.target.value as AppRole)} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white">{INVITABLE_ROLES.map((r) => <option key={r} value={r}>{ROLE_INFO[r].label}</option>)}</select></label>
                  {formError ? <p role="alert" className="text-xs text-red-300">{formError}</p> : null}
                  <button type="submit" disabled={invite.isPending} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-60">{invite.isPending ? "Criando…" : "Criar convite"}</button>
                  <p className="text-[10px] text-slate-500">O app ainda não envia e-mails: copie o link e mande para a pessoa. Ele vale 7 dias, só para esse e-mail, e pode ser usado uma vez.</p>
                </form>
              ) : (
                <p className="rounded-2xl border border-dashed border-white/10 p-5 text-sm text-slate-400">Só Donos e Administradores podem convidar pessoas e mudar papéis.</p>
              )}
              {link ? (
                <section className="rounded-2xl border border-emerald-400/25 bg-emerald-400/5 p-4" aria-label="Link do convite">
                  <div className="flex items-start justify-between gap-2"><p className="text-xs font-semibold text-emerald-200">Link do convite (aparece só agora)</p><button type="button" onClick={() => setLink(null)} aria-label="Fechar"><X size={14} className="text-slate-400" /></button></div>
                  <p className="mt-2 break-all font-mono text-[11px] text-emerald-100">{link}</p>
                  <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(link); setCopied(true); } catch { toast.error("Selecione o link e copie manualmente."); } }} className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/30 px-3 py-1.5 text-xs text-emerald-200">{copied ? <Check size={12} /> : <Clipboard size={12} />}{copied ? "Copiado" : "Copiar link"}</button>
                </section>
              ) : null}
              <section className="rounded-2xl border border-white/8 bg-black/25 p-5" aria-label="O que cada papel pode fazer">
                <h2 className="text-base font-semibold text-white">O que cada papel pode fazer</h2>
                <dl className="mt-3 space-y-2">{ROLES.map((r) => <div key={r}><dt className="text-sm text-white">{ROLE_INFO[r].label}</dt><dd className="text-xs text-slate-400">{ROLE_INFO[r].can}</dd></div>)}</dl>
              </section>
            </aside>
          </div>
        )}
      </main>
    </AppShell>
  );
}
