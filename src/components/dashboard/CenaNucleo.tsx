import type { CSSProperties } from "react";
import { useMovimentoReduzido } from "@/lib/design/hooks";
import "./cena-nucleo.css";

const NOS = [
  { id: "fontes", rotulo: "FONTES", x: "17%", y: "30%" },
  { id: "vendas", rotulo: "VENDAS", x: "82%", y: "24%" },
  { id: "radar", rotulo: "RADAR", x: "86%", y: "68%" },
  { id: "ninja", rotulo: "NINJA AI", x: "16%", y: "72%" },
  { id: "sistema", rotulo: "SISTEMA", x: "50%", y: "12%" },
] as const;

const ETAPAS = ["nucleo", "fontes", "vendas", "radar", "ninja", "sistema"] as const;

/**
 * Cena do Núcleo: holograma em CSS/SVG, sem WebGL e sem laço de animação em JS.
 * Só transform/opacity são animados; no celular a cena reduz detalhes sozinha.
 */
export function CenaNucleo({ progresso, acento, estatico = false }: { progresso: number; acento: string; estatico?: boolean }) {
  const reduzido = useMovimentoReduzido() || estatico;
  const etapa = Math.min(ETAPAS.length - 1, Math.max(0, Math.floor(progresso * ETAPAS.length)));
  const estilo = { "--nucleo-acc": acento || "#ff1a3d" } as CSSProperties;

  return (
    <div className="nucleo-cena" style={estilo} data-reduzido={reduzido ? "" : undefined} aria-hidden="true">
      <div className="nucleo-grade" />
      <div className="nucleo-halo" />
      <div className="nucleo-anel nucleo-anel-a" />
      <div className="nucleo-anel nucleo-anel-b" />
      <div className="nucleo-anel nucleo-anel-c" />
      <div className="nucleo-varredura" />
      <div className="nucleo-core">
        <span className="nucleo-core-mark">N</span>
      </div>
      {NOS.map((no, indice) => (
        <div
          key={no.id}
          className={`nucleo-no ${ETAPAS[etapa] === no.id ? "is-ativo" : ""}`}
          style={{ "--x": no.x, "--y": no.y, "--atraso": `${indice * 0.45}s` } as CSSProperties}
        >
          <span className="nucleo-no-ponto" />
          <span className="nucleo-no-rotulo">{no.rotulo}</span>
        </div>
      ))}
      <div className="nucleo-scanline" />
      <div className="nucleo-legenda">
        <span>NÚCLEO OPERACIONAL</span>
        <span>{String(etapa + 1).padStart(2, "0")} / 06</span>
      </div>
    </div>
  );
}
