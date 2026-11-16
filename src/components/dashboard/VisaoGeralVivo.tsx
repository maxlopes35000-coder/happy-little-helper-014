import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Activity, Radar } from "lucide-react";
import { useOpportunityScores } from "@/lib/global-intelligence-data";
import { loadActivity } from "@/lib/activity-load";
import { ACTIVITY_CATEGORIES, type ActivityCategory } from "@/services/activity-feed";
import { PainelComando, Esqueleto } from "@/components/comando/PainelComando";
import { Led } from "@/components/ninja-ui/Led";
import { EstadoVazio } from "@/components/ninja-ui/EstadoVazio";

/** D6 · nível de demanda a partir da nota real (0–100). Sem nota = sem demanda medida. */
export function nivelDemanda(nota: number | null | undefined): "alta" | "média" | "baixa" | null {
  if (nota == null || !Number.isFinite(nota)) return null;
  return nota >= 70 ? "alta" : nota >= 40 ? "média" : "baixa";
}
const ESTADO = { alta: "ok", "média": "aviso", baixa: "desligado" } as const;
const btn = "inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold";

export function EmAltaAgora({ projectId }: { projectId?: string }) {
  const q = useOpportunityScores(projectId);
  const top = (q.data ?? []).filter((o) => o.score).slice(0, 5);
  return <PainelComando titulo="Em alta agora" rotulo="Radar" {...(top.length ? { selo: "OBSERVADO" as const } : {})}>
    {q.isLoading ? <Esqueleto linhas={4} /> : q.isError ? <Led id="emalta-erro" estado="erro" rotulo="Não consegui ler o Radar" tecnico={String(q.error)} />
      : !top.length ? <EstadoVazio icone={Radar} titulo="Radar ainda sem ofertas" texto="Quando o Radar medir ofertas, as 5 melhores aparecem aqui." acao={<Link to="/integrations" className={`${btn} bg-[var(--acc)] text-[#050508]`}>Conectar</Link>} />
      : <ol className="space-y-2">{top.map((o) => { const n = nivelDemanda(o.score?.value); return <li key={o.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-700 p-2">
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-50">{o.offerName}</span>
          <span className="rounded border border-slate-500 px-1.5 text-[11px] font-semibold text-slate-200">{/fisic|físic|physical/i.test(o.offerType ?? "") ? "FÍSICO" : "DIGITAL"}</span>
          {n && <Led id={`demanda-${o.id}`} estado={ESTADO[n]} rotulo={`Demanda ${n}`} />}
          <Link to="/radar" className={`${btn} ninja-botao-prata bg-[image:var(--prata-metal)] text-[#050508]`}>Dossiê</Link>
          <Link to="/ninja-produtora" className={`${btn} border border-slate-500/70 text-slate-100`}>Testar</Link>
        </li>; })}</ol>}
  </PainelComando>;
}

export function LinhaDoTempo({ projectId }: { projectId?: string }) {
  const since = useMemo(() => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - 29); return d.toISOString(); }, []);
  const q = useQuery({ enabled: Boolean(projectId), queryKey: ["activity-feed", projectId, since], staleTime: 60_000, queryFn: () => loadActivity(projectId!, since) });
  const [cat, setCat] = useState<"all" | ActivityCategory>("all");
  const ev = q.data?.events ?? [];
  const cats = [...new Set(ev.map((e) => e.category))];
  const vis = (cat === "all" ? ev : ev.filter((e) => e.category === cat)).slice(0, 6);
  const falhas = (q.data?.status ?? []).filter((s) => !s.ok).length;
  return <PainelComando titulo="Linha do tempo" rotulo="Últimos 30 dias" {...(ev.length ? { selo: "OBSERVADO" as const } : {})} acao={<Link to="/atividade" className={`${btn} border border-slate-500/70 text-slate-100`}>Ver mais</Link>}>
    {q.isLoading ? <Esqueleto linhas={4} /> : q.isError ? <Led id="tempo-erro" estado="erro" rotulo="Não consegui ler a atividade" tecnico={String(q.error)} /> : <>
      {falhas > 0 && <div className="mb-2"><Led id="tempo-parcial" estado="aviso" rotulo="Parcial" detalhe={`${falhas} fonte(s) não verificada(s)`} /></div>}
      {cats.length > 0 && <div role="group" aria-label="Filtrar eventos" className="mb-3 flex flex-wrap gap-1.5">{(["all", ...cats] as const).map((c) => <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className={`min-h-11 rounded-full border px-3 text-xs font-semibold ${cat === c ? "border-[var(--acc)] bg-[var(--acc)] text-[#050508]" : "border-slate-500/70 text-slate-100"}`}>{c === "all" ? "Tudo" : ACTIVITY_CATEGORIES[c]}</button>)}</div>}
      {!vis.length ? <EstadoVazio icone={Activity} titulo="Nada aconteceu ainda" texto="Vendas, conexões e alertas reais aparecem aqui." acao={<Link to="/integrations" className={`${btn} bg-[var(--acc)] text-[#050508]`}>Conectar</Link>} />
        : <ul className="space-y-2">{vis.map((e) => <li key={e.id} className="flex items-center gap-2 text-sm"><Led id={`ev-${e.id}`} estado={e.category === "alertas" ? "aviso" : "ok"} rotulo={ACTIVITY_CATEGORIES[e.category]} /><Link to={e.href as "/atividade"} className="min-w-0 flex-1 truncate text-slate-100 hover:text-[var(--acc)]">{e.title}</Link><time className="text-xs text-slate-300">{new Date(e.at).toLocaleDateString("pt-BR")}</time></li>)}</ul>}
    </>}
  </PainelComando>;
}
