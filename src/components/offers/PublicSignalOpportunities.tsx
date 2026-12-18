import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Lightbulb, RefreshCw, TrendingUp } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

type SignalRow = {
  id: string;
  source_id: string;
  signal_type: string;
  country_code: string | null;
  category: string | null;
  term: string;
  trend: string | null;
  value: number | string | null;
  unit: string | null;
  window_label: string | null;
  collected_at: string;
  methodology: string;
  source_type: string;
  source_url: string | null;
};
type SourceRow = { id: string; name: string; slug: string; site_url: string | null };
type Lead = { term: string; category: string; countryCode: string; latestAt: string; sources: string[]; urls: string[]; signalCount: number };

const TOPICS: Array<{ label: string; terms: string[] }> = [
  { label: "Educação e carreira", terms: ["concurso", "edital", "vestibular", "escola", "material escolar", "aula", "curso", "estudo", "idioma", "ingles", "salario", "aposentadoria", "carreira", "curriculo", "emprego", "trabalho", "professor"] },
  { label: "Tecnologia e produtividade", terms: ["inteligencia artificial", "chatgpt", "automacao", "software", "aplicativo", "planilha", "pix", "celular", "notebook", "galaxy", "iphone", "tecnologia"] },
  { label: "Casa e rotina", terms: ["casa", "limpeza", "cozinha", "receita", "decoracao", "organizacao", "organizar", "jardinagem", "reforma", "moveis"] },
  { label: "Beleza e estilo", terms: ["beleza", "cabelo", "maquiagem", "pele", "unha", "moda", "roupa", "perfume"] },
  { label: "Pets", terms: ["pet", "cachorro", "cachorros", "gato", "gatos", "racao", "veterinario"] },
  { label: "Viagem e lazer", terms: ["ferias", "viagem", "roteiro", "hotel", "passagem", "turismo", "camping"] },
  { label: "Esporte e atividade", terms: ["academia", "treino", "corrida", "ciclismo", "yoga", "pilates", "futebol"] },
];

const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
export function classifyPublicSignal(term: string): string | null {
  const normalized = fold(term);
  if (!normalized || normalized.length < 3) return null;
  return TOPICS.find((topic) => topic.terms.some((word) => normalized.includes(fold(word))))?.label ?? null;
}

function buildLeads(rows: SignalRow[], sources: SourceRow[]): Lead[] {
  const sourceNames = new Map(sources.map((source) => [source.id, source.name]));
  const groups = new Map<string, Lead>();
  for (const row of rows) {
    if (row.source_type !== "observado" || !row.term?.trim() || !row.country_code) continue;
    const category = classifyPublicSignal(row.term);
    if (!category) continue;
    const key = `${row.country_code}:${fold(row.term)}`;
    const lead = groups.get(key) ?? {
      term: row.term.trim(), category, countryCode: row.country_code,
      latestAt: row.collected_at, sources: [], urls: [], signalCount: 0,
    };
    lead.signalCount += 1;
    if (row.collected_at > lead.latestAt) lead.latestAt = row.collected_at;
    const sourceName = sourceNames.get(row.source_id);
    if (sourceName && !lead.sources.includes(sourceName)) lead.sources.push(sourceName);
    if (row.source_url && !lead.urls.includes(row.source_url)) lead.urls.push(row.source_url);
    groups.set(key, lead);
  }
  return [...groups.values()]
    .sort((a, b) => b.sources.length - a.sources.length || b.latestAt.localeCompare(a.latestAt) || b.signalCount - a.signalCount)
    .slice(0, 12);
}

/**
 * Displays traceable public-interest signals as research leads, never as validated products or sales.
 * Sources are read-only; no new offers are inserted automatically.
 */
