import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const steps = [
  ["Seu objetivo", "Qual é a principal meta que você quer alcançar com o NINJA PROMAX?"],
  ["Tipo de negócio", "Como você trabalha hoje?"],
  ["Produto", "Qual produto ou serviço será o foco inicial?"],
  ["Público", "Quem você quer alcançar?"],
  ["Canais", "Quais canais pretende usar?"],
  ["Orçamento", "Qual é sua faixa inicial de investimento?"],
  ["Métricas", "Qual resultado é mais importante acompanhar?"],
  ["Pronto", "Revise seu perfil e finalize o onboarding."],
] as const;

export const Route = createFileRoute("/_authenticated/onboarding")({
  ssr: false,
  component: OnboardingPage,
});

function OnboardingPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [answer, setAnswer] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate({ to: "/auth", replace: true }); return; }
      setAuthenticated(true);
      const { data, error } = await supabase.from("onboarding_progress").select("current_step, data, completed").eq("user_id", user.id).maybeSingle();
      if (error) { setLoadError("Não foi possível carregar seu progresso agora."); }
      if (data?.completed) { navigate({ to: "/dashboard", replace: true }); return; }
      if (data) {
        setStep(data.current_step || 1);
        const restored = (data.data || {}) as Record<string, string>;
        setAnswers(restored);
        setAnswer(restored[String(data.current_step || 1)] || "");
      }
      setLoading(false);
    })();
  }, [navigate]);

  const saveStep = async (nextStep: number, completed = false) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const nextAnswers = { ...answers, [String(step)]: answer };
    setSaving(true); setMessage("");
    const { error } = await supabase.from("onboarding_progress").upsert({
      user_id: user.id,
      current_step: nextStep,
      completed,
      data: nextAnswers,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });
    setSaving(false);
    if (error) { setMessage("Não foi possível salvar agora. Tente novamente."); return; }
    setAnswers(nextAnswers);
    if (completed) { navigate({ to: "/dashboard", replace: true }); return; }
    setStep(nextStep);
    setAnswer(nextAnswers[String(nextStep)] || "");
  };

  if (loading || !authenticated) return <main className="grid min-h-screen place-items-center">Carregando seu onboarding...</main>;
  if (loadError) return <main className="grid min-h-screen place-items-center px-5"><section className="max-w-md rounded-2xl border bg-card p-6 text-center"><h1 className="text-xl font-bold">Não conseguimos carregar seu onboarding</h1><p className="mt-2 text-sm text-muted-foreground">{loadError}</p><button className="mt-5 rounded-xl bg-primary px-5 py-3 text-primary-foreground" onClick={() => window.location.reload()}>Tentar novamente</button></section></main>;
  const [title, question] = steps[step - 1];

  return <main className="mx-auto flex min-h-screen max-w-2xl items-center px-5 py-12">
    <section className="w-full rounded-2xl border border-border bg-card p-7">
      <p className="text-xs tracking-[.2em] text-muted-foreground">ONBOARDING {step}/8</p>
      <div className="mt-3 h-2 overflow-hidden rounded bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${(step / 8) * 100}%` }} /></div>
      <h1 className="mt-7 text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-muted-foreground">{question}</p>
      <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} className="mt-6 min-h-32 w-full rounded-xl border bg-background p-4" placeholder="Escreva sua resposta..." />
      {message && <p className="mt-3 text-sm text-destructive">{message}</p>}
      <div className="mt-6 flex justify-between gap-3">
        <button disabled={step === 1 || saving} onClick={() => { const prev = step - 1; setStep(prev); setAnswer(answers[String(prev)] || ""); }} className="rounded-xl border px-5 py-3 disabled:opacity-40">Voltar</button>
        <button disabled={saving} onClick={() => saveStep(step === 8 ? 8 : step + 1, step === 8)} className="rounded-xl bg-primary px-5 py-3 text-primary-foreground">{saving ? "Salvando..." : step === 8 ? "Concluir" : "Salvar e continuar"}</button>
      </div>
    </section>
  </main>;
}
