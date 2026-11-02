import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { BookOpen, Search } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { HELP_CATEGORIES, searchGlossary, searchHelp } from "../services/help-center";

const TITLE = "Ajuda — NINJA PROMAX";
const DESCRIPTION = "Primeiros passos, como ler os números da plataforma e glossário para iniciantes.";

export const Route = createFileRoute("/help")({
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
  component: HelpPage,
});

function HelpPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | undefined>(undefined);
  const articles = searchHelp(query, category);
  const terms = searchGlossary(query);

  return (
    <AppShell>
      <main className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="AJUDA" title="Central de ajuda" description="Como usar a NINJA PROMAX e como ler cada número. Esta ajuda é sobre a plataforma, não sobre os clientes do seu negócio." />
        <label className="relative block max-w-xl">
          <span className="sr-only">Buscar na ajuda</span>
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar: lucro, rastreamento, comissão…" className="w-full rounded-lg border border-white/10 bg-black/30 py-2.5 pl-9 pr-3 text-sm text-white outline-none focus:border-red-400/50" />
        </label>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Categorias">
          <button type="button" onClick={() => setCategory(undefined)} aria-pressed={!category} className={`rounded-full border px-3 py-1 text-xs ${!category ? "border-red-400/50 bg-red-500/10 text-white" : "border-white/10 text-slate-300"}`}>Todas</button>
          {HELP_CATEGORIES.map((c) => (
            <button key={c} type="button" onClick={() => setCategory(c)} aria-pressed={category === c} className={`rounded-full border px-3 py-1 text-xs ${category === c ? "border-red-400/50 bg-red-500/10 text-white" : "border-white/10 text-slate-300"}`}>{c}</button>
          ))}
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-[1.4fr_.8fr]">
          <section aria-label="Artigos" className="space-y-2">
            {!articles.length ? <p className="rounded-lg border border-dashed border-white/10 p-5 text-sm text-slate-400">Nada encontrado. Tente outra palavra.</p> : null}
            {articles.map((a) => (
              <details key={a.id} className="group rounded-xl border border-white/8 bg-black/25 p-4" open={articles.length === 1}>
                <summary className="flex cursor-pointer list-none items-start justify-between gap-3">
                  <span className="text-sm font-medium text-white">{a.title}</span>
                  <span className="shrink-0 rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-slate-400">{a.category}</span>
                </summary>
                <div className="mt-3 space-y-2 text-sm leading-6 text-slate-300">{a.body.map((p) => <p key={p}>{p}</p>)}</div>
                {a.link ? <Link to={a.link.to as never} className="mt-3 inline-flex rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-200">{a.link.label}</Link> : null}
              </details>
            ))}
          </section>
          <aside className="space-y-4">
            <section className="rounded-2xl border border-white/8 bg-black/25 p-5" aria-label="Glossário">
              <h2 className="flex items-center gap-2 text-base font-semibold text-white"><BookOpen size={16} className="text-red-300" />Glossário</h2>
              {!terms.length ? <p className="mt-3 text-xs text-slate-500">Nenhum termo com essa busca.</p> : null}
              <dl className="mt-3 space-y-3">
                {terms.map((g) => <div key={g.term}><dt className="text-sm font-medium text-white">{g.term}</dt><dd className="text-xs leading-5 text-slate-400">{g.meaning}</dd></div>)}
              </dl>
            </section>
            <section className="rounded-2xl border border-dashed border-white/10 p-5" aria-label="Suporte">
              <h2 className="text-sm font-semibold text-white">Falar com o suporte</h2>
              <p className="mt-2 text-xs text-slate-400">O atendimento por e-mail será aberto quando o e-mail da marca estiver configurado. Até lá, use esta ajuda e a página <Link to="/diagnostico" className="underline">Diagnóstico do sistema</Link> para ver o estado de cada tela.</p>
            </section>
          </aside>
        </div>
      </main>
    </AppShell>
  );
}
