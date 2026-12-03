import * as React from "react";
import type { VariantProps } from "class-variance-authority";
import { botaoVariantes } from "./botao-variantes";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";


export type BotaoProps = React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof botaoVariantes> & {
  carregando?: boolean;
  textoCarregando?: string;
  sucesso?: boolean;
  /** Motivo exibido quando desabilitado (ex.: "Falta conectar o TikTok"). */
  motivoDesabilitado?: string;
};

export const Botao = React.forwardRef<HTMLButtonElement, BotaoProps>(function Botao(
  { nivel, tamanho, carregando, textoCarregando = "Gerando…", sucesso, motivoDesabilitado, disabled, className, children, type = "button", ...props },
  ref,
) {
  const desabilitado = disabled || carregando;
  const botao = (
    <button ref={ref} type={type} disabled={desabilitado} aria-busy={carregando || undefined} title={desabilitado && motivoDesabilitado ? motivoDesabilitado : props.title} className={cn(botaoVariantes({ nivel, tamanho }), className)} {...props}>
      {carregando ? <><Loader2 className="size-4 animate-spin" aria-hidden />{textoCarregando}</> : sucesso ? <><Check className="size-4" aria-hidden />Feito</> : children}
    </button>
  );
  if (!disabled || !motivoDesabilitado) return botao;
  return <span className="inline-flex flex-col items-start gap-1">{botao}<span className="text-xs text-slate-300">{motivoDesabilitado}</span></span>;
});

