/**
 * Mesa de captação — replaces the flat point list next to the globe.
 * Groups the points already on the globe by country, ranks them by real signals (score, freshness, count)
 * and lets Max filter by layer/search. It only re-arranges existing rows; it never creates a number.
 */
import { useMemo, useState } from "react";
import { Crosshair, Flame, Radio, Search, Sparkles } from "lucide-react";
import { LAYERS, type GlobePoint, type LayerId } from "@/services/radar/globe-points";

export type CountryGroup = {
  iso2: string; name: string; points: GlobePoint[]; layers: Set<LayerId>; signals: number;
  bestScore: number | null; freshestMin: number | null; up: number; attention: number; demo: boolean;
};

const ageMin = (iso: string | null, now: Date) => (iso ? Math.max(0, (now.getTime() - new Date(iso).getTime()) / 60_000) : null);

/** Pure grouping + ranking (exported for tests). */
export function groupByCountry(points: GlobePoint[], now: Date): CountryGroup[] {
  const map = new Map<string, CountryGroup>();
  for (const p of points) {
    const g = map.get(p.iso2) ?? { iso2: p.iso2, name: p.name, points: [], layers: new Set<LayerId>(), signals: 0, bestScore: null, freshestMin: null, up: 0, attention: 0, demo: p.demo };
    g.points.push(p); g.layers.add(p.layer); g.signals += p.count || 1;
    if (p.maxScore != null) g.bestScore = Math.max(g.bestScore ?? 0, p.maxScore);
    const a = ageMin(p.lastCollectedAt, now); if (a != null) g.freshestMin = g.freshestMin == null ? a : Math.min(g.freshestMin, a);
    if (p.trend === "alta") g.up += 1;
    if (p.color === "atencao") g.attention += 1;
    map.set(p.iso2, g);
  }
  const rank = (g: CountryGroup) => (g.bestScore ?? 0) * 2 + g.up * 15 + g.layers.size * 8 + Math.min(g.signals, 50) + (g.freshestMin != null && g.freshestMin < 60 ? 20 : 0);
  return [...map.values()].sort((a, b) => rank(b) - rank(a) || a.name.localeCompare(b.name));
}

