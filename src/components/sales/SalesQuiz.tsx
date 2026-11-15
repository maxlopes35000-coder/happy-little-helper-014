import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { QuizQuestion } from "@/services/sales-page-agent";
/** Quiz de aquecimento: só guia a pessoa até a oferta, sem nota, diagnóstico ou promessa. Respostas ficam no navegador. */
export function SalesQuiz({ quiz, checkout, onComplete, onCta }: { quiz: QuizQuestion[]; checkout: string | null; onComplete?: () => void; onCta?: () => void }) {
  const [step, setStep] = useState(0);
  const done = step >= quiz.length, q = quiz[step];
  return <section className="border-b border-border py-14"><div className="mx-auto max-w-2xl px-6">
    <p className="text-xs text-muted-foreground">{done ? "Pronto" : `Pergunta ${step + 1} de ${quiz.length}`}</p>
    {!done && q ? <><h2 className="mt-3 text-2xl font-semibold">{q.question}</h2><div className="mt-6 grid gap-3">{q.options.map(o => <Button key={o} variant="outline" className="h-auto justify-start whitespace-normal py-3 text-left" onClick={() => { if (step + 1 === quiz.length) onComplete?.(); setStep(step + 1); }}>{o}</Button>)}</div></>
      : <><h2 className="mt-3 text-2xl font-semibold">Obrigado por responder.</h2>{checkout && <Button asChild size="lg" className="mt-6"><a href={checkout} rel="noopener noreferrer" onClick={onCta}>Ver a oferta <ArrowUpRight size={18} /></a></Button>}</>}
  </div></section>;
}
