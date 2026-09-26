import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { FileImage, Film, Search, Sparkles, TrendingUp, Upload, X } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";

type Asset = {
  id: string;
  name: string;
  type: "image" | "video";
  platform: "Meta" | "Google" | "TikTok" | "YouTube";
  country: string;
  score: number;
  tags: string[];
  summary: string;
  color: string;
  uploadedAt: string;
};

const initialAssets: Asset[] = [
  {
    id: "a-1",
    name: "Offer ladder BR",
    type: "image",
    platform: "Meta",
    country: "BR",
    score: 96,
    tags: ["low-ticket", "pain-point", "offer-ladder"],
    summary: "Estrutura de oferta com prova social e CTA direto para checkout.",
    color: "from-red-500/50 via-orange-500/20 to-black",
    uploadedAt: "Hoje",
  },
  {
    id: "a-2",
    name: "Pain point carousel",
    type: "image",
    platform: "Google",
    country: "US",
    score: 92,
    tags: ["carousel", "hooks", "problem-agitation"],
    summary: "Sequência de slides com gatilho de dor e prova imediata.",
    color: "from-cyan-500/40 via-sky-500/20 to-black",
    uploadedAt: "2h",
  },
  {
    id: "a-3",
    name: "UGC creator pitch",
    type: "video",
    platform: "TikTok",
    country: "MX",
    score: 89,
    tags: ["ugc", "creator", "native"],
    summary: "Vídeo curto com explicação de oferta em 8 segundos.",
    color: "from-fuchsia-500/40 via-violet-500/20 to-black",
    uploadedAt: "1d",
  },
  {
    id: "a-4",
    name: "Demo dashboard hook",
    type: "image",
    platform: "Meta",
    country: "ES",
    score: 88,
    tags: ["saas", "dashboard", "retention"],
    summary: "Visual com promessa de automação e redução de esforço.",
    color: "from-purple-500/40 via-indigo-500/20 to-black",
    uploadedAt: "3d",
  },
  {
    id: "a-5",
    name: "Scarcity trigger",
    type: "image",
    platform: "Google",
    country: "BR",
    score: 85,
    tags: ["urgency", "limited-spots", "fomo"],
    summary: "Timer visual com contador de vagas + prova social em tempo real.",
    color: "from-amber-500/40 via-yellow-500/20 to-black",
    uploadedAt: "1w",
  },
];

export const Route = createFileRoute("/ad-library")({ component: AdLibraryPage });

