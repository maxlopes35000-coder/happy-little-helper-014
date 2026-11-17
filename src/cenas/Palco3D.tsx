import { useEffect, useRef, useState } from "react";
import { useQualidade } from "@/lib/design/hooks";
import { FallbackCss } from "./FallbackCss";
import { abertura } from "./progresso";
import type { Motor } from "./MotorCena";

/** D5 · palco: carrega o motor 3D sob demanda; CSS enquanto carrega, em nível baixo/estático ou se o 3D falhar. */
export function Palco3D({ progresso, acento, forcarCss, shadow = false }: { progresso: number; acento: string; forcarCss?: boolean; shadow?: boolean }) {
  const q = useQualidade();
  const [rebaixado, setRebaixado] = useState(false);
  const [pronto, setPronto] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const shadowHost = useRef<HTMLDivElement>(null);
  const motor = useRef<Motor | null>(null);
  const progressoAtual = useRef(progresso);
  progressoAtual.current = progressosoSeguro(progresso);
  const usar3d = !forcarCss && !rebaixado && (q === "alta" || q === "media");
  useEffect(() => {
    if (!usar3d || !shadow || !shadowHost.current) return;
    const host = shadowHost.current;
    let active = true;
    let cleanup = () => {};
    void import("./shadow-core-scene").then(({ mountShadowCore }) => {
      if (!active) return;
      try { cleanup = mountShadowCore(host, matchMedia("(max-width: 767px)").matches || q === "media", () => setRebaixado(true), () => progressoAtual.current); setPronto(true); }
      catch { setRebaixado(true); }
    }).catch(() => setRebaixado(true));
    return () => { active = false; cleanup(); setPronto(false); };
  }, [usar3d, shadow, q]);
  useEffect(() => {
    if (shadow) return;
    if (!usar3d || !canvas.current) return;
    let vivo = true;
    void import("./MotorCena").then(({ criarMotor }) => {
      if (!vivo || !canvas.current) return;
      try {
        motor.current = criarMotor(canvas.current, { acento, nivel: q === "alta" && !matchMedia("(pointer: coarse)").matches ? "alta" : "media", aoPerderContexto: () => setRebaixado(true), aoRebaixar: (n) => { if (n === "baixa") setRebaixado(true); } });
        motor.current.setProgresso(progressoAtual.current);
        setPronto(true);
      } catch { setRebaixado(true); }
    }).catch(() => setRebaixado(true));
    const mover = (e: PointerEvent) => { if (e.pointerType === "mouse" || e.buttons) motor.current?.setPonteiro((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); };
    addEventListener("pointermove", mover, { passive: true });
    return () => { vivo = false; removeEventListener("pointermove", mover); motor.current?.dispose(); motor.current = null; setPronto(false); };
  }, [usar3d, acento, q, shadow]);
  useEffect(() => { motor.current?.setProgresso(progresso); }, [progresso]);
  return <div aria-hidden className="absolute inset-0" data-scene-ready={pronto ? "" : undefined} data-modo={usar3d ? "3d" : "css"}>
    {(!usar3d || !pronto) && <FallbackCss abertura={abertura(progresso)} />}
    {usar3d && (shadow ? <div ref={shadowHost} className="ninja-shadow-story absolute inset-0" /> : <canvas ref={canvas} className="absolute inset-0 h-full w-full" />)}
  </div>;
}

function progressosoSeguro(value: number) { return Number.isFinite(value) ? value : 0; }
