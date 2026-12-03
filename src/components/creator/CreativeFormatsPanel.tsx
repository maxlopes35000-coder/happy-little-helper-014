import { useEffect, useMemo, useState } from "react";
import { Bookmark, CheckCircle2, Search, Sparkles, Wand2 } from "lucide-react";
import {
  CREATIVE_BEST_PRACTICES,
  type CreativeFormat,
  type FunnelStage,
} from "@/services/creative-formats-20";
import {
  RECEIVED_FORMAT_NAMES_40,
  RECEIVED_NAME_KIND_LABEL,
  CREATIVE_FORMATS_ALL,
  filterAllCreativeFormats,
  formatLibraryOf,
  libraryCounts,
  receivedNamesFor,
  type FormatLibrary,
} from "@/services/creative-formats-library";
import type { CreativeRecommendation } from "@/services/creative-offer-engine";

const FAV_KEY = "ninja_creative_formats_favorites_v1";
const STAGES: (FunnelStage | "TODOS")[] = ["TODOS", "TOPO", "MEIO", "FUNDO"];
const COUNTS = libraryCounts();
const LIBRARIES: { id: FormatLibrary | "TODAS"; label: string }[] = [
  { id: "TODAS", label: `Todas (${COUNTS.total})` },
  { id: "VALIDADOS", label: `Validados (${COUNTS.validated})` },
  { id: "ESTRATEGICA", label: `Estratégicas (${COUNTS.strategic})` },
];

