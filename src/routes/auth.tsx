import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { buildResetRedirect, GENERIC_RESET_NOTICE, isValidEmail } from "@/lib/password-recovery";
import { LAST_EMAIL_KEY, signInErrorMessage } from "@/lib/auth-messages";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Entrar — NINJA PROMAX" },
      { name: "description", content: "Acesse o seu command center de negócios digitais NINJA PROMAX." },
      { property: "og:title", content: "Entrar — NINJA PROMAX" },
      { property: "og:description", content: "Acesse o seu command center de negócios digitais NINJA PROMAX." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [resending, setResending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  useEffect(() => {
    // Fill in the last e-mail used on this device (never the password) so signing in again is one step.
    try { const saved = localStorage.getItem(LAST_EMAIL_KEY); if (saved) setEmail(saved); } catch { /* storage may be unavailable */ }
  }, []);
  useEffect(() => {
    let active = true;
    void import("@/integrations/supabase/client")
      .then(({ supabase }) => supabase.auth.getSession())
      .then(({ data }) => {
        if (active && data.session) window.location.assign(safeNext());
      })
      .catch(() => {})
      .finally(() => {});
    return () => { active = false; };
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const { supabase } = await import("@/integrations/supabase/client");
      if (mode === "signup") {
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin + "/auth",
            data: { full_name: name },
          },
        });
        if (signUpError) throw signUpError;
        if (!signUpData.session) {
          setNotice("Conta criada. Verifique seu e-mail para ativar o acesso.");
          return;
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (signInError) throw signInError;
      }
      try { localStorage.setItem(LAST_EMAIL_KEY, email.trim()); } catch { /* storage may be unavailable */ }
      window.location.assign(safeNext());
    } catch (submitError) {
      setError(signInErrorMessage(submitError));
    } finally {
      setLoading(false);
    }
  };

  const google = async () => {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      // Return to the public sign-in page (with the same ?next=), which forwards once the session is saved.
      const { lovable } = await import("@/integrations/lovable");
      const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.href });
      if (result.error) throw result.error;
      if (result.redirected) return;
      window.location.assign(safeNext());
    } catch (oauthError) {
      setError(signInErrorMessage(oauthError) === "Não foi possível entrar agora. Tente de novo em instantes."
        ? "Não foi possível entrar com o Google agora. Tente de novo ou use e-mail e senha."
        : signInErrorMessage(oauthError));
      setLoading(false);
    }
  };

  return (
    <main className="ninja-scan relative flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="ninja-system-init ninja-panel w-full max-w-md rounded-2xl p-5 backdrop-blur sm:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <span className="ninja-live w-full sm:w-auto">SISTEMA ONLINE</span>
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-primary/60 bg-primary/10 font-black text-primary">N</div>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-semibold tracking-[.12em]">NINJA PROMAX</h1>
            <p className="text-xs text-muted-foreground">Seu centro de comando para negócios digitais</p>
          </div>
        </div>

        <form onSubmit={submit} className="mt-8 space-y-4">
          {mode === "signup" && <Field label="Nome" value={name} onChange={setName} type="text" placeholder="Seu nome" autoComplete="name" required />}
          <Field label="E-mail" value={email} onChange={setEmail} type="email" placeholder="voce@empresa.com" autoComplete="email" required />
          <Field
            label="Senha"
            value={password}
            onChange={setPassword}
            type={showPassword ? "text" : "password"}
            placeholder="••••••••"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            required
            trailing={
              <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Esconder senha" : "Mostrar senha"} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground hover:text-foreground">
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            }
          />
          {error && <p className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive-foreground">{error}</p>}
          {notice && <p className="rounded-lg border border-primary/30 bg-primary/10 p-3 text-xs text-foreground">{notice}</p>}
          <button type="submit" disabled={loading} className="ninja-action inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-60">
            {loading && <Loader2 size={16} className="animate-spin" />}
            {mode === "signin" ? "Entrar" : "Criar conta"}
          </button>
        </form>

        {mode === "signin" && (
          <button
            type="button"
            disabled={loading || resetting || !email.trim()}
            onClick={async () => {
              setError(null); setNotice(null);
              if (!isValidEmail(email)) { setError("Informe um e-mail válido para recuperar a senha."); return; }
              setResetting(true);
              try {
                const { supabase } = await import("@/integrations/supabase/client");
                const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: buildResetRedirect(window.location.origin) });
                // Limite de envio é o único erro mostrado; demais respostas ficam genéricas para não revelar cadastro.
                if (error && /rate|limit|security purposes/i.test(error.message)) setError("Muitas tentativas. Aguarde alguns minutos e tente novamente.");
                else setNotice(GENERIC_RESET_NOTICE);
              } catch {
                setError("Não foi possível iniciar a recuperação agora. Tente novamente.");
              } finally {
                setResetting(false);
              }
            }}
            className="w-full text-right text-xs text-muted-foreground underline-offset-4 hover:underline disabled:opacity-50"
          >
            {resetting ? "Enviando..." : "Esqueci minha senha"}
          </button>
        )}

        {mode === "signin" && (
          <button
            type="button"
            disabled={loading || resending || !email.trim()}
            onClick={async () => {
              setError(null); setNotice(null); setResending(true);
              try {
                const { supabase } = await import("@/integrations/supabase/client");
                const { error } = await supabase.auth.resend({
                  type: "signup",
                  email: email.trim(),
                  options: { emailRedirectTo: window.location.origin + "/auth" },
                });
                if (error) throw error;
                setNotice("Novo e-mail de confirmação solicitado. Se não aparecer, confira Spam/Promoções.");
              } catch (resendError) {
                setError(signInErrorMessage(resendError));
              } finally {
                setResending(false);
              }
            }}
            className="mt-3 w-full text-center text-xs text-muted-foreground underline-offset-4 hover:underline disabled:opacity-50"
          >
            {resending ? "Reenviando confirmação..." : "Reenviar confirmação por e-mail"}
          </button>
        )}

        <button type="button" onClick={google} disabled={loading} className="ninja-action mt-3 w-full rounded-lg border border-border px-4 py-3 text-sm text-foreground transition hover:bg-accent disabled:opacity-60">
          Continuar com Google
        </button>

        <button type="button" onClick={() => setMode(mode === "signin" ? "signup" : "signin")} className="mt-6 w-full text-center text-xs text-muted-foreground underline-offset-4 hover:underline">
          {mode === "signin" ? "Ainda não tem conta? Criar conta" : "Já tem conta? Entrar"}
        </button>

        <p className="mt-6 flex items-center justify-center gap-2 text-[11px] text-muted-foreground">
          <ShieldCheck size={13} /> Acesso protegido — <a href="/" className="underline-offset-4 hover:underline">voltar ao site</a>
        </p>
      </div>
    </main>
  );
}

function Field({ label, value, onChange, type, placeholder, required, autoComplete, trailing }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type: string;
  placeholder: string;
  required?: boolean;
  autoComplete?: string;
  trailing?: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="relative mt-1 block">
        <input
          className={`w-full rounded-lg border border-border bg-input/40 px-3 py-3 text-sm text-foreground outline-none transition focus:border-primary/60 focus:shadow-[0_0_18px_rgba(255,0,51,.12)] ${trailing ? "pr-11" : ""}`}
          value={value}
          type={type}
          placeholder={placeholder}
          required={required}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          onChange={(event) => onChange(event.target.value)}
        />
        {trailing}
      </span>
    </label>
  );
}

function safeNext(): string {
  if (typeof window === "undefined") return "/onboarding";
  const next = new URLSearchParams(window.location.search).get("next");
  // Always pass through the first-time setup (it forwards immediately when already done), then open the requested screen.
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/onboarding") ? `/onboarding?next=${encodeURIComponent(next)}` : "/onboarding";
}
