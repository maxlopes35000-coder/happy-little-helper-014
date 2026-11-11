/** A13c — Procura por estado (US/MX/PT) e por cidade (todos). Número só do Google Ads (OBSERVADO); sem número nunca vira zero. */
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { searchCities, searchCountryStates } from "@/lib/google-ads.functions";
import { rankStates } from "@/services/radar/state-search";
import { BR_CAPITAIS, REGION_SETS, MAX_CIDADES } from "@/services/radar/region-search";
import { BR_UFS } from "@/services/radar/state-search";

type Res = { term: string; at: string; ranking: { code: string; nome: string; volume: number; intensidade: number; posicao: number }[]; semNumero: string[] };
const toRes = (r: { term: string; collectedAt: string; rows: { code: string; nome: string; volume: number | null }[]; semAlvo: string[] }): Res => {
  const { ranking, semDado } = rankStates(r.rows.map((x) => ({ uf: x.code, nome: x.nome, volume: x.volume })));
  return { term: r.term, at: r.collectedAt, ranking: ranking.map((x) => ({ ...x, code: x.uf })), semNumero: [...semDado, ...r.semAlvo] };
};
const inp = "min-w-0 flex-1 border border-radar-line bg-radar-surface px-2 py-1 text-radar-silver-bright";
const btn = "border border-radar-silver/50 px-2 py-1 text-radar-silver-bright disabled:opacity-50";

function Ranking({ res, vazio }: { res: Res; vazio: string }) {
  return (
    <>
      <p className="mt-2 text-radar-muted">Procura mensal média de “{res.term}” · coletado {new Date(res.at).toLocaleString("pt-BR")}</p>
      {res.ranking.length ? (
        <ol className="mt-1 max-h-64 divide-y divide-radar-line overflow-auto">
          {res.ranking.map((r) => (
            <li key={r.code} className="flex items-center justify-between gap-2 py-1">
              <span>{r.posicao}. {r.nome}</span>
              <span className="flex items-center gap-2"><span aria-hidden className="inline-block h-1.5 bg-radar-silver" style={{ width: `${Math.max(4, r.intensidade * 60)}px` }} />{r.volume.toLocaleString("pt-BR")}/mês</span>
            </li>
          ))}
        </ol>
      ) : <p className="mt-2 text-radar-muted">{vazio}</p>}
      {res.semNumero.length ? <p className="mt-1 text-[10px] text-radar-muted">Sem número: {res.semNumero.join(", ")}.</p> : null}
    </>
  );
}

/** Cidades de um estado. Para o Brasil, começa com a capital da UF. */
export function CitiesCard({ country, states }: { country: "BR" | "US" | "MX" | "PT"; states: { code: string; nome: string }[] }) {
  const run = useServerFn(searchCities);
  const [state, setState] = useState(states[0]?.code ?? "");
  const [term, setTerm] = useState("");
  const [cities, setCities] = useState(country === "BR" ? BR_CAPITAIS[states[0]?.code ?? ""] ?? "" : "");
  const [busy, setBusy] = useState(false); const [erro, setErro] = useState<string | null>(null); const [res, setRes] = useState<Res | null>(null);
  const trocar = (uf: string) => { setState(uf); if (country === "BR") setCities(BR_CAPITAIS[uf] ?? ""); setRes(null); };
  const buscar = async () => {
    setBusy(true); setErro(null);
    try { const r = await run({ data: { term, country, state, cities } }); if (r.status !== "ok") { setErro(r.message); return; } setRes(toRes(r)); }
    catch (e) { setErro(e instanceof Error ? e.message : "Falha na busca."); } finally { setBusy(false); }
  };
  return (
    <section className="mb-3 border border-radar-line bg-radar-bg/70 p-3 text-xs" aria-label="Procura por cidade">
      <header className="mb-2 flex items-center justify-between"><h3 className="font-semibold text-radar-silver-bright">Procura por cidade</h3><span className="text-[10px] text-radar-muted">Google Ads · OBSERVADO</span></header>
      <form className="grid gap-2" onSubmit={(e) => { e.preventDefault(); if (term.trim().length >= 2 && cities.trim()) void buscar(); }}>
        <select value={state} onChange={(e) => trocar(e.target.value)} aria-label="Estado" className={inp}>{states.map((s) => <option key={s.code} value={s.code}>{s.nome}</option>)}</select>
        <input value={cities} onChange={(e) => setCities(e.target.value)} maxLength={400} placeholder={`até ${MAX_CIDADES} cidades, separadas por vírgula`} aria-label="Cidades" className={inp} />
        <div className="flex gap-2">
          <input value={term} onChange={(e) => setTerm(e.target.value)} maxLength={80} placeholder="termo de busca" aria-label="Termo de busca da cidade" className={inp} />
          <button type="submit" disabled={busy || term.trim().length < 2 || !cities.trim()} className={btn}>{busy ? "Buscando…" : "Buscar"}</button>
        </div>
      </form>
      {erro ? <p className="mt-2 text-radar-danger" role="alert">{erro}</p> : null}
      {res ? <Ranking res={res} vazio="O Google não devolveu número para este termo nessas cidades." /> : <p className="mt-2 text-radar-muted">Escolha o estado, escreva as cidades e o termo. Cidade que o Google não reconhecer nesse estado aparece como “sem número”.</p>}
    </section>
  );
}

/** Estados de US/MX/PT (ranking, sem mapa por enquanto) + cidades. */
export function CountryRegionsCard({ country }: { country: "US" | "MX" | "PT" }) {
  const run = useServerFn(searchCountryStates);
  const set = REGION_SETS[country]!;
  const [term, setTerm] = useState(""); const [busy, setBusy] = useState(false); const [erro, setErro] = useState<string | null>(null); const [res, setRes] = useState<Res | null>(null);
  const buscar = async () => {
    setBusy(true); setErro(null);
    try { const r = await run({ data: { term, country } }); if (r.status !== "ok") { setErro(r.message); return; } setRes(toRes(r)); }
    catch (e) { setErro(e instanceof Error ? e.message : "Falha na busca."); } finally { setBusy(false); }
  };
  return (
    <>
      <section className="mb-3 border border-radar-line bg-radar-bg/70 p-3 text-xs" aria-label={`Procura por estado — ${set.rotulo}`}>
        <header className="mb-2 flex items-center justify-between"><h3 className="font-semibold text-radar-silver-bright">Procura por estado · {set.rotulo}</h3><span className="text-[10px] text-radar-muted">Google Ads · OBSERVADO</span></header>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (term.trim().length >= 2) void buscar(); }}>
          <input value={term} onChange={(e) => setTerm(e.target.value)} maxLength={80} placeholder="termo no idioma do país" aria-label="Termo de busca" className={inp} />
          <button type="submit" disabled={busy || term.trim().length < 2} className={btn}>{busy ? "Buscando…" : "Buscar"}</button>
        </form>
        {busy ? <p className="mt-2 text-radar-muted" role="status">Consultando {set.regioes.length} regiões (pode levar até 1 minuto)…</p> : null}
        {erro ? <p className="mt-2 text-radar-danger" role="alert">{erro}</p> : null}
        {res ? <Ranking res={res} vazio="O Google não devolveu número para este termo em nenhuma região." /> : null}
        <p className="mt-2 text-[10px] italic text-radar-muted">Procura não é venda. Mapa dos estados deste país no globo: planejado.</p>
      </section>
      <CitiesCard country={country} states={set.regioes} />
    </>
  );
}

export const BR_STATES_FOR_CITIES = BR_UFS.map((u) => ({ code: u.uf, nome: u.nome }));