export function CreativeFormatsPanel({
  recommendations,
  selectedFormatId,
  onSelectFormat,
  onGeneratePrompt,
}: {
  recommendations: CreativeRecommendation[];
  selectedFormatId: string;
  onSelectFormat: (format: CreativeFormat) => void;
  onGeneratePrompt: (format: CreativeFormat) => void;
}) {
  const [stage, setStage] = useState<FunnelStage | "TODOS">("TODOS");
  const [query, setQuery] = useState("");
  const [library, setLibrary] = useState<FormatLibrary | "TODAS">("TODAS");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(FAV_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setFavorites(parsed.filter((x): x is string => typeof x === "string"));
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleFav = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(FAV_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const recMap = useMemo(() => new Map(recommendations.map((r) => [r.format.id, r])), [recommendations]);

  const formats = useMemo(() => {
    const base = filterAllCreativeFormats({ stage, query, library });
    return onlyFavorites ? base.filter((f) => favorites.includes(f.id)) : base;
  }, [stage, query, library, onlyFavorites, favorites]);
  const nameOf = (id: string | null) => CREATIVE_FORMATS_ALL.find((f) => f.id === id);

  return (
    <div className="space-y-6">
      {/* Recomendações explicáveis para o produto */}
      <section className="rounded-2xl border border-white/10 bg-[#0D0E12] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Seleção explicável · 3 a 5 formatos</p>
            <h2 className="mt-1 text-base font-semibold text-white">Formatos recomendados para o produto atual</h2>
          </div>
          <span className="rounded-full border border-white/10 px-3 py-1 text-[11px] text-slate-300">
            {recommendations.length} recomendados · origem: contexto real
          </span>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {recommendations.map((rec) => (
            <article key={rec.format.id} className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#050508] p-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">
                    #{String(rec.format.number).padStart(2, "0")} · {rec.format.name}
                  </span>
                  <span className="rounded border border-white/15 px-2 py-0.5 text-[10px] text-slate-300">
                    {rec.originSeal}
                  </span>
                </div>
                <p className="text-xs text-slate-300">{rec.justification}</p>
                <p className="rounded-lg border border-white/5 bg-white/[0.02] p-2 text-xs text-slate-200">
                  <strong className="text-slate-400">Headline sugerida:</strong> {rec.headline}
                </p>
                {rec.warnings.length > 0 ? (
                  <p className="text-[11px] text-amber-300">{rec.warnings[0]}</p>
                ) : null}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onGeneratePrompt(rec.format)}
                  className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 text-xs font-medium text-white hover:bg-white/15"
                >
                  <Wand2 className="h-3.5 w-3.5" /> Gerar prompt
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Filtros da biblioteca completa */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar entre as 43 fichas, também pelos nomes em inglês (ex.: Whiteboard, iPhone Notes)..."
              aria-label="Buscar formatos de criativos"
              className="h-11 w-full rounded-xl border border-white/10 bg-[#0D0E12] pl-9 pr-3 text-sm text-white placeholder:text-slate-500"
            />
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por etapa do funil">
            {STAGES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStage(s)}
                className={`min-h-10 rounded-xl border px-3 text-xs font-medium transition ${
                  stage === s ? "border-white/35 bg-white/10 text-white" : "border-white/10 text-slate-400 hover:text-white"
                }`}
              >
                {s === "TODOS" ? "Todas as etapas" : s}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setOnlyFavorites((v) => !v)}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium ${
                onlyFavorites ? "border-amber-400/50 bg-amber-500/10 text-amber-200" : "border-white/10 text-slate-400 hover:text-white"
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" /> Favoritos ({favorites.length})
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por biblioteca">
          {LIBRARIES.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setLibrary(l.id)}
              aria-pressed={library === l.id}
              className={`min-h-10 rounded-xl border px-3 text-xs font-medium transition ${
                library === l.id ? "border-white/35 bg-white/10 text-white" : "border-white/10 text-slate-400 hover:text-white"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-slate-400">
          Validados: 20 formatos com referência externa. Estratégicas: 23 fichas novas organizadas a partir da sua lista de 40 nomes —
          HIPÓTESE, sem benchmark; valide com teste próprio antes de escalar.
        </p>

        {/* Grade das 43 fichas */}
        {formats.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/10 p-6 text-center text-sm text-slate-400">
            Nenhum formato encontrado para o filtro atual.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {formats.map((f) => {
              const isSelected = f.id === selectedFormatId;
              const isFav = favorites.includes(f.id);
              const isRec = recMap.has(f.id);
              return (
                <article
                  key={f.id}
                  className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                    isSelected ? "border-white/40 bg-white/[0.06]" : "border-white/10 bg-[#0D0E12]"
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-mono text-slate-400">
                          FICHA #{String(f.number).padStart(2, "0")} ·{" "}
                          {formatLibraryOf(f) === "VALIDADOS" ? "VALIDADO" : "ESTRATÉGICA · HIPÓTESE"}
                        </span>
                        <h3 className="text-sm font-semibold text-white">{f.name}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleFav(f.id)}
                        aria-label={isFav ? `Remover ${f.name} dos favoritos` : `Favoritar ${f.name}`}
                        className={`rounded-lg border p-1.5 ${isFav ? "border-amber-400/50 text-amber-300" : "border-white/10 text-slate-500 hover:text-white"}`}
                      >
                        <Bookmark className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5 text-[10px]">
                      {f.funnelStages.map((fs) => (
                        <span key={fs} className="rounded-full border border-white/15 px-2 py-0.5 text-slate-200">
                          {fs}
                        </span>
                      ))}
                      {isRec ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-200">
                          <Sparkles className="h-2.5 w-2.5" /> Recomendado
                        </span>
                      ) : null}
                    </div>

                    <p className="text-xs text-slate-300">{f.description}</p>
                    {receivedNamesFor(f.id).length > 0 ? (
                      <p className="text-[10px] text-slate-500">
                        Também chamado: {receivedNamesFor(f.id).map((r) => r.received).join(", ")}
                      </p>
                    ) : null}
                    <p className="text-[11px] text-slate-400">
                      <strong className="text-slate-300">Por que funciona:</strong> {f.whyItWorks}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      <strong className="text-slate-300">Exemplo:</strong> “{f.headlineExample}”
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {f.externalBenchmark.label} · Fonte: {f.externalBenchmark.source}
                    </p>
                    {f.evidenceRequirements.requiresRealProof || f.evidenceRequirements.requiresAuthority || f.evidenceRequirements.requiresRealDeadlineOrPrice ? (
                      <p className="rounded-lg border border-amber-500/20 bg-amber-500/5 px-2.5 py-1.5 text-[11px] text-amber-200">
                        {f.evidenceRequirements.note}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectFormat(f)}
                      className={`inline-flex min-h-9 flex-1 items-center justify-center gap-1 rounded-lg border px-3 text-xs ${
                        isSelected ? "border-white/40 bg-white/15 text-white" : "border-white/15 text-slate-200 hover:bg-white/5"
                      }`}
                    >
                      {isSelected ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
                      {isSelected ? "Selecionado" : "Selecionar"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onGeneratePrompt(f)}
                      className="inline-flex min-h-9 flex-1 items-center justify-center gap-1 rounded-lg border border-white/25 bg-white/10 px-3 text-xs font-medium text-white hover:bg-white/20"
                    >
                      <Wand2 className="h-3.5 w-3.5" /> Gerar prompt
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Onde cada um dos 40 nomes recebidos vive */}
        <details className="rounded-2xl border border-white/10 bg-[#0D0E12] p-4">
          <summary className="cursor-pointer text-xs font-semibold uppercase tracking-[0.15em] text-slate-300">
            Os 40 nomes recebidos: {COUNTS.fichas} fichas · {COUNTS.aliases} outros nomes · {COUNTS.variations} variações · {COUNTS.markers} apresentação/produção
          </summary>
          <ul className="mt-3 grid gap-1.5 text-xs text-slate-300 md:grid-cols-2">
            {RECEIVED_FORMAT_NAMES_40.map((r) => {
              const target = nameOf(r.targetId);
              return (
                <li key={r.n} className="min-w-0 rounded-lg border border-white/5 px-2.5 py-1.5">
                  <span className="font-mono text-slate-500">{String(r.n).padStart(2, "0")}</span>{" "}
                  <strong className="text-white">{r.received}</strong> — {RECEIVED_NAME_KIND_LABEL[r.kind]}
                  {target ? ` #${String(target.number).padStart(2, "0")} ${target.name}` : ""}. <span className="text-slate-500">{r.note}</span>
                </li>
              );
            })}
          </ul>
        </details>

        {/* Boas práticas visuais */}
        <details className="rounded-2xl border border-white/10 bg-[#0D0E12] p-4">
          <summary className="cursor-pointer text-xs font-semibold uppercase tracking-[0.15em] text-slate-300">
            Boas práticas visuais e proporções (4:5 · 9:16 · 1:1)
          </summary>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs text-slate-300">
            {CREATIVE_BEST_PRACTICES.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </details>
      </section>
    </div>
  );
}