function flag(iso2: string) {
  if (!/^[A-Z]{2}$/.test(iso2)) return "🌐";
  return String.fromCodePoint(...[...iso2].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}
function ageLabel(m: number | null) {
  if (m == null) return "sem data";
  if (m < 60) return `há ${Math.round(m)} min`;
  if (m < 1440) return `há ${Math.round(m / 60)} h`;
  return `há ${Math.round(m / 1440)} d`;
}

export function RadarCaptureDesk({ points, now, onSelect, loading }: { points: GlobePoint[]; now: Date; onSelect: (iso: string) => void; loading: boolean }) {
  const [layer, setLayer] = useState<LayerId | "todas">("todas");
  const [q, setQ] = useState("");
  const groups = useMemo(() => groupByCountry(layer === "todas" ? points : points.filter((p) => p.layer === layer), now), [points, layer, now]);
  const visible = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? groups.filter((g) => g.name.toLowerCase().includes(t) || g.iso2.toLowerCase() === t) : groups;
  }, [groups, q]);
  const present = useMemo(() => LAYERS.filter((l) => points.some((p) => p.layer === l.id)), [points]);
  const top = visible[0];
  const fresh = visible.filter((g) => g.freshestMin != null && g.freshestMin < 60).length;

  return (
    <div className="radar-cut flex h-full flex-col border border-radar-line bg-radar-surface">
      <div className="border-b border-radar-line p-4">
        <p className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[.18em] text-radar-muted"><Crosshair size={12} />MESA DE CAPTAÇÃO</p>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Stat label="países" value={loading ? "…" : String(groups.length)} />
          <Stat label="frescos < 1h" value={loading ? "…" : String(fresh)} />
          <Stat label="em alta" value={loading ? "…" : String(groups.filter((g) => g.up > 0).length)} />
        </div>
        <label className="mt-3 flex items-center gap-2 border border-radar-line bg-radar-bg px-2 py-1.5">
          <Search size={13} className="text-radar-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar país ou sigla" aria-label="Buscar país" className="w-full bg-transparent text-xs text-radar-silver-bright outline-none placeholder:text-radar-muted" />
        </label>
        <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label="Filtrar por camada">
          <Chip on={layer === "todas"} onClick={() => setLayer("todas")}>Todas</Chip>
          {present.map((l) => <Chip key={l.id} on={layer === l.id} onClick={() => setLayer(l.id)}>{l.label.split(" (")[0]}</Chip>)}
        </div>
      </div>

      {top ? (
        <button type="button" onClick={() => onSelect(top.iso2)} className="group m-3 mb-0 border border-radar-silver/30 bg-radar-bg p-3 text-left transition hover:border-radar-silver/60">
          <p className="inline-flex items-center gap-1 font-mono text-[9px] tracking-[.18em] text-radar-muted"><Sparkles size={11} />ALVO Nº 1 AGORA</p>
          <p className="mt-1 flex items-center gap-2 text-base text-radar-silver-bright"><span className="text-xl" aria-hidden>{flag(top.iso2)}</span>{top.name}</p>
          <p className="mt-1 text-[11px] text-radar-muted">{top.signals} sinal(is) · {top.layers.size} camada(s){top.bestScore != null ? ` · nota ${Math.round(top.bestScore)}` : ""} · {ageLabel(top.freshestMin)}</p>
          <p className="mt-2 text-[11px] text-radar-silver underline-offset-2 group-hover:underline">Abrir ofertas, datas e fontes →</p>
        </button>
      ) : null}

      <ul className="flex-1 space-y-1 overflow-y-auto p-3 lg:max-h-[520px]" aria-label="Países ordenados por sinais reais">
        {visible.slice(1, 80).map((g, i) => (
          <li key={g.iso2}>
            <button type="button" onClick={() => onSelect(g.iso2)} className="flex w-full items-center gap-2 border border-transparent px-2 py-1.5 text-left text-xs transition hover:border-radar-line hover:bg-radar-bg">
              <span className="w-5 shrink-0 font-mono text-[10px] text-radar-muted">{i + 2}</span>
              <span className="text-base" aria-hidden>{flag(g.iso2)}</span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 text-radar-silver-bright">{g.name}{g.up ? <Flame size={11} className="text-radar-positive" aria-label="em alta" /> : null}{g.freshestMin != null && g.freshestMin < 15 ? <Radio size={11} className="text-radar-positive" aria-label="ao vivo" /> : null}</span>
                <span className="mt-1 block h-1 w-full bg-radar-line"><span className="block h-1 bg-radar-silver" style={{ width: `${Math.min(100, (g.signals / Math.max(1, visible[0]?.signals ?? 1)) * 100)}%` }} /></span>
              </span>
              <span className="shrink-0 text-right text-[10px] text-radar-muted">{g.demo ? "DEMO" : ageLabel(g.freshestMin)}<span className="block">{g.signals} sinal(is)</span></span>
            </button>
          </li>
        ))}
        {!visible.length ? <li className="px-2 py-3 text-xs text-radar-muted">{loading ? "Carregando…" : q ? "Nenhum país com essa busca." : "Nenhum país com as camadas e filtros atuais."}</li> : null}
      </ul>
      <p className="border-t border-radar-line px-4 py-2 text-[10px] text-radar-muted">Ordem: nota, tendência em alta, nº de camadas, volume e frescor — só dados já coletados.</p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return <div className="border border-radar-line bg-radar-bg px-1 py-1.5"><p className="font-mono text-base text-radar-silver-bright">{value}</p><p className="text-[10px] text-radar-muted">{label}</p></div>;
}
function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-pressed={on} onClick={onClick} className={`border px-2 py-0.5 text-[10px] transition ${on ? "border-radar-silver/50 bg-radar-silver/10 text-radar-silver-bright" : "border-radar-line text-radar-muted hover:text-radar-silver"}`}>{children}</button>;
}
