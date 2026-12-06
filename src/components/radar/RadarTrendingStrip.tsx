import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { listTrendingProducts } from "@/lib/radar-products.functions";
import { rankTrending } from "@/services/radar/evidence-light";

const LIGHT_CLASS = { verde: "bg-[#2FBF71]", amarelo: "bg-[#FF9F1C]", vermelho: "bg-[#FF4D4D]", cinza: "bg-radar-muted" } as const;

export function RadarTrendingStrip({ projectId, demo, onSelectCountry }: { projectId?: string | undefined; demo: boolean; onSelectCountry: (iso: string) => void }) {
  const fetchRows = useServerFn(listTrendingProducts);
  const [all, setAll] = useState(false);
  const q = useQuery({ queryKey: ["radar-trending", projectId], enabled: !!projectId && !demo, queryFn: () => fetchRows({ data: { projectId: projectId! } }) });
  if (demo) return null;
  const cards = rankTrending(q.data?.rows ?? []);
  const shown = all ? cards : cards.slice(0, 8);

  return (
    <section className="mt-4 border border-radar-line bg-radar-surface p-3" aria-label="Em alta agora">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[10px] tracking-[.18em] text-radar-muted">EM ALTA AGORA</p>
        {cards.length > 8 ? <button type="button" className="text-xs underline" onClick={() => setAll((v) => !v)}>{all ? "Ver menos" : `Ver todos (${cards.length})`}</button> : null}
      </div>
      {!projectId ? <p className="mt-2 text-xs text-radar-muted">Escolha um projeto para ver os produtos.</p>
        : q.isLoading ? <div className="mt-2 h-24 animate-pulse border border-radar-line" aria-busy />
        : q.error || q.data?.error ? <p role="alert" className="mt-2 text-xs text-radar-danger">{q.data?.error ?? "Não foi possível ler os produtos agora."} <button type="button" className="underline" onClick={() => void q.refetch()}>Tentar de novo</button></p>
        : !cards.length ? <p className="mt-2 text-xs text-radar-muted">Nenhum produto ainda. Toque num país no globo e use "Cadastrar produto" — as plataformas de afiliado não entregam ranking por conta própria.</p>
        : (
          <ul className="mt-2 flex flex-col gap-2 sm:flex-row sm:overflow-x-auto sm:pb-1">
            {shown.map((c) => {
              const link = (() => { try { const u = new URL(c.affiliate_url ?? ""); return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null; } catch { return null; } })();
              return (
              <li key={c.id} className="min-w-0 border border-radar-line p-2 text-xs sm:w-56 sm:shrink-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="border border-radar-line px-1 font-mono text-[10px]">{c.product_kind === "info" ? "DIGITAL" : "FÍSICO"}</span>
                  <span className="font-mono text-[10px] text-radar-muted">{c.origin === "OBSERVED" ? "OBSERVADO" : "MANUAL"}</span>
                </div>
                <p className="mt-1 line-clamp-2 font-medium text-radar-silver-bright">{c.title}</p>
                <p className="text-radar-muted">{c.country_code} · {c.price != null ? `${c.price} ${c.currency ?? ""}` : "preço desconhecido"}</p>
                <p className="mt-1 flex items-center gap-1" title={`Régua de evidência (ESTIMADA): ${c.evidence.rule}`}>
                  {[1, 2, 3, 4, 5].map((n) => <span key={n} className={`h-1.5 w-1.5 rounded-full ${n <= c.evidence.level ? "bg-radar-silver-bright" : "bg-radar-line"}`} />)}
                  <span className="ml-1 text-[10px] text-radar-muted">{c.evidence.level}/5</span>
                </p>
                {c.evidence.weak ? <p className="text-[10px] text-[#FF9F1C]">Evidência fraca: teste pequeno, se for testar.</p> : null}
                <p className="mt-1 flex items-center gap-1 text-[10px] text-radar-muted" title="Semáforo ESTIMADO">
                  <span className={`h-2 w-2 rounded-full ${LIGHT_CLASS[c.light.color]}`} />
                  {c.light.color === "cinza" ? "Cinza: faltam procura, tendência e concorrência." : c.light.color}
                </p>
                <p className="text-[10px] text-radar-muted">Entrou no radar em {new Date(c.created_at).toLocaleDateString("pt-BR")}</p>
                <div className="mt-1 flex flex-wrap gap-2">
                  <button type="button" className="underline" onClick={() => onSelectCountry(c.country_code)}>Ver no globo</button>
                  {link ? <a href={link} target="_blank" rel="noopener noreferrer nofollow" className="underline">Abrir produto</a> : null}
                </div>
              </li>
              );
            })}
          </ul>
        )}
    </section>
  );
}
