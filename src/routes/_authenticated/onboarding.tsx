import { contentHead } from "@/lib/content-head";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

type OnboardingRow = { current_step: number | null; data: unknown; completed: boolean | null };
type QueryBuilder = { select: (columns: string) => QueryBuilder; eq: (column: string, value: string) => QueryBuilder; maybeSingle: () => Promise<{ data: OnboardingRow | null; error: { message?: string } | null }>; upsert: (values: Record<string, unknown>, options: { onConflict: string }) => Promise<{ error: { message?: string } | null }> };
type OnboardingDb = { from: (table: "onboarding_progress") => QueryBuilder };
const db = supabase as unknown as OnboardingDb;
const steps = [["Seu objetivo", "Qual é a principal meta que você quer alcançar com o NINJA PROMAX?"], ["Tipo de negócio", "Como você trabalha hoje?"], ["Produto", "Qual produto ou serviço será o foco inicial?"], ["Público", "Quem você quer alcançar?"], ["Canais", "Quais canais pretende usar?"], ["Orçamento", "Qual é sua faixa inicial de investimento?"], ["Métricas", "Qual resultado é mais importante acompanhar?"], ["Pronto", "Revise seu perfil e finalize o onboarding."]] as const;
export const Route = createFileRoute("/_authenticated/onboarding")({ head: () => contentHead("Configuração inicial", "Defina seu perfil e prepare seu espaço de trabalho NINJA PROMAX."), ssr: false, component: OnboardingPage });
function OnboardingPage() {
  const navigate = useNavigate(); const [step, setStep] = useState(1); const [answer, setAnswer] = useState(""); const [answers, setAnswers] = useState<Record<string, string>>({}); const [loading, setLoading] = useState(true); const [authenticated, setAuthenticated] = useState(false); const [saving, setSaving] = useState(false); const [message, setMessage] = useState(""); const [loadError, setLoadError] = useState("");
  useEffect(() => { (async () => { const { data: { user } } = await supabase.auth.getUser(); if (!user) { navigate({ to: "/auth", replace: true }); return; } setAuthenticated(true); const { data, error } = await db.from("onboarding_progress").select("current_step, data, completed").eq("user_id", user.id).maybeSingle(); if (error) setLoadError("Não foi possível carregar seu progresso agora."); if (data?.completed) { navigate({ href: afterOnboarding(), replace: true }); return; } if (data) { const restored = isAnswerMap(data.data); const restoredStep = Math.min(8, Math.max(1, Number(data.current_step || 1))); setStep(restoredStep); setAnswers(restored); setAnswer(restored[String(restoredStep)] || ""); } setLoading(false); })(); }, [navigate]);
  const saveStep = async (nextStep: number, completed = false) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const nextAnswers = { ...answers, [String(step)]: answer };
    setSaving(true); setMessage("");
    const { error } = await db.from("onboarding_progress").upsert(
      { user_id: user.id, current_step: nextStep, completed, data: nextAnswers, updated_at: new Date().toISOString() },
      { onConflict: "user_id" },
    );
    setSaving(false);
    if (error) { setMessage(`Não foi possível salvar sua resposta. Causa: ${(error.message ?? "motivo não informado").slice(0, 160)}. Saia, entre de novo e repita; se continuar, copie esta mensagem e cole no chat.`); return; }
    setAnswers(nextAnswers);
    if (completed) {
      // Bootstrap the tenant context before entering the cockpit.
      const { data: existingOrg } = await supabase
        .from("organizations")
        .select("id")
        .eq("owner_id", user.id)
        .limit(1)
        .maybeSingle();
      if (!existingOrg) {
        const orgName = nextAnswers["2"]?.trim() || "NINJA PROMAX";
        const { error: coreError } = await supabase.rpc("create_ninja_organization", {
          p_name: orgName,
          p_workspace_name: "Command Workspace",
          p_project_name: nextAnswers["3"]?.trim() || "NINJA PROMAX",
        });
        if (coreError) {
          setMessage("Onboarding salvo, mas não foi possível preparar seu espaço de trabalho. Tente concluir novamente.");
          return;
        }
      }
      navigate({ href: afterOnboarding(), replace: true }); return;
    }
    setStep(nextStep); setAnswer(nextAnswers[String(nextStep)] || "");
  };
  if (loading || !authenticated) return <main className="grid min-h-screen place-items-center">Carregando sua configuração inicial...</main>;
  if (loadError) return <main className="grid min-h-screen place-items-center px-5"><section className="max-w-md rounded-2xl border bg-card p-6 text-center"><h1 className="text-xl font-bold">Não conseguimos carregar seu onboarding</h1><p className="mt-2 text-sm text-muted-foreground">{loadError}</p><button className="mt-5 rounded-xl bg-primary px-5 py-3 text-primary-foreground" onClick={() => window.location.reload()}>Tentar novamente</button></section></main>;
  const [title, question] = steps[step - 1] ?? steps[0];
  return <main className="mx-auto flex min-h-screen max-w-2xl items-center px-5 py-12"><section className="w-full rounded-2xl border border-border bg-card p-7"><p className="text-xs tracking-[.2em] text-muted-foreground">CONFIGURAÇÃO INICIAL {step}/8</p><div className="mt-3 h-2 overflow-hidden rounded bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${(step / 8) * 100}%` }} /></div><h1 className="mt-7 text-2xl font-bold">{title}</h1><p className="mt-2 text-muted-foreground">{question}</p><textarea value={answer} onChange={(e) => setAnswer(e.target.value)} className="mt-6 min-h-32 w-full rounded-xl border bg-background p-4" placeholder="Escreva sua resposta..." />{message && <p className="mt-3 text-sm text-destructive">{message}</p>}<div className="mt-6 flex justify-between gap-3"><button disabled={step === 1 || saving} onClick={() => { const prev = step - 1; setStep(prev); setAnswer(answers[String(prev)] || ""); }} className="rounded-xl border px-5 py-3 disabled:opacity-40">Voltar</button><button disabled={saving} onClick={() => saveStep(step === 8 ? 8 : step + 1, step === 8)} className="rounded-xl bg-primary px-5 py-3 text-primary-foreground">{saving ? "Salvando..." : step === 8 ? "Concluir" : "Salvar e continuar"}</button></div></section></main>;
}
function isAnswerMap(value: unknown): Record<string, string> { if (typeof value !== "object" || value === null) return {}; const record = value as Record<string, unknown>; return Object.fromEntries(Object.entries(record).filter(([, item]) => typeof item === "string")) as Record<string, string>; }

/** Where to go after the first-time setup: the screen the person originally asked for (same-site paths only), else the dashboard. */
function afterOnboarding(): string {
  if (typeof window === "undefined") return "/dashboard";
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/onboarding") ? next : "/dashboard";
}
