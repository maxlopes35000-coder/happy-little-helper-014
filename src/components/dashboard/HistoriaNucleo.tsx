import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Activity, BrainCircuit, PlugZap, Radar, ShieldCheck, Wallet } from "lucide-react";
import { Palco3D } from "@/cenas/Palco3D";
import { useRolagem } from "@/cenas/useRolagem";
import { ETAPAS, etapaDe } from "@/cenas/progresso";
import { ancoraLinha } from "@/cenas/emblemas";
import { useMovimentoReduzido } from "@/lib/design/hooks";
import { useShellPreferences } from "@/lib/shell-preferences";
import { modoInicialHistoria } from "@/cenas/historia-automatica";
import { useHistoriaAutomatica } from "@/cenas/useHistoriaAutomatica";
import { Button } from "@/components/ui/button";
import { Numero } from "@/components/ninja-ui/Numero";
import { Selo } from "@/components/ninja-ui/Selo";
import { formatMoney } from "@/lib/ninja-data";

type Vivo = { hasData: boolean; revenueCents: number; spendCents: number; orders?: number } | undefined;
/** Starts automatically on each visit; a manual choice applies for the current visit. */
export function useModoVisaoGeral(): [modo: "historia" | "denso", setModo: (m: "historia" | "denso") => void] {
  const { effects } = useShellPreferences();
  const reduzido = useMovimentoReduzido();
  const [modo, setModoState] = useState<"historia" | "denso">("denso");
  useEffect(() => { setModoState(modoInicialHistoria(effects, reduzido)); }, [effects, reduzido]);
  return [modo, setModoState];
}

export function AlternarModo({ modo, setModo }: { modo: "historia" | "denso"; setModo: (m: "historia" | "denso") => void }) {
  return <div role="group" aria-label="Como ver a Visão Geral" className="inline-flex rounded-lg border border-border p-1">
    {(["historia", "denso"] as const).map((m) => <Button key={m} type="button" size="sm" variant={modo === m ? "secondary" : "ghost"} aria-pressed={modo === m} onClick={() => setModo(m)}>{m === "historia" ? "História 3D" : "Painel denso"}</Button>)}
  </div>;
}

function Painel({ ativo, icone: Icone, titulo, children, lado }: { ativo: boolean; icone: typeof Activity; titulo: string; children: ReactNode; lado: "e" | "d" }) {
  return <section aria-hidden={!ativo} className={`ninja-hud-painel ${lado === "e" ? "sm:mr-auto" : "sm:ml-auto"} ${ativo ? "is-ativo" : ""}`} data-lado={lado}>
    <header className="mb-2 flex items-center gap-2"><Icone className="size-4 text-[var(--acc)]" aria-hidden /><h3 className="text-sm font-semibold text-slate-50">{titulo}</h3></header>
    <div className="text-sm text-slate-200">{children}</div>
  </section>;
}

