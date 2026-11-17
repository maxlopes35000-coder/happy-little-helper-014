// D2 F3 — command panel and metric. Colours come only from semantic tokens (--led, --texto, --borda...).
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Info } from "lucide-react";

export type Selo = "OBSERVADO" | "MANUAL" | "ESTIMADO" | "DEMONSTRAÇÃO" | "AGUARDANDO CONEXÃO" | "INDISPONÍVEL" | "DESATUALIZADO" | "HIPÓTESE DA IA";

export function SeloDado({ selo }: { selo: Selo }) {
  return <span className="cmd-selo" data-selo={selo}>{selo}</span>;
}

export function PainelComando({ titulo, rotulo, selo, atualizadoEm, acao, children, className = "" }: { titulo: string; rotulo?: string; selo?: Selo; atualizadoEm?: string | null; acao?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={`cmd-painel ${className}`}>
    <span className="cmd-mira cmd-mira-a" aria-hidden /><span className="cmd-mira cmd-mira-b" aria-hidden />
    <header className="cmd-painel-topo">
      <div className="min-w-0">
        {rotulo && <p className="cmd-rotulo">{rotulo}</p>}
        <h2 className="cmd-titulo">{titulo}</h2>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {selo && <SeloDado selo={selo} />}
        {atualizadoEm && <span className="cmd-quando">{haQuanto(atualizadoEm)}</span>}
        {acao}
      </div>
    </header>
    <div className="relative">{children}</div>
  </section>;
}

export function haQuanto(iso: string, agora = Date.now()) {
  const min = Math.max(0, Math.round((agora - new Date(iso).getTime()) / 60000));
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  return h < 24 ? `há ${h} h` : `há ${Math.round(h / 24)} d`;
}

function MiniLinha({ pontos }: { pontos: number[] }) {
  if (pontos.length < 2) return null;
  const max = Math.max(...pontos), min = Math.min(...pontos), r = Math.max(max - min, 1);
  const d = pontos.map((v, i) => `${i ? "L" : "M"}${(i / (pontos.length - 1)) * 100} ${28 - ((v - min) / r) * 24}`).join(" ");
  return <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="cmd-spark" aria-hidden><path d={d} /></svg>;
}

/** Big number. Counts up only the first time real data arrives; afterwards a short LED pulse only when the value really changes. */
export function Metrica({ rotulo, valor, numero, formatar, selo, variacao, pontos = [], fonte }: { rotulo: string; valor?: string; numero?: number | null; formatar?: (n: number) => string; selo: Selo; variacao?: number | null; pontos?: number[]; fonte: string }) {
  const [mostrado, setMostrado] = useState<number | null>(null);
  const [pulso, setPulso] = useState(false);
  const anterior = useRef<number | null>(null);
  const [aberto, setAberto] = useState(false);
  useEffect(() => {
    if (numero == null) return undefined;
    if (anterior.current == null) {
      anterior.current = numero;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setMostrado(numero); return undefined; }
      const t0 = performance.now(); let raf = 0;
      const passo = (t: number) => { const k = Math.min(1, (t - t0) / 700); setMostrado(numero * (1 - Math.pow(1 - k, 3))); if (k < 1) raf = requestAnimationFrame(passo); };
      raf = requestAnimationFrame(passo); return () => cancelAnimationFrame(raf);
    }
    if (anterior.current !== numero) { anterior.current = numero; setMostrado(numero); setPulso(true); const id = setTimeout(() => setPulso(false), 900); return () => clearTimeout(id); }
    return undefined;
  }, [numero]);
  const texto = numero == null ? (valor ?? "—") : (formatar ?? ((n: number) => Math.round(n).toLocaleString("pt-BR")))(mostrado ?? numero);
  return <article data-metrica className={`cmd-metrica ${pulso ? "is-pulso" : ""}`}>
    <div className="flex items-center justify-between gap-2"><span className="cmd-rotulo">{rotulo}</span><SeloDado selo={selo} /></div>
    <p className="cmd-numero">{texto}</p>
    <div className="flex items-end justify-between gap-2">
      {variacao != null ? <span className={`cmd-var ${variacao >= 0 ? "sobe" : "desce"}`}>{variacao >= 0 ? "▲" : "▼"} {Math.abs(variacao).toFixed(1)}%</span> : <span className="cmd-var">sem comparação</span>}
      <MiniLinha pontos={pontos} />
    </div>
    <button type="button" className="cmd-fonte" aria-expanded={aberto} onClick={() => setAberto((v) => !v)}><Info size={11} aria-hidden /> De onde vem este número</button>
    {aberto && <p className="cmd-fonte-texto">{fonte}</p>}
  </article>;
}

export function Esqueleto({ linhas = 3 }: { linhas?: number }) {
  return <div className="space-y-2" aria-busy="true" aria-label="Carregando">{Array.from({ length: linhas }, (_, i) => <div key={i} className="cmd-esqueleto" style={{ width: `${90 - i * 15}%` }} />)}</div>;
}
