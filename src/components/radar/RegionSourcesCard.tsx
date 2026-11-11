/** A13 — "De onde vem o dado aqui": semáforo, por quê e cada fonte do país clicado. Só linhas reais; demo nunca entra. */
import { useMemo } from "react";
import type { GlobePoint } from "@/services/radar/globe-points";
import { luzesPorPais, SEMAFORO_AVISO, SEMAFORO_HEX, SEMAFORO_SIMBOLO } from "@/services/radar/region-light";

const CAMADA: Record<string, string> = { ofertas: "Ofertas (MANUAL)", interesse: "Wikipédia", datas: "Feriados", video: "YouTube", busca: "Busca Google / Mercado Livre", anuncios: "Anúncios (Meta UE / importados)", vendas: "Minhas vendas" };
const idade = (iso: string | null, now: Date) => { if (!iso) return "sem data"; const m = Math.round((now.getTime() - Date.parse(iso)) / 60000); return m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.round(m / 60)} h` : `há ${Math.round(m / 1440)} dia(s)`; };

export function RegionSourcesCard({ iso2, points, now }: { iso2: string; points: GlobePoint[]; now: Date }) {
  const mine = useMemo(() => points.filter((p) => p.iso2 === iso2 && !p.demo), [points, iso2]);
  const luz = useMemo(() => luzesPorPais(mine, now)[0], [mine, now]);
  return (
    <section className="mb-3 border border-radar-line bg-radar-bg/70 p-3 text-xs" aria-label="Fontes desta região">
      <header className="mb-2 flex items-center justify-between">
        <h3 className="font-semibold text-radar-silver-bright">De onde vem o dado aqui</h3>
        <span className="text-[10px] text-radar-muted">Precisão: país{iso2 === "BR" ? " · estados abaixo" : " (estados: só Brasil por enquanto)"}</span>
      </header>
      {luz ? (
        <p className="mb-2 flex items-center gap-2 font-semibold" style={{ color: SEMAFORO_HEX[luz.cor] }}>
          {SEMAFORO_SIMBOLO[luz.cor]} {{ verde: "Vale olhar", amarelo: "Atenção", vermelho: "Não vale agora", cinza: "Sem dado" }[luz.cor]}
          <span className="font-normal text-radar-muted">· ESTIMADO · força {Math.round(luz.intensidade * 100)}%</span>
        </p>
      ) : <p className="mb-2 text-radar-muted">Sem dado real neste país: fica cinza.</p>}
      {luz ? <ul className="mb-2 list-disc pl-4 text-radar-muted">{luz.porque.map((t) => <li key={t}>{t}</li>)}</ul> : null}
      {mine.length ? (
        <ul className="divide-y divide-radar-line">
          {mine.map((p) => (
            <li key={p.key} className="flex flex-wrap items-center justify-between gap-1 py-1">
              <span className="text-radar-silver-bright">{CAMADA[p.layer] ?? p.layer}</span>
              <span className="text-radar-muted">{p.count} registro(s) · {p.sources.join(", ")} · {idade(p.lastCollectedAt, now)}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="mt-2 text-[10px] italic text-radar-muted">{SEMAFORO_AVISO} Procura não é venda.</p>
    </section>
  );
}
