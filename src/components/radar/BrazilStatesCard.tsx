/** A13b — Procura por estado (Brasil). Número só do Google Ads (OBSERVADO); estado sem número fica cinza, nunca zero. */
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { searchBrazilStates } from "@/lib/google-ads.functions";
import { rankStates, type StateRank } from "@/services/radar/state-search";

export type EstadoLuz = { uf: string; intensidade: number };

export function BrazilStatesCard({ onLuzes, ufSelecionada }: { onLuzes: (l: EstadoLuz[]) => void; ufSelecionada: string | null }) {
  const run = useServerFn(searchBrazilStates);
  const [term, setTerm] = useState("");
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [res, setRes] = useState<{ term: string; at: string; ranking: StateRank[]; semDado: string[]; semAlvo: string[] } | null>(null);
  const buscar = async () => {
    setBusy(true); setErro(null);
    try {
      const r = await run({ data: { term } });
      if (r.status !== "ok") { setErro(r.message); return; }
      const { ranking, semDado } = rankStates(r.rows);
      setRes({ term: r.term, at: r.collectedAt, ranking, semDado, semAlvo: r.semAlvo });
      onLuzes(ranking.map((x) => ({ uf: x.uf, intensidade: x.intensidade })));
    } catch (e) { setErro(e instanceof Error ? e.message : "Falha na busca."); } finally { setBusy(false); }
  };
  return (
    <section className="mb-3 border border-radar-line bg-radar-bg/70 p-3 text-xs" aria-label="Procura por estado do Brasil">
      <header className="mb-2 flex items-center justify-between">
        <h3 className="font-semibold text-radar-silver-bright">Procura por estado</h3>
        <span className="text-[10px] text-radar-muted">Google Ads · OBSERVADO</span>
      </header>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (term.trim().length >= 2) void buscar(); }}>
        <input value={term} onChange={(e) => setTerm(e.target.value)} maxLength={80} placeholder="ex.: curso de confeitaria" aria-label="Termo de busca"
          className="min-w-0 flex-1 border border-radar-line bg-radar-surface px-2 py-1 text-radar-silver-bright" />
        <button type="submit" disabled={busy || term.trim().length < 2} className="border border-radar-silver/50 px-2 py-1 text-radar-silver-bright disabled:opacity-50">{busy ? "Buscando…" : "Buscar"}</button>
      </form>
      {busy ? <p className="mt-2 text-radar-muted" role="status">Consultando os 27 estados (leva uns 30 segundos)…</p> : null}
      {erro ? <p className="mt-2 text-radar-danger" role="alert">{erro}</p> : null}
      {res ? (
        <>
          <p className="mt-2 text-radar-muted">Procura mensal média de “{res.term}” · coletado {new Date(res.at).toLocaleString("pt-BR")}</p>
          {res.ranking.length ? (
            <ol className="mt-1 max-h-64 divide-y divide-radar-line overflow-auto">
              {res.ranking.map((r) => (
                <li key={r.uf} className={`flex items-center justify-between gap-2 py-1 ${ufSelecionada === r.uf ? "text-radar-silver-bright font-semibold" : ""}`}>
                  <span>{r.posicao}. {r.nome}</span>
                  <span className="flex items-center gap-2"><span aria-hidden className="inline-block h-1.5 bg-radar-silver" style={{ width: `${Math.max(4, r.intensidade * 60)}px` }} />{r.volume.toLocaleString("pt-BR")}/mês</span>
                </li>
              ))}
            </ol>
          ) : <p className="mt-2 text-radar-muted">O Google não devolveu número para este termo em nenhum estado.</p>}
          {res.semDado.length || res.semAlvo.length ? <p className="mt-1 text-[10px] text-radar-muted">Sem número (cinza no mapa): {[...res.semDado, ...res.semAlvo].join(", ")}.</p> : null}
        </>
      ) : <p className="mt-2 text-radar-muted">Digite um termo para ver onde ele é mais procurado. Os estados aparecem no globo com brilho pela procura.</p>}
      <p className="mt-2 text-[10px] italic text-radar-muted">Procura não é venda. Cidades: use o quadro abaixo.</p>
    </section>
  );
}
