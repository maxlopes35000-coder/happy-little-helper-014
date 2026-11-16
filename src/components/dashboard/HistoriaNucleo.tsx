import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Activity, BrainCircuit, PlugZap, Radar, ShieldCheck, Wallet } from "lucide-react";
import { Palco3D } from "@/cenas/Palco3D";
import { useRolagem } from "@/cenas/useRolagem";
import { ETAPAS, etapaDe } from "@/cenas/progresso";
import { ancoraLinha } from "@/cenas/emblemas";
import { useMovimentoReduzido, useQualidade } from "@/lib/design/hooks";
import { Numero } from "@/components/ninja-ui/Numero";
import { Selo } from "@/components/ninja-ui/Selo";
import { formatMoney } from "@/lib/ninja-data";

type Vivo = { hasData: boolean; revenueCents: number; spendCents: number; orders?: number } | undefined;
const CHAVE = "ninja:visao-geral:modo";

/** D5 · alternância "História 3D | Painel denso" (sempre visível). Guarda a escolha no navegador. */
export function useModoVisaoGeral(): [modo: "historia" | "denso", setModo: (m: "historia" | "denso") => void] {
  const q = useQualidade();
  const [modo, setModoState] = useState<"historia" | "denso">("denso");
  useEffect(() => { try { const s = localStorage.getItem(CHAVE); setModoState(s === "denso" || s === "historia" ? s : q === "baixa" || q === "estatica" ? "denso" : "historia"); } catch { /* sem armazenamento */ } }, [q]);
  return [modo, (m) => { setModoState(m); try { localStorage.setItem(CHAVE, m); } catch { /* ok */ } }];
}

export function AlternarModo({ modo, setModo }: { modo: "historia" | "denso"; setModo: (m: "historia" | "denso") => void }) {
  return <div role="group" aria-label="Como ver a Visão Geral" className="inline-flex rounded-xl border border-slate-500/70 p-1">
    {(["historia", "denso"] as const).map((m) => <button key={m} type="button" aria-pressed={modo === m} onClick={() => setModo(m)} className={`min-h-9 rounded-lg px-3 text-xs font-semibold transition ${modo === m ? "bg-[var(--acc)] text-[#050508]" : "text-slate-200 hover:bg-[var(--acc-suave)]"}`}>{m === "historia" ? "História 3D" : "Painel denso"}</button>)}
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
  const reduzido = useMovimentoReduzido();
  const p = useRolagem(bloco);
  const pVisual = reduzido ? 0.35 : p;
  const etapa = etapaDe(p);
  const [acento, setAcento] = useState("#22d3ee");
  useEffect(() => { const v = getComputedStyle(bloco.current ?? document.body).getPropertyValue("--acc").trim(); if (v) setAcento(v); }, []);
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
  return <div ref={bloco} className="relative -mx-3 sm:-mx-5 lg:-mx-7" style={{ height: reduzido ? "auto" : "400vh" }}>
    <div ref={palco} className={`${reduzido ? "relative" : "sticky top-0"} h-[100svh] overflow-hidden`}>
      {linha && <svg aria-hidden className="pointer-events-none absolute inset-0 z-[5] h-full w-full"><line className="ninja-hud-linha" {...linha} /><circle cx={linha.x2} cy={linha.y2} r={3} fill="var(--acc)" /></svg>}
      <Palco3D progresso={pVisual} acento={acento} />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_50%,transparent,rgba(5,5,8,.75))]" />
      <div className="absolute right-3 top-28 z-10 sm:right-6">
        <button type="button" onClick={aoPular} className="min-h-11 rounded-lg border border-slate-400/80 bg-[#050508]/80 px-4 text-sm font-semibold text-slate-50 hover:border-[var(--acc)]">Pular história</button>
      </div>
      <ol aria-label="Etapas da história" className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
        {ETAPAS.map((e, i) => <li key={e} className={`h-1.5 w-6 rounded-full ${i <= etapa ? "bg-[var(--acc)]" : "bg-slate-600"}`}><span className="sr-only">{e}</span></li>)}
      </ol>
      <div className={`absolute inset-x-3 top-44 z-10 grid gap-3 sm:inset-x-8 ${reduzido ? "sm:grid-cols-2 lg:grid-cols-3" : ""}`}>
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
            <button type="button" onClick={aoPular} className="inline-flex min-h-9 items-center rounded-md border border-slate-500/70 px-3 text-xs hover:border-[var(--acc)]">Ir para o painel denso</button>
          </div>
        </Painel>
      </div>
    </div>
  </div>;
}
