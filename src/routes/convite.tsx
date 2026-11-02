import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2, UserCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { setActiveProjectId } from "@/lib/ninja-data";
import { teamErrorMessage } from "@/services/team-roles";

const TITLE = "Aceitar convite — NINJA PROMAX";
const DESCRIPTION = "Aceite o convite para entrar na equipe de uma organização na NINJA PROMAX.";

export const Route = createFileRoute("/convite")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>) => ({ token: typeof s.token === "string" ? s.token : "" }),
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
  component: InvitePage,
});

function InvitePage() {
  const { token } = Route.useSearch();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => { setSignedIn(Boolean(data.user)); setEmail(data.user?.email ?? null); });
  }, []);

  const accept = async () => {
    setBusy(true); setError(null);
    const { data: orgId, error: rpcError } = await supabase.rpc("accept_organization_invitation", { _token: token });
    if (rpcError || !orgId) { setError(teamErrorMessage(rpcError)); setBusy(false); return; }
    const { data: proj } = await supabase.from("projects").select("id").eq("organization_id", orgId as string).order("created_at").limit(1).maybeSingle();
    if (proj?.id) setActiveProjectId(proj.id);
    window.location.assign("/");
  };

  const next = `/convite?token=${encodeURIComponent(token)}`;

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="ninja-panel w-full max-w-md rounded-2xl p-6">
        <h1 className="flex items-center gap-2 text-lg font-semibold"><UserCheck size={18} className="text-primary" />Convite para a equipe</h1>
        {!token ? <p className="mt-4 text-sm text-muted-foreground">Link incompleto. Peça um novo convite para quem enviou.</p>
          : signedIn === null ? <p className="mt-4 text-sm text-muted-foreground">Carregando…</p>
          : !signedIn ? (
            <div className="mt-4 space-y-3 text-sm text-muted-foreground">
              <p>Entre (ou crie a conta) com o mesmo e-mail que recebeu o convite.</p>
              <Link to="/auth" search={{ next } as never} className="inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Entrar para aceitar</Link>
            </div>
          ) : (
            <div className="mt-4 space-y-3 text-sm text-muted-foreground">
              <p>Você está entrando como <span className="text-foreground">{email}</span>. O convite só funciona para o e-mail convidado.</p>
              {error ? <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive-foreground">{error}</p> : null}
              <button type="button" onClick={accept} disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60">{busy ? <Loader2 size={14} className="animate-spin" /> : null}Aceitar convite</button>
            </div>
          )}
      </div>
    </main>
  );
}
