import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentProject } from "../lib/ninja-data";

const TITLE = "Ninja Produtora — NINJA PROMAX";
const DESCRIPTION = "Da ideia ao produto: escolha a oferta e avance etapa por etapa até o entregável, criativos e página.";
export const Route = createFileRoute("/ninja-produtora")({
  head: () => ({ meta: [{ title: TITLE }, { name: "description", content: DESCRIPTION }, { property: "og:title", content: TITLE }, { property: "og:description", content: DESCRIPTION }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

const card = "rounded-2xl border border-white/10 bg-white/[.02] p-4";
const btn = "inline-flex h-11 items-center rounded-lg border border-white/15 px-3 text-sm text-white hover:bg-white/5";

function Page() {
  const project = useCurrentProject(); const pid = project.data?.projectId;
  const [sel, setSel] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["offer-plans", pid], enabled: !!pid, queryFn: async () => { const { data, error } = await supabase.from("offer_plans").select("id, name, version").eq("project_id", pid!).order("updated_at", { ascending: false }).limit(200); if (error) throw error; return data; } });
  const id = sel ?? q.data?.[0]?.id ?? null;
  const offer = q.data?.find((o) => o.id === id);
  return <AppShell><PageHeader eyebrow="NINJA PRODUTORA" title="Do zero ao produto, etapa por etapa" description="1 achar a oferta → 2 montar a oferta → 3 entregável → 4 criativos → 5 página de vendas." />
    <div className="grid gap-3">
      <section className={card}><h2 className="text-sm font-semibold text-white">1 · Achar a oferta</h2>
        <p className="mt-1 text-sm text-slate-400">Sazonal (datas do calendário) ou outra ideia que você aprovar.</p>
        <div className="mt-3 flex flex-wrap gap-2"><Link to="/sazonalidade" className={btn}>Ideias sazonais</Link><Link to="/fabrica" className={btn}>Fábrica de produtos</Link></div></section>
      <section className={card}><h2 className="text-sm font-semibold text-white">2 · Escolher e montar a oferta</h2>
        {q.isLoading && <Loader2 className="mt-2 h-4 w-4 animate-spin" />}
        {q.error && <p className="mt-2 text-sm text-red-200">Não foi possível ler as ofertas. <button className="underline" onClick={() => q.refetch()}>Tentar de novo</button></p>}
        {q.data && !q.data.length && <p className="mt-2 text-sm text-slate-400">Nenhuma oferta ainda. Aprove uma ideia na etapa 1 e toque em “Montar oferta”.</p>}
        {!!q.data?.length && <div className="mt-3 flex flex-wrap items-center gap-2"><select aria-label="Oferta" value={id ?? ""} onChange={(e) => setSel(e.target.value)} className="h-11 rounded-lg border border-white/15 bg-background px-3 text-sm text-white">{q.data.map((o) => <option key={o.id} value={o.id}>{o.name} · v{o.version}</option>)}</select>{id && <Link to="/oferta/$id" params={{ id }} className={btn}>Abrir oferta</Link>}</div>}</section>
      {[
        { n: 3, t: "Entregável (o que o cliente recebe)", d: "Atividades com gabarito conferido pelo sistema.", to: "/entregavel/$id" as const, l: "Montar entregável" },
        { n: 4, t: "Criativos de teste", d: "Ganchos, imagem e textos de anúncio. Nada é publicado sozinho.", to: "/criativos-teste/$id" as const, l: "Criar criativos" },
        { n: 5, t: "Página de vendas", d: "Gerada a partir da oferta; publicar só com seu comando.", to: "/oferta/$id" as const, l: "Gerar página" },
      ].map((s) => <section key={s.n} className={card}><h2 className="text-sm font-semibold text-white">{s.n} · {s.t}</h2><p className="mt-1 text-sm text-slate-400">{s.d}</p>
        <div className="mt-3">{id ? <Link to={s.to} params={{ id }} className={btn}>{s.l}{offer ? ` — ${offer.name}` : ""}</Link> : <span className="text-sm text-slate-500">Escolha uma oferta na etapa 2.</span>}</div></section>)}
    </div>
  </AppShell>;
}
