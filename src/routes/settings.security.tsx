import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { KeyRound, LogOut, ShieldAlert, ShieldCheck } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { formatDateTimeLocalized } from "@/i18n/runtime";
import { MIN_PASSWORD_LENGTH, mapUpdatePasswordError, validatePasswordChange } from "@/lib/password-recovery";

const TITLE = "Segurança da conta — NINJA PROMAX";
const DESCRIPTION = "Troque sua senha, veja seu último acesso e encerre o acesso em outros aparelhos.";

export const Route = createFileRoute("/settings/security")({
  ssr: false,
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
  component: SecurityPage,
});

type Account = { email: string | null; lastSignIn: string | null; providers: string[] };
const PROVIDER: Record<string, string> = { email: "E-mail e senha", google: "Google", lovable: "Lovable" };
const field = "mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-red-400/50";

function SecurityPage() {
  const [account, setAccount] = useState<Account | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      const u = data.user;
      setAccount(u ? { email: u.email ?? null, lastSignIn: u.last_sign_in_at ?? null, providers: ((u.app_metadata?.providers as string[] | undefined) ?? [u.app_metadata?.provider as string]).filter(Boolean) } : null);
      setLoaded(true);
    });
    return () => { active = false; };
  }, []);

  const hasPassword = account?.providers.includes("email") ?? false;

  const change = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validatePasswordChange(current, next, confirm);
    setError(problem);
    if (problem || !account?.email) return;
    setSaving(true);
    try {
      // Confirm it is really the owner before changing the password.
      const { error: checkError } = await supabase.auth.signInWithPassword({ email: account.email, password: current });
      if (checkError) { setError("Senha atual incorreta."); return; }
      const { error: updateError } = await supabase.auth.updateUser({ password: next });
      if (updateError) { setError(mapUpdatePasswordError(updateError.message)); return; }
      setCurrent(""); setNext(""); setConfirm("");
      toast.success("Senha alterada.");
    } catch {
      setError("Não foi possível alterar a senha: a internet caiu ou o servidor de login não respondeu. Confira a conexão e repita.");
    } finally { setSaving(false); }
  };

  const signOutOthers = async () => {
    if (!window.confirm("Encerrar o acesso em todos os outros aparelhos? Este aparelho continua conectado.")) return;
    setSigningOut(true);
    const { error: outError } = await supabase.auth.signOut({ scope: "others" });
    setSigningOut(false);
    if (outError) toast.error(`Não foi possível encerrar os outros acessos. Causa: ${outError.message.slice(0, 120)}. Saia e entre de novo, depois repita.`);
    else toast.success("Os outros aparelhos foram desconectados.");
  };

  return (
    <AppShell>
      <main className="mx-auto max-w-[1100px] p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="CONFIGURAÇÕES // SEGURANÇA" title="Segurança da conta" description="Sua senha, seu último acesso e os aparelhos conectados." />
        {!loaded ? <p className="text-sm text-slate-500">Carregando…</p> : !account ? (
          <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Entre na sua conta para ver esta página. <Link to="/auth" className="text-red-300 underline">Entrar</Link></p>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            <section className="rounded-2xl border border-white/8 bg-black/25 p-5" aria-label="Sua conta">
              <h2 className="flex items-center gap-2 text-base font-semibold text-white"><ShieldCheck size={16} className="text-red-300" />Sua conta</h2>
              <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-slate-500">E-mail</dt><dd className="truncate text-slate-200">{account.email ?? "—"}</dd>
                <dt className="text-slate-500">Último acesso</dt><dd className="text-slate-200">{account.lastSignIn ? formatDateTimeLocalized(account.lastSignIn) : "—"}</dd>
                <dt className="text-slate-500">Forma de entrar</dt><dd className="text-slate-200">{account.providers.map((p) => PROVIDER[p] ?? p).join(", ") || "—"}</dd>
              </dl>
              <div className="mt-5 border-t border-white/5 pt-4">
                <h3 className="text-sm font-semibold text-white">Outros aparelhos</h3>
                <p className="mt-1 text-xs text-slate-400">Se você entrou num computador ou celular que não é seu, encerre o acesso lá por aqui.</p>
                <button type="button" onClick={signOutOthers} disabled={signingOut} className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-200 disabled:opacity-50"><LogOut size={12} />{signingOut ? "Encerrando…" : "Sair de todos os outros aparelhos"}</button>
              </div>
            </section>

            <section className="rounded-2xl border border-white/8 bg-black/25 p-5" aria-label="Trocar senha">
              <h2 className="flex items-center gap-2 text-base font-semibold text-white"><KeyRound size={16} className="text-red-300" />Trocar senha</h2>
              {hasPassword ? (
                <form onSubmit={change} noValidate className="mt-4 space-y-3">
                  <label className="block text-xs text-slate-300">Senha atual<input type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} className={field} /></label>
                  <label className="block text-xs text-slate-300">Nova senha (mínimo {MIN_PASSWORD_LENGTH} caracteres)<input type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} className={field} /></label>
                  <label className="block text-xs text-slate-300">Repita a nova senha<input type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={field} /></label>
                  {error ? <p role="alert" className="text-xs text-red-300">{error}</p> : null}
                  <button type="submit" disabled={saving} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-60">{saving ? "Salvando…" : "Trocar senha"}</button>
                </form>
              ) : (
                <p className="mt-4 text-sm text-slate-400">Você entra pelo {account.providers.map((p) => PROVIDER[p] ?? p).join(" / ")}, então não tem senha aqui. Para criar uma, use "Esqueci minha senha" na tela de entrada com o seu e-mail.</p>
              )}
            </section>

            <section className="rounded-2xl border border-dashed border-white/10 p-5 lg:col-span-2" aria-label="Verificação em duas etapas">
              <h2 className="flex items-center gap-2 text-base font-semibold text-white"><ShieldAlert size={16} className="text-orange-300" />Verificação em duas etapas</h2>
              <p className="mt-2 text-sm text-slate-400">Ainda não disponível. Para funcionar de verdade, o código precisa ser exigido em todas as telas e em todos os dados, não só na entrada. Preferimos não oferecer uma proteção que pareça ativa sem estar.</p>
            </section>
          </div>
        )}
      </main>
    </AppShell>
  );
}
