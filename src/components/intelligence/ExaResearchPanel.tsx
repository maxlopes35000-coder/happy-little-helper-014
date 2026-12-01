import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, Loader2, Search, ShieldAlert, Sparkles, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getExaControlStatus, runExaResearch } from "@/lib/exa.functions";
import type { ExaSearchOutcome } from "@/lib/exa.server";
import {
  INFOPRODUCT_TYPES,
  type ExaResearchMode,
} from "@/services/intelligence/exa-provider";

type Props = {
  mode: Extract<ExaResearchMode, "produtora" | "radar" | "criativos">;
  title?: string;
  subtitle?: string;
};

export function ExaResearchPanel({ mode, title, subtitle }: Props) {
  const fetchStatus = useServerFn(getExaControlStatus);
  const execSearch = useServerFn(runExaResearch);

  const statusQ = useQuery({
    queryKey: ["exa-control-status"],
    queryFn: () => fetchStatus(),
    staleTime: 60_000,
    retry: false,
  });

  const [query, setQuery] = useState("");
  const [niche, setNiche] = useState("");
  const [country, setCountry] = useState("BR");
  const [language, setLanguage] = useState("pt-BR");
  const [productType, setProductType] = useState<string>(INFOPRODUCT_TYPES[0]);
  const [audience, setAudience] = useState("");
  const [pain, setPain] = useState("");
  const [priceBand, setPriceBand] = useState("");
  const [loading, setLoading] = useState(false);
  const [outcome, setOutcome] = useState<ExaSearchOutcome | null>(null);

  const st = statusQ.data;
  const lightDot =
    st?.light === "verde"
      ? "bg-emerald-400"
      : st?.light === "amarelo"
        ? "bg-amber-400"
        : "bg-red-500";

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() && !niche.trim()) return;
    setLoading(true);
    try {
      const payload: Partial<import("@/services/intelligence/exa-provider").ExaSearchRequest> = {
        mode,
        query: query.trim() || niche.trim(),
      };
      if (niche.trim()) payload.niche = niche.trim();
      if (country.trim()) payload.country = country.trim();
      if (language.trim()) payload.language = language.trim();
      if (mode === "produtora" && productType) payload.productType = productType;
      if (audience.trim()) payload.audience = audience.trim();
      if (pain.trim()) payload.pain = pain.trim();
      if (priceBand.trim()) payload.priceBand = priceBand.trim();
      const res = await execSearch({
        data: payload,
      });
      setOutcome(res);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-2xl border border-border bg-card/75 p-4 sm:p-5" aria-label="Pesquisa de mercado Exa AI">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] tracking-[.18em] text-muted-foreground">EXA AI // PESQUISA MULTIFONTE</p>
          <h3 className="mt-1 flex items-center gap-2 text-base font-semibold text-foreground">
            <Sparkles size={16} className="text-primary" />
            {title ?? (mode === "produtora" ? "Pesquisa de Infoprodutos e Dores (Exa AI)" : "Pesquisa Web de Oportunidades (Exa AI)")}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {subtitle ?? "Busca páginas públicas, dores, posicionamentos e gera TOP 5 explicável sem inventar volume de vendas."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-2.5 py-1 font-mono text-[10px] text-foreground">
            <span className={`h-2 w-2 rounded-full ${lightDot}`} aria-hidden="true" />
            {st ? st.statusLabel : "VERIFICANDO FONTE…"}
          </span>
          <Link to="/integrations" className="text-xs text-muted-foreground underline hover:text-foreground">
            Painel Exa
          </Link>
        </div>
      </div>

      <form onSubmit={(e) => void handleSearch(e)} className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tema, palavra-chave ou dor do público…"
          aria-label="Consulta Exa AI"
          className="h-10 rounded-md border border-border bg-background px-3 text-xs text-foreground sm:col-span-2"
        />
        <input
          value={niche}
          onChange={(e) => setNiche(e.target.value)}
          placeholder="Nicho (ex.: finanças, produtividade)"
          aria-label="Nicho"
          className="h-10 rounded-md border border-border bg-background px-3 text-xs text-foreground"
        />
        {mode === "produtora" ? (
          <select
            value={productType}
            onChange={(e) => setProductType(e.target.value)}
            aria-label="Tipo de infoproduto"
            className="h-10 rounded-md border border-border bg-background px-3 text-xs text-foreground"
          >
            {INFOPRODUCT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        ) : (
          <input
            value={priceBand}
            onChange={(e) => setPriceBand(e.target.value)}
            placeholder="Faixa de preço (ex.: R$ 27–97)"
            aria-label="Faixa de preço"
            className="h-10 rounded-md border border-border bg-background px-3 text-xs text-foreground"
          />
        )}
        <input
          value={audience}
          onChange={(e) => setAudience(e.target.value)}
          placeholder="Público-alvo (opcional)"
          aria-label="Público-alvo"
          className="h-10 rounded-md border border-border bg-background px-3 text-xs text-foreground"
        />
        <input
          value={pain}
          onChange={(e) => setPain(e.target.value)}
          placeholder="Dor específica (opcional)"
          aria-label="Dor específica"
          className="h-10 rounded-md border border-border bg-background px-3 text-xs text-foreground"
        />
        <div className="flex gap-2">
          <select value={country} onChange={(e) => setCountry(e.target.value)} aria-label="País" className="h-10 flex-1 rounded-md border border-border bg-background px-2 text-xs text-foreground">
            <option value="BR">Brasil</option>
            <option value="US">EUA</option>
            <option value="PT">Portugal</option>
            <option value="GLOBAL">Global</option>
          </select>
          <select value={language} onChange={(e) => setLanguage(e.target.value)} aria-label="Idioma" className="h-10 flex-1 rounded-md border border-border bg-background px-2 text-xs text-foreground">
            <option value="pt-BR">Português</option>
            <option value="en">Inglês</option>
            <option value="es">Espanhol</option>
          </select>
        </div>
        <Button type="submit" disabled={loading || (!query.trim() && !niche.trim())} className="h-10">
          {loading ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
          Pesquisar na Exa
        </Button>
      </form>

      {outcome && !outcome.ok ? (
        <div role="status" className="mt-4 rounded-xl border border-amber-400/30 bg-amber-500/5 p-3.5 text-xs">
          <p className="flex items-center gap-2 font-semibold text-amber-200">
            <ShieldAlert size={14} /> {outcome.label}
          </p>
          <p className="mt-1 text-muted-foreground">{outcome.message}</p>
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            Fallback automático: {outcome.fallbackProviders.slice(0, 5).join(", ")} · {outcome.fallbackReason}
          </p>
        </div>
      ) : null}

      {outcome && outcome.ok ? (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <span>Fonte: <strong className="text-foreground">Exa AI (OBSERVADO_WEB)</strong> · {outcome.results.length} resultado(s){outcome.cached ? " · cache" : ""}</span>
            <span>Presença na web não comprova vendas reais.</span>
          </div>

          {outcome.top5.length ? (
            <div className="space-y-2">
              <p className="flex items-center gap-1.5 font-mono text-[11px] tracking-[.14em] text-foreground">
                <Trophy size={13} className="text-primary" /> TOP {outcome.top5.length} OPORTUNIDADES (ESTIMATIVA INTERNA)
              </p>
              <ol className="grid gap-2.5 lg:grid-cols-2">
                {outcome.top5.map((op) => (
                  <li key={op.id} className="rounded-xl border border-border bg-background/50 p-3 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-foreground">#{op.rank} {op.name}</p>
                      <span className="shrink-0 rounded border border-border px-2 py-0.5 font-mono text-[10px] text-foreground">
                        {op.internalScore}/100 · {op.seal}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-muted-foreground">{op.description}</p>
                    <p className="mt-1.5 text-[11px] text-foreground">{op.whyRanked}</p>
                    {op.sourcesConsulted[0] ? (
                      <a href={op.sourcesConsulted[0].url} target="_blank" rel="noreferrer" className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-primary underline">
                        {op.sourcesConsulted[0].domain} <ExternalLink size={11} />
                      </a>
                    ) : null}
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

          {outcome.creativeIntelligence ? (
            <div className="rounded-xl border border-border bg-background/40 p-3.5 text-xs">
              <p className="font-mono text-[10px] tracking-[.14em] text-muted-foreground">INTELIGÊNCIA DE CRIATIVOS · OBSERVADO VS. SUGESTÃO ORIGINAL</p>
              <p className="mt-1 text-[11px] text-amber-200">{outcome.creativeIntelligence.conversionDisclaimer}</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <div>
                  <p className="font-semibold text-foreground">Ângulos sugeridos (autoral)</p>
                  <ul className="mt-1 space-y-1 text-muted-foreground">
                    {outcome.creativeIntelligence.angles.map((a) => <li key={a}>• {a}</li>)}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-foreground">Ganchos de anúncio (autoral)</p>
                  <ul className="mt-1 space-y-1 text-muted-foreground">
                    {outcome.creativeIntelligence.adHooks.map((h) => <li key={h}>• {h}</li>)}
                  </ul>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}