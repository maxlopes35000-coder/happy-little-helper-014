import { useNavigate } from "@tanstack/react-router";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { erroHumano } from "@/lib/design/erros-humanos";
import { Botao } from "./Botao";
import { Detalhes } from "./Detalhes";

/** D3 · gaveta "o que aconteceu / o que fazer". Lateral no notebook, de baixo no celular. */
export function GavetaProblema({ aberta, onFechar, rotulo, codigo, tecnico }: { aberta: boolean; onFechar: () => void; rotulo: string; codigo?: string | undefined; tecnico?: string | undefined }) {
  const navigate = useNavigate();
  const mobile = useIsMobile();
  const e = erroHumano(codigo);
  return <Sheet open={aberta} onOpenChange={(v) => !v && onFechar()}>
    <SheetContent side={mobile ? "bottom" : "right"} data-no-mascot className="space-y-4">
      <SheetHeader><SheetTitle>{rotulo}</SheetTitle><SheetDescription>{e.frase}</SheetDescription></SheetHeader>
      <div><p className="mb-1 text-sm font-semibold">O que fazer</p><ol className="list-decimal space-y-1 pl-5 text-sm">{e.passos.slice(0, 3).map((p) => <li key={p}>{p}</li>)}</ol></div>
      <div className="flex flex-wrap gap-2">
        {e.corrigirEm && <Botao nivel="primario" onClick={() => { onFechar(); navigate({ to: e.corrigirEm as "/" }); }}>Corrigir agora</Botao>}
        <Botao nivel="prata" onClick={() => { onFechar(); navigate({ to: "/caixa-ninja" }); }}>Abrir a Caixa Ninja</Botao>
      </div>
      {tecnico && <Detalhes titulo="Detalhes técnicos" copiar={tecnico}><pre className="whitespace-pre-wrap break-all text-xs">{tecnico}</pre></Detalhes>}
    </SheetContent>
  </Sheet>;
}