/** D5 · a História do Núcleo: cena fixa enquanto a página rola; textos em HTML com dados reais. */
export function HistoriaNucleo({ live, aoPular }: { live: Vivo; aoPular: () => void }) {
  const bloco = useRef<HTMLDivElement>(null);
  const movimentoReduzido = useMovimentoReduzido();
  const { effects } = useShellPreferences();
  const reduzido = movimentoReduzido || effects !== "full";
  const p = useRolagem(bloco);
  const automatico = useHistoriaAutomatica(bloco, !reduzido);
  const pVisual = reduzido ? 0.35 : automatico ?? p;
  const etapa = etapaDe(pVisual);
  const [acento, setAcento] = useState("");
  useEffect(() => { const v = getComputedStyle(bloco.current ?? document.body).getPropertyValue("--section-overview").trim(); if (v) setAcento(v); }, []);
  const tem = Boolean(live?.hasData);
  const atv = (i: number) => reduzido || etapa === i;
  const palco = useRef<HTMLDivElement>(null);
  const [linha, setLinha] = useState<ReturnType<typeof ancoraLinha> | null>(null);
  useEffect(() => {
    if (reduzido) { setLinha(null); return; }
    const medir = () => { const st = palco.current; const el = st?.querySelector<HTMLElement>(".ninja-hud-painel.is-ativo"); if (!st || !el) return setLinha(null); const a = st.getBoundingClientRect(), b = el.getBoundingClientRect(); setLinha(ancoraLinha({ left: b.left - a.left, top: b.top - a.top, width: b.width, height: b.height }, { width: a.width, height: a.height })); };
    const t = setTimeout(medir, 320); addEventListener("resize", medir);
    return () => { clearTimeout(t); removeEventListener("resize", medir); };
  }, [etapa, reduzido]);
  return <div ref={bloco} className="ninja-historia relative -mx-3 sm:-mx-5 lg:-mx-7" data-progresso={pVisual.toFixed(3)} data-reproducao={automatico === null ? "manual" : "automatica"} style={{ height: reduzido ? "auto" : "400vh" }}>
    <div ref={palco} className={`ninja-historia-palco ${reduzido ? "relative" : "sticky top-0"} overflow-hidden`}>
      {linha && <svg aria-hidden className="pointer-events-none absolute inset-0 z-[5] h-full w-full"><line className="ninja-hud-linha" {...linha} /><circle cx={linha.x2} cy={linha.y2} r={3} fill="var(--acc)" /></svg>}
      <Palco3D progresso={pVisual} acento={acento} shadow />
      <div className="ninja-historia-vinheta pointer-events-none absolute inset-0" />
      <div className="absolute right-3 top-4 z-10 sm:right-6">
        <Button type="button" variant="outline" onClick={aoPular} className="min-h-11 bg-background/90">Pular história</Button>
      </div>
      <ol aria-label="Etapas da história" className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
        {ETAPAS.map((e, i) => <li key={e} className={`h-1.5 w-6 rounded-full ${i <= etapa ? "bg-[var(--acc)]" : "bg-slate-600"}`}><span className="sr-only">{e}</span></li>)}
      </ol>
      <div className={`absolute inset-x-3 top-20 z-10 grid gap-3 sm:inset-x-8 ${reduzido ? "sm:grid-cols-2 lg:grid-cols-3" : ""}`}>
        <Painel ativo={atv(0)} icone={Activity} titulo="Hoje no comando" lado="e">
          <p>{tem ? "Dados reais chegando ao seu projeto." : "Nenhuma fonte enviou dados ainda."}</p>
          <p className="mt-1"><Selo tipo={tem ? "OBSERVADO" : "AGUARDANDO CONEXÃO"} /></p>
        </Painel>
        <Painel ativo={atv(1)} icone={PlugZap} titulo="Fontes" lado="d">
          <p>Veja cada conexão e o estado real dela.</p>
          <Link to="/integrations" className="pointer-events-auto mt-2 inline-flex min-h-9 items-center rounded-md border border-slate-500/70 px-3 text-xs hover:border-[var(--acc)]">Abrir Integrações</Link>
        </Painel>
        <Painel ativo={atv(2)} icone={Wallet} titulo="Vendas e gasto" lado="e">
          {tem && live ? <dl className="grid grid-cols-2 gap-2">
            <div><dt className="text-xs text-slate-300">Receita</dt><dd className="text-xl font-bold text-slate-50"><Numero valor={live.revenueCents} formatar={(n) => formatMoney(Math.round(n))} /></dd></div>
            <div><dt className="text-xs text-slate-300">Gasto</dt><dd className="text-xl font-bold text-slate-50"><Numero valor={live.spendCents} formatar={(n) => formatMoney(Math.round(n))} /></dd></div>
            <div className="col-span-2"><Selo tipo="OBSERVADO" /></div>
          </dl> : <p>— <Selo tipo="AGUARDANDO CONEXÃO" /> Conecte vendas ou anúncios para ver números.</p>}
        </Painel>
        <Painel ativo={atv(3)} icone={Radar} titulo="Radar" lado="d">
          <p>As oportunidades medidas por país ficam no Radar.</p>
          <Link to="/radar" className="pointer-events-auto mt-2 inline-flex min-h-9 items-center rounded-md border border-slate-500/70 px-3 text-xs hover:border-[var(--acc)]">Abrir Radar</Link>
        </Painel>
        <Painel ativo={atv(4)} icone={BrainCircuit} titulo="Ninja AI" lado="e">
          <p>Pergunte o próximo passo com base nos dados do projeto.</p>
          <Link to="/conversa-ia" className="pointer-events-auto mt-2 inline-flex min-h-9 items-center rounded-md bg-[var(--acc)] px-3 text-xs font-semibold text-[#050508]">Conversar</Link>
        </Painel>
        <Painel ativo={atv(5)} icone={ShieldCheck} titulo="Sistema" lado="d">
          <p>Saúde da plataforma verificada de verdade.</p>
          <div className="pointer-events-auto mt-2 flex flex-wrap gap-2">
            <Link to="/diagnostico" className="inline-flex min-h-9 items-center rounded-md border border-slate-500/70 px-3 text-xs hover:border-[var(--acc)]">Abrir Diagnóstico</Link>
            <Button type="button" variant="outline" size="sm" onClick={aoPular}>Ir para o painel denso</Button>
          </div>
        </Painel>
      </div>
    </div>
  </div>;
}