function AdLibraryPage() {
  const [assets, setAssets] = useState<Asset[]>(initialAssets);
  const [query, setQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState<string>("ALL");
  const [countryFilter, setCountryFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<"score" | "recent">("score");

  const filtered = useMemo(() => {
    let result = assets.filter((a) => {
      const matchesQuery =
        a.name.toLowerCase().includes(query.toLowerCase()) ||
        a.summary.toLowerCase().includes(query.toLowerCase()) ||
        a.tags.some((tag) => tag.toLowerCase().includes(query.toLowerCase()));
      const matchesPlatform = platformFilter === "ALL" || a.platform === platformFilter;
      const matchesCountry = countryFilter === "ALL" || a.country === countryFilter;
      return matchesQuery && matchesPlatform && matchesCountry;
    });

    if (sortBy === "score") {
      result.sort((a, b) => b.score - a.score);
    } else {
      result.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
    }

    return result;
  }, [assets, query, platformFilter, countryFilter, sortBy]);

  const platforms = ["ALL", ...new Set(assets.map((a) => a.platform))];
  const countries = ["ALL", ...new Set(assets.map((a) => a.country))];

  const scoreColor = (score: number) => {
    if (score >= 90) return "text-emerald-400";
    if (score >= 80) return "text-amber-400";
    return "text-orange-400";
  };

  const getScoreBg = (score: number) => {
    if (score >= 90) return "from-emerald-500/20 to-emerald-500/5";
    if (score >= 80) return "from-amber-500/20 to-amber-500/5";
    return "from-orange-500/20 to-orange-500/5";
  };

  return (
    <AppShell>
      <main className="ninja-system-init ninja-scan mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <div className="mb-3">
          <span className="ninja-live">CREATIVE INTELLIGENCE</span>
        </div>

        <PageHeader
          eyebrow="NINJA AD LIBRARY"
          title="Hub de criativos inteligentes"
          description="Biblioteca centralizada de anúncios com score de potencial, filtros por mercado/plataforma e resumos automáticos. Apenas criativos reais são catalogados."
        />

        {/* Filtros e busca */}
        <section className="mt-6 rounded-2xl border border-red-400/20 bg-black/25 p-5">
          <div className="grid gap-4">
            {/* Busca */}
            <div className="relative">
              <Search size={16} className="absolute left-3 top-3.5 text-slate-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por nome, tag ou descrição..."
                className="w-full rounded-lg border border-white/10 bg-black/30 pl-9 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none"
              />
            </div>

            {/* Filtros */}
            <div className="grid gap-3 sm:grid-cols-3">
              <select
                value={platformFilter}
                onChange={(e) => setPlatformFilter(e.target.value)}
                className="rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none"
              >
                {platforms.map((p) => (
                  <option key={p} value={p}>
                    {p === "ALL" ? "Todas as plataformas" : p}
                  </option>
                ))}
              </select>

              <select
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                className="rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none"
              >
                {countries.map((c) => (
                  <option key={c} value={c}>
                    {c === "ALL" ? "Todos os mercados" : c}
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as "score" | "recent")}
                className="rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none"
              >
                <option value="score">Ordenar por score</option>
                <option value="recent">Mais recentes</option>
              </select>
            </div>
          </div>
        </section>

        {/* Grid de criativos */}
        <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.length > 0 ? (
            filtered.map((asset) => (
              <article
                key={asset.id}
                className={`group overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br ${asset.color} p-4 transition hover:border-red-400/30`}
              >
                {/* Preview area */}
                <div className="relative aspect-video overflow-hidden rounded-lg bg-black/40 mb-4">
                  <div className="flex h-full w-full items-center justify-center">
                    {asset.type === "video" ? (
                      <Film size={32} className="text-slate-500" />
                    ) : (
                      <FileImage size={32} className="text-slate-500" />
                    )}
                  </div>
                  <span className="absolute top-2 right-2 rounded-full bg-black/70 px-2 py-1 text-[9px] font-medium uppercase text-white">
                    {asset.type}
                  </span>
                </div>

                {/* Score badge */}
                <div className={`mb-3 rounded-lg bg-gradient-to-r ${getScoreBg(asset.score)} p-3`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-300">SCORE</span>
                    <span className={`text-lg font-bold ${scoreColor(asset.score)}`}>{asset.score}</span>
                  </div>
                </div>

                {/* Conteúdo */}
                <h3 className="font-semibold text-white text-sm">{asset.name}</h3>
                <p className="mt-2 text-xs text-slate-400 line-clamp-2">{asset.summary}</p>

                {/* Tags */}
                <div className="mt-3 flex flex-wrap gap-1">
                  {asset.tags.slice(0, 2).map((tag) => (
                    <span key={tag} className="rounded-full bg-red-500/20 px-2 py-1 text-[9px] text-red-200">
                      {tag}
                    </span>
                  ))}
                  {asset.tags.length > 2 && (
                    <span className="rounded-full bg-slate-500/20 px-2 py-1 text-[9px] text-slate-300">+{asset.tags.length - 2}</span>
                  )}
                </div>

                {/* Metadata */}
                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[10px] text-slate-500">
                  <span>{asset.platform}</span>
                  <span>{asset.country}</span>
                  <span>{asset.uploadedAt}</span>
                </div>

                {/* CTA */}
                <button
                  type="button"
                  className="mt-3 w-full rounded-lg bg-red-500 px-3 py-2 text-xs font-medium text-white transition hover:bg-red-400"
                >
                  <TrendingUp size={12} className="mr-1 inline" />
                  Usar em campanha
                </button>
              </article>
            ))
          ) : (
            <div className="col-span-full rounded-2xl border border-dashed border-white/15 p-10 text-center">
              <FileImage size={32} className="mx-auto mb-3 text-slate-600" />
              <p className="text-sm text-slate-500">Nenhum criativo encontrado com os filtros selecionados.</p>
            </div>
          )}
        </section>

        {/* Resumo */}
        <p className="mt-6 text-center text-xs text-slate-600">
          Exibindo {filtered.length} de {assets.length} criativos • filtro ativo: {query || "nenhum"}
        </p>
      </main>
    </AppShell>
  );
}
