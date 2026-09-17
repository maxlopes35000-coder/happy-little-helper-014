import { useMemo, useState } from "react";
import { marketLabel, type MarketKind } from "../../lib/market";

type Row = { country: string; demand: number | null; competition: number | null; trend: number | null; opportunity: number | null; confidence: number | null };

const countries = ["Brazil", "United States", "Portugal", "Canada", "Mexico", "Spain", "France", "Germany", "United Kingdom"];

export function MarketCompare() {
  const [selected, setSelected] = useState(["Brazil", "United States"]);
  const [kind, setKind] = useState<MarketKind>("demo");
  const rows = useMemo<Row[]>(() => selected.map((country, i) => {
    if (kind !== "demo") return { country, demand: null, competition: null, trend: null, opportunity: null, confidence: null };
    return { country, demand: 72 - i * 9, competition: 58 + i * 8, trend: 67 + i * 6, opportunity: 70 - i * 4, confidence: null };
  }), [selected, kind]);
  const toggle = (country: string) => setSelected((value) => value.includes(country) ? value.filter((item) => item !== country) : value.length >= 3 ? value : [...value, country]);
  const display = (value: number | null) => value === null ? "—" : value;

  return <div className="rounded-xl border border-red-400/15 bg-black/30 p-5">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div><h3 className="font-semibold">Compare markets</h3><p className="text-xs text-slate-500">Até 3 mercados. Dados observados e estimativas só aparecem quando uma fonte real os fornecer.</p></div>
      <select value={kind} onChange={(event) => setKind(event.target.value as MarketKind)} className="rounded-lg border border-white/10 bg-black px-3 py-2 text-sm"><option value="demo">DEMO DATA</option><option value="estimate">NINJA ESTIMATE</option><option value="observed">OBSERVED DATA</option></select>
    </div>
    <div className="mt-4 flex flex-wrap gap-2">{countries.map((country) => <button key={country} onClick={() => toggle(country)} className={"rounded-full border px-3 py-1.5 text-xs " + (selected.includes(country) ? "border-red-400/50 bg-red-500/10 text-red-200" : "border-white/10 text-slate-400")}>{country}</button>)}</div>
    <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead className="text-xs uppercase text-slate-500"><tr><th>Market</th><th>Demand</th><th>Competition</th><th>Trend</th><th>Opportunity</th><th>Confidence</th></tr></thead><tbody>{rows.map((row) => <tr key={row.country} className="border-t border-white/5"><td className="py-3 font-medium">{row.country}</td><td>{display(row.demand)}</td><td>{display(row.competition)}</td><td>{display(row.trend)}</td><td>{display(row.opportunity)}</td><td>{display(row.confidence)}</td></tr>)}</tbody></table></div>
    <p className="mt-4 text-[11px] tracking-[.12em] text-red-200">{marketLabel(kind)}</p>
    {kind !== "demo" && <p className="mt-2 text-xs text-slate-500">Nenhuma fonte conectada está fornecendo esses sinais nesta camada. O radar permanece íntegro em vez de preencher números artificialmente.</p>}
  </div>;
}
