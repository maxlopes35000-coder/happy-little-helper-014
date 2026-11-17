import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { INVALID_RECOVERY_LINK, isRecoveryLink, mapUpdatePasswordError, readRecoveryLinkError, validateNewPassword } from "@/lib/password-recovery";

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Redefinir senha — NINJA PROMAX" },
      { name: "description", content: "Defina uma nova senha para sua conta NINJA PROMAX." },
      { property: "og:title", content: "Redefinir senha — NINJA PROMAX" },
      { property: "og:description", content: "Defina uma nova senha para sua conta NINJA PROMAX." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const [ready, setReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    let unsubscribe: (() => void) | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const fromLink = readRecoveryLinkError(window.location.hash, window.location.search);
    if (fromLink) { setLinkError(fromLink); setReady(true); return () => { mounted.current = false; }; }
    // Só aceita sessão vinda de um link de recovery (hash type=recovery / code PKCE) ou do evento PASSWORD_RECOVERY.
    // Uma sessão comum antiga, sem esses sinais, não abre o formulário.
    const recoveryLink = isRecoveryLink(window.location.hash, window.location.search);
    const fail = () => { if (mounted.current) { setLinkError(INVALID_RECOVERY_LINK); setReady(true); } };
    void import("@/integrations/supabase/client").then(async ({ supabase }) => {
      if (!mounted.current) return;
      const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
        if (!mounted.current || !session) return;
        if (event === "PASSWORD_RECOVERY" || (recoveryLink && event === "SIGNED_IN")) {
          if (timer) clearTimeout(timer);
          setHasSession(true); setLinkError(null); setReady(true);
        }
      });
      unsubscribe = () => sub.subscription.unsubscribe();
      if (!recoveryLink) { fail(); return; }
      const { data } = await supabase.auth.getSession();
      if (!mounted.current) return;
      if (data.session) { setHasSession(true); setReady(true); return; }
      // Aguarda o cliente processar o token do link antes de declarar inválido.
      timer = setTimeout(fail, 3000);
    }).catch(fail);
    return () => { mounted.current = false; if (timer) clearTimeout(timer); unsubscribe?.(); };
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!hasSession) { setError(INVALID_RECOVERY_LINK); return; }
    const validation = validateNewPassword(password, confirmation);
    if (validation) { setError(validation); return; }

    setSaving(true);
    try {
      const { supabase } = await import("@/integrations/supabase/client");
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        if (mounted.current) setError(INVALID_RECOVERY_LINK);
        return;
      }
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (!mounted.current) return;
      if (updateError) { setError(mapUpdatePasswordError(updateError.message)); return; }
      setSuccess(true);
      setPassword("");
      setConfirmation("");
    } catch {
      if (mounted.current) setError(mapUpdatePasswordError(""));
    } finally {
      if (mounted.current) setSaving(false);
    }
  };

  return (
    <main className="ninja-scan relative flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <section className="ninja-system-init ninja-panel w-full max-w-md rounded-2xl p-5 backdrop-blur sm:p-8" aria-live="polite">
        <div className="flex flex-wrap items-center gap-3">
          <span className="ninja-live w-full sm:w-auto">RECUPERAÇÃO SEGURA</span>
          <div className="grid h-11 w-11 place-items-center rounded-full border border-primary/60 bg-primary/10 font-black text-primary">N</div>
          <div>
            <h1 className="text-lg font-semibold tracking-[.12em]">NINJA PROMAX</h1>
            <p className="text-xs text-muted-foreground">Defina uma nova senha com segurança</p>
          </div>
        </div>

        {!ready && (
          <div role="status" className="mt-8 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 size={16} className="animate-spin" /> Validando link...
          </div>
        )}

        {ready && hasSession && !success && (
          <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
            <Field label="Nova senha" value={password} onChange={setPassword} type="password" placeholder="Mínimo de 8 caracteres" autoComplete="new-password" />
            <Field label="Confirmar nova senha" value={confirmation} onChange={setConfirmation} type="password" placeholder="Repita a nova senha" autoComplete="new-password" />
            {error && <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive-foreground">{error}</p>}
            {!error && <p className="text-xs text-muted-foreground">Use uma senha exclusiva com pelo menos 8 caracteres.</p>}
            <button type="submit" disabled={saving} aria-busy={saving} className="ninja-action inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-60">
              {saving && <Loader2 size={16} className="animate-spin" />}
              {saving ? "Atualizando..." : "Atualizar senha"}
            </button>
          </form>
        )}

        {ready && !hasSession && linkError && (
          <div className="mt-8 space-y-4">
            <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive-foreground">{linkError}</p>
            <Link to="/auth" className="block text-center text-xs text-muted-foreground underline-offset-4 hover:underline">Solicitar novo link</Link>
          </div>
        )}

        {success && (
          <div className="mt-8 space-y-4">
            <p className="rounded-lg border border-primary/30 bg-primary/10 p-4 text-sm text-foreground">Senha atualizada com sucesso. Você já pode entrar novamente.</p>
            <Link to="/auth" className="ninja-action block rounded-lg bg-primary px-4 py-3 text-center text-sm font-medium text-primary-foreground hover:opacity-90">Voltar para entrar</Link>
          </div>
        )}

        <p className="mt-6 flex items-center justify-center gap-2 text-[11px] text-muted-foreground">
          <ShieldCheck size={13} /> Recuperação protegida — <Link to="/auth" className="underline-offset-4 hover:underline">voltar ao acesso</Link>
        </p>
      </section>
    </main>
  );
}

function Field({ label, value, onChange, type, placeholder, autoComplete }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type: string;
  placeholder: string;
  autoComplete: string;
}) {
  return (
    <label className="block">
      <span className="text-xs text-muted-foreground">{label}</span>
      <input
        className="mt-1 w-full rounded-lg border border-border bg-input/40 px-3 py-3 text-sm text-foreground outline-none transition focus:border-primary/60 focus:shadow-[0_0_18px_rgba(255,0,51,.12)]"
        value={value}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        minLength={8}
        required
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
