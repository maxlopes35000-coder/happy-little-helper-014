import { Check, ArrowUpRight } from "lucide-react";
import type { SalesPageDocument } from "@/services/sales-page-agent";
import { safeSalesUrl } from "@/services/sales-page-agent";
import { Button } from "@/components/ui/button";
import { SalesQuiz } from "./SalesQuiz";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { SalesEventKind } from "@/services/sales-page-tracking";
function track(slug: string | undefined, kind: SalesEventKind) { if (slug) void supabase.rpc("sales_page_track", { _slug: slug, _kind: kind }).then(() => undefined, () => undefined); }
export function SalesPageView({ document: d, version, trackSlug }: { document: SalesPageDocument; version: number; trackSlug?: string }) {
  useEffect(() => { if (!trackSlug) return; const k = `ninja-view-${trackSlug}`; try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch { /* sem armazenamento */ } track(trackSlug, "view"); }, [trackSlug]);
  const onCta = () => track(trackSlug, "cta_click");
  const checkout = safeSalesUrl(d.checkoutUrl), image = safeSalesUrl(d.imageUrl);
  return <main data-sales-version={version} className="min-h-screen bg-background text-foreground">
    <header className="border-b border-border"><div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-5"><span className="font-semibold">{d.name}</span><span className="text-xs text-muted-foreground">{d.source === "PRODUCT" ? "Fonte: produto cadastrado" : "Fonte: informações do autor"}</span></div></header>
    <section className={`relative border-b border-border ${d.appearance === "premium" ? "py-28" : "py-20"}`}>
      {image && <img src={image} alt={d.name} className="absolute inset-0 h-full w-full object-cover opacity-20" />}
      <div className="relative mx-auto max-w-6xl px-6"><p className="mb-6 text-sm text-muted-foreground">{d.name}</p><h1 className="max-w-4xl break-words text-4xl font-semibold leading-tight sm:text-6xl">{d.headline}</h1><p className="mt-8 max-w-2xl whitespace-pre-wrap text-lg leading-relaxed text-muted-foreground">{d.description}</p>{checkout && <Button asChild size="lg" className="mt-9"><a href={checkout} rel="noopener noreferrer" onClick={onCta}>Conhecer a oferta <ArrowUpRight size={18} /></a></Button>}</div>
    </section>
    {d.quiz && d.quiz.length > 0 && <SalesQuiz quiz={d.quiz} checkout={checkout} onComplete={() => track(trackSlug, "quiz_complete")} onCta={onCta} />}
    {d.sections.map(s => <section key={s.id} className="border-b border-border py-14"><div className="mx-auto grid max-w-6xl gap-6 px-6 md:grid-cols-2"><h2 className="text-2xl font-semibold">{s.title}</h2><p className="whitespace-pre-wrap leading-relaxed text-muted-foreground">{s.body}</p></div></section>)}
    <section className="py-16"><div className="mx-auto max-w-6xl px-6"><h2 className="text-3xl font-semibold">{d.name}</h2>{d.priceCents !== null && d.currency && <p className="mt-5 text-4xl font-semibold">{new Intl.NumberFormat("pt-BR", { style: "currency", currency: d.currency }).format(d.priceCents / 100)}</p>}{d.conditions && <p className="mt-6 flex gap-3 whitespace-pre-wrap text-muted-foreground"><Check size={20} className="shrink-0" />{d.conditions}</p>}{checkout && <Button asChild size="lg" className="mt-8"><a href={checkout} rel="noopener noreferrer" onClick={onCta}>Ir para o checkout <ArrowUpRight size={18} /></a></Button>}</div></section>
    <footer className="border-t border-border py-8"><div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-6 text-sm text-muted-foreground"><span>{d.name}</span>{d.contact && <span className="break-all">{d.contact}</span>}</div></footer>
  </main>;
}