export function PublicSignalOpportunities({ onUseSignal }: { onUseSignal?: (term: string, category: string, sources: string[]) => void }) {
  const query = useQuery({
    queryKey: ["public-signal-opportunities", "BR"],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const since = new Date(Date.now() - 14 * 86_400_000).toISOString();
      const [signals, sourceRows] = await Promise.all([
        supabase.from("radar_signals")
          .select("id, source_id, signal_type, country_code, category, term, trend, value, unit, window_label, collected_at, methodology, source_type, source_url")
          .eq("country_code", "BR")
          .eq("source_type", "observado")
          .in("signal_type", ["busca", "interesse", "video", "oferta", "best_seller"])
          .gte("collected_at", since)
          .order("collected_at", { ascending: false })
          .limit(1500),
        supabase.from("radar_sources").select("id, name, slug, site_url"),
      ]);
      if (signals.error) throw signals.error;
      if (sourceRows.error) throw sourceRows.error;
      return buildLeads((signals.data ?? []) as SignalRow[], (sourceRows.data ?? []) as SourceRow[]);
    },
  });

  return (
    <section className="mt-6 rounded-2xl border border-emerald-400/20 bg-emerald-400/[.035] p-4" aria-label="Pistas públicas de mercado">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] tracking-[.2em] text-emerald-300">MULTIFONTE · DADOS PÚBLICOS</p>
          <h2 className="mt-1 flex items-center gap-2 text-sm font-semibold text-white"><TrendingUp size={16} />Pistas de mercado para pesquisar</h2>
          <p className="mt-1 max-w-3xl text-xs text-slate-400">Cruzamos sinais recentes de busca, interesse e conteúdo de fontes públicas. São pistas de demanda — não comprovam produto, compra, faturamento ou baixa concorrência.</p>
        </div>
        <button type="button" onClick={() => void query.refetch()} className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-white/10 px-3 text-xs text-slate-300" disabled={query.isFetching}>
          <RefreshCw size={13} className={query.isFetching ? "animate-spin" : ""} />Atualizar sinais
        </button>
      </div>
      {query.isLoading ? <p className="mt-4 text-sm text-slate-400">Consultando fontes públicas recentes…</p> : query.error ? (
        <p role="status" className="mt-4 rounded-lg border border-amber-400/20 p-3 text-xs text-amber-200">Não foi possível consultar os sinais agora. O calendário e as ideias salvas continuam disponíveis.</p>
      ) : !query.data?.length ? (
        <div className="mt-4 rounded-lg border border-white/10 p-3 text-xs text-slate-400">
          Nenhuma pista comercial foi classificada nos registros consultados. O Radar continua mostrando os sinais brutos nas fontes; amplie a janela ou refine os temas antes de concluir que não há oportunidade.
          <Link to="/radar" search={{ aba: "fontes" }} className="ml-1 inline-flex items-center gap-1 text-emerald-300 underline">Ver fontes <ExternalLink size={11} /></Link>
        </div>
      ) : (
        <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {query.data.map((lead) => (
            <article key={`${lead.countryCode}:${fold(lead.term)}`} className="rounded-xl border border-white/10 bg-black/20 p-3">
              <div className="flex flex-wrap items-center gap-1 text-[10px]">
                <span className="rounded border border-emerald-300/25 px-1.5 py-0.5 text-emerald-200">SINAL OBSERVADO</span>
                <span className="text-slate-500">{lead.category} · {lead.countryCode}</span>
              </div>
              <h3 className="mt-2 break-words text-sm font-semibold text-white">{lead.term}</h3>
              <p className="mt-1 text-[11px] text-slate-400">{lead.sources.length ? lead.sources.join(" · ") : "Fonte pública"} · {lead.signalCount} registro(s)</p>
              <p className="mt-1 text-[10px] text-slate-500">Atualizado em {new Date(lead.latestAt).toLocaleString("pt-BR")}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {lead.urls[0] ? <a href={lead.urls[0]} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-white/10 px-2 text-[11px] text-slate-300"><ExternalLink size={11} />Ver origem</a> : null}
                {onUseSignal ? <button type="button" onClick={() => onUseSignal(lead.term, lead.category, lead.sources)} className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-emerald-300/10 px-2 text-[11px] text-emerald-100 hover:bg-emerald-300/20"><Lightbulb size={12} />Gerar hipótese</button> : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
