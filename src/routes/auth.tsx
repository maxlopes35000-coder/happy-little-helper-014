import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";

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
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [bootComplete, setBootComplete] = useState(false);

  useEffect(() => {
    let active = true;
    void import("@/integrations/supabase/client").then(({ supabase }) =>
      supabase.auth.getSession().then(({ data }) => {
        if (active && data.session) navigate({ to: "/onboarding", replace: true });
      }).catch(() => {})
    ).catch(() => {});
    return () => { active = false; };
  }, [navigate]);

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
            emailRedirectTo: window.location.origin,
            data: { full_name: name },
          },
        });
        if (signUpError) throw signUpError;
        if (!signUpData.session) {
          setNotice("Conta criada. Confirme o seu e-mail para entrar.");
          return;
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
      }
      navigate({ to: "/onboarding", replace: true });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Não foi possível continuar.");
    } finally {
      setLoading(false);
    }
  };

  const google = async () => {
    setError(null);
    try {
      const { supabase } = await import("@/integrations/supabase/client");
      const { data, error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin + "/onboarding" },
    });
    if (oauthError) {
      setError(oauthError.message || "Não foi possível entrar com o Google.");
      return;
    }
    if (data.url) {
      window.location.assign(data.url);
      return;
    }
      setError("Não foi possível iniciar o acesso com o Google.");
    } catch (oauthError) {
      setError(oauthError instanceof Error ? oauthError.message : "Não foi possível iniciar o acesso com o Google.");
    }
  };

  return (
    <main className="ninja-scan relative flex min-h-screen items-center justify-center bg-background px-4 py-12">
      {!bootComplete && (
        <div className="ninja-boot-overlay" role="status" aria-live="polite">
          <div className="ninja-boot-core"><span>N</span></div>
          <p className="ninja-cyber-status">NINJA PROMAX // SYSTEM BOOT</p>
          <div className="ninja-boot-log">CRYPTOGRAPHIC HANDSHAKE // OK<br />AUTH CORE // READY<br />WORKSPACE ROUTER // READY</div>
          <button type="button" className="ninja-boot-skip" onClick={() => setBootComplete(true)}>PULAR BOOT</button>
        </div>
      )}
      <div className="ninja-system-init ninja-panel w-full max-w-md rounded-2xl p-8 backdrop-blur">
        <div className="flex items-center gap-3">
          <span className="ninja-live">SISTEMA ONLINE</span>
          <div className="grid h-11 w-11 place-items-center rounded-full border border-primary/60 bg-primary/10 font-black text-primary">
            N
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-[.12em]">NINJA PROMAX</h1>
            <p className="text-xs text-muted-foreground">Your Digital Business Command Center</p>
          </div>
        </div>

        <form onSubmit={submit} className="mt-8 space-y-4">
          {mode === "signup" && (
            <Field label="Nome" value={name} onChange={setName} type="text" placeholder="Seu nome" required />
          )}
          <Field label="E-mail" value={email} onChange={setEmail} type="email" placeholder="voce@empresa.com" required />
          <Field label="Senha" value={password} onChange={setPassword} type="password" placeholder="••••••••" required />

          {error && <p className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive-foreground">{error}</p>}
          {notice && <p className="rounded-lg border border-primary/30 bg-primary/10 p-3 text-xs text-foreground">{notice}</p>}

          <button
            type="submit"
            disabled={loading}
            className="ninja-action inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
          >
            {loading && <Loader2 size={16} className="animate-spin" />}
            {mode === "signin" ? "Entrar" : "Criar conta"}
          </button>
        </form>

        {mode === "signin" && (
          <button
            type="button"
            disabled={loading || resetting || !email.trim()}
            onClick={async () => {
              setError(null); setNotice(null); setResetting(true);
              try {
                const { supabase } = await import("@/integrations/supabase/client");
                const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin + "/auth" });
                if (error) setError(error.message); else setNotice("Enviamos as instruções de recuperação para seu e-mail.");
              } catch (resetError) {
                setError(resetError instanceof Error ? resetError.message : "Não foi possível iniciar a recuperação.");
              } finally {
                setResetting(false);
              }
            }}
            className="w-full text-right text-xs text-muted-foreground underline-offset-4 hover:underline disabled:opacity-50"
          >
            {resetting ? "Enviando..." : "Esqueci minha senha"}
          </button>
        )}

        <button
          onClick={google}
          className="ninja-action mt-3 w-full rounded-lg border border-border px-4 py-3 text-sm text-foreground transition hover:bg-accent"
        >
          Continuar com Google
        </button>

        <button
          onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
          className="mt-6 w-full text-center text-xs text-muted-foreground underline-offset-4 hover:underline"
        >
          {mode === "signin" ? "Ainda não tem conta? Criar conta" : "Já tem conta? Entrar"}
        </button>

        <p className="mt-6 flex items-center justify-center gap-2 text-[11px] text-muted-foreground">
          <ShieldCheck size={13} /> Acesso protegido — <Link to="/" className="underline-offset-4 hover:underline">voltar ao site</Link>
        </p>
      </div>
    </main>
  );
}

function Field({
  label,
  value,
  onChange,
  type,
  placeholder,
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type: string;
  placeholder: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-xs text-muted-foreground">{label}</span>
      <input
        className="mt-1 w-full rounded-lg border border-border bg-input/40 px-3 py-3 text-sm text-foreground outline-none transition focus:border-primary/60 focus:shadow-[0_0_18px_rgba(0,217,255,.12)]"
        value={value}
        type={type}
        placeholder={placeholder}
        required={required}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
