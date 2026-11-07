import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Search } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { TrendingNowBlock } from "../components/radar/TrendingNowBlock";
import { PageHeader } from "../components/ui/PageHeader";
import { researchKeywords } from "../lib/google-ads.functions";
import { RESEARCH_COUNTRIES, RESEARCH_MAX_TERMS, parseResearchTerms, type ResearchRow } from "../services/keyword-research";
import { formatDateTimeLocalized } from "@/i18n/runtime";

const TITLE = "Pesquisa de demanda — NINJA PROMAX";
const DESCRIPTION = "Veja quantas vezes por mês cada produto é buscado no Google em cada país, com tendência, concorrência e custo por clique.";

export const Route = createFileRoute("/demand-finder")({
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
  component: DemandFinderPage,
});

const countryName = (() => {
  let names: Intl.DisplayNames | null = null;
  try { names = new Intl.DisplayNames(["pt-BR"], { type: "region" }); } catch { names = null; }
  return (cc: string) => names?.of(cc) ?? cc;
})();

type Result = { country: string; currency: string | null; collectedAt: string; searched: ResearchRow[]; ideas: ResearchRow[] };

const fmt = (n: number | null) => (n == null ? "—" : n.toLocaleString("pt-BR"));
const bid = (r: ResearchRow, c: string | null) => (r.lowBid == null || r.highBid == null ? "—" : `${r.lowBid.toFixed(2).replace(".", ",")}–${r.highBid.toFixed(2).replace(".", ",")}${c ? ` ${c}` : ""}`);

function TrendTag({ t }: { t: ResearchRow["trend"] }) {
  if (t === "alta") return <span className="inline-flex items-center gap-1 text-emerald-300"><ArrowUpRight size={13} />subindo</span>;
  if (t === "baixa") return <span className="inline-flex items-center gap-1 text-orange-300"><ArrowDownRight size={13} />caindo</span>;
  if (t === "estavel") return <span className="inline-flex items-center gap-1 text-slate-300"><ArrowRight size={13} />estável</span>;
  return <span className="text-slate-500">sem dados</span>;
}

function Bars({ months }: { months: ResearchRow["months"] }) {
  if (!months.length) return <span className="text-xs text-slate-600">—</span>;
  const max = Math.max(...months.map((m) => m.value), 1);
  return (
    <div className="flex h-8 items-end gap-[2px]" aria-label="Buscas mês a mês">
      {months.map((m) => <div key={m.label} title={`${m.label}: ${m.value.toLocaleString("pt-BR")}`} className="w-1.5 rounded-sm bg-slate-400/70" style={{ height: `${Math.max(6, (m.value / max) * 100)}%` }} />)}
    </div>
  );
}

function Table({ rows, currency, caption }: { rows: ResearchRow[]; currency: string | null; caption: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="text-xs text-slate-500">
          <tr><th className="py-2 pr-3 font-medium">Palavra</th><th className="py-2 pr-3 font-medium">Buscas por mês</th><th className="py-2 pr-3 font-medium">Tendência</th><th className="py-2 pr-3 font-medium">Concorrência</th><th className="py-2 pr-3 font-medium">Lance topo da página</th><th className="py-2 font-medium">12 meses</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.term} className="border-t border-white/5">
              <td className="py-2 pr-3 text-white">{r.term}</td>
              <td className="py-2 pr-3 font-semibold text-white">{r.avgMonthlySearches == null ? <span className="font-normal text-slate-500">Google sem dados</span> : fmt(r.avgMonthlySearches)}</td>
              <td className="py-2 pr-3 text-xs"><TrendTag t={r.trend} /></td>
              <td className="py-2 pr-3 text-xs text-slate-300">{r.competition ?? "—"}</td>
              <td className="py-2 pr-3 text-xs text-slate-300">{bid(r, currency)}</td>
              <td className="py-2"><Bars months={r.months} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DemandFinderPage() {
  const [text, setText] = useState("");
  const [country, setCountry] = useState("BR");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const input = "mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-red-400/50";

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = parseResearchTerms(text);
    if (check.error) { setError(check.error); return; }
    setLoading(true); setError(null);
    try {
      const r = await researchKeywords({ data: { text, country } });
      if (r.status !== "ok") { setError(r.message); return; }
      setResult(r);
    } catch { setError("Não foi possível pesquisar agora. Confira se você está logada e tente de novo."); }
    finally { setLoading(false); }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 p-6 sm:p-8">
        <PageHeader eyebrow="NINJA DEMAND FINDER" title="Pesquisa de demanda" description="Quantas vezes por mês cada produto é buscado no Google, por país. Dados do Planejador do Google Ads: só leitura, sem anúncio e sem gasto." />

        <div className="mb-5"><TrendingNowBlock title="Em alta agora" /></div>

        <form onSubmit={search} className="ninja-panel grid gap-4 rounded-2xl p-5 sm:grid-cols-[1fr_220px]">
          <label className="text-xs text-slate-400">Produtos ou palavras (até {RESEARCH_MAX_TERMS}, um por linha ou separados por vírgula)
            <textarea className={input} rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={"air fryer\nfone bluetooth\ncurso de inglês"} />
          </label>
          <div className="flex flex-col gap-3">
            <label className="text-xs text-slate-400">País
              <select className={input} value={country} onChange={(e) => setCountry(e.target.value)}>
                {RESEARCH_COUNTRIES.map((c) => <option key={c} value={c}>{countryName(c)} ({c})</option>)}
              </select>
            </label>
            <button type="submit" disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50"><Search size={15} />{loading ? "Consultando o Google…" : "Pesquisar"}</button>
          </div>
          {error ? <p role="alert" className="text-sm text-orange-300 sm:col-span-2">{error}</p> : null}
        </form>

        {result ? (
          <>
            <section className="ninja-panel rounded-2xl p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold text-white">Suas palavras em {countryName(result.country)}</h2>
                <span className="rounded border border-white/15 px-2 py-0.5 font-mono text-[10px] tracking-wider text-slate-300">OBSERVADO · GOOGLE ADS</span>
              </div>
              <div className="mt-4"><Table rows={result.searched} currency={result.currency} caption="Palavras pesquisadas" /></div>
            </section>
            <section className="ninja-panel rounded-2xl p-5">
              <h2 className="text-lg font-semibold text-white">Ideias parecidas com mais buscas</h2>
              <p className="mt-1 text-xs text-slate-500">Sugestões do próprio Google para as suas palavras, da mais buscada para a menos buscada.</p>
              <div className="mt-4">{result.ideas.length ? <Table rows={result.ideas} currency={result.currency} caption="Ideias relacionadas" /> : <p className="text-sm text-slate-500">O Google não sugeriu outras palavras com volume.</p>}</div>
            </section>
            <p className="text-[11px] text-slate-500">Consultado em {formatDateTimeLocalized(result.collectedAt)}. Buscas por mês = média dos últimos 12 meses, arredondada pelo Google. Tendência = últimos 3 meses contra os 3 anteriores (±15% = estável). Lance = faixa que anunciantes pagam para aparecer no topo, na moeda da conta do Google Ads. Para ver o país no mapa, abra o <Link to="/radar" className="underline">Radar</Link>.</p>
          </>
        ) : null}
      </div>
    </AppShell>
  );
}
