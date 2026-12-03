import { cva } from "class-variance-authority";

/** D3 · Botão sempre visível. Níveis: primario (1 por cartão), prata, fantasma (com borda), perigo. */
export const botaoVariantes = cva(
  "ninja-botao-vivo relative inline-flex min-h-11 items-center justify-center gap-2 overflow-hidden rounded-lg px-4 text-sm font-semibold transition-[transform,box-shadow,background-color] duration-[var(--t-rapido)] ease-[var(--ease-saida)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--acc)] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050508] enabled:hover:-translate-y-0.5 enabled:active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-60",
  {
    variants: {
      nivel: {
        primario: "bg-[var(--acc)] text-[#050508] shadow-[0_0_18px_-6px_var(--acc-brilho)] enabled:hover:shadow-[0_0_24px_-4px_var(--acc-brilho)]",
        prata: "ninja-botao-prata bg-[image:var(--prata-metal)] text-[#050508] shadow-[inset_0_1px_0_rgb(255_255_255/.6)]",
        fantasma: "border border-slate-500/70 bg-transparent text-slate-100 enabled:hover:border-[var(--acc)] enabled:hover:bg-[var(--acc-suave)]",
        perigo: "border border-[#FF4D4D] bg-transparent text-[#FF8080] enabled:hover:bg-[#FF4D4D]/10",
      },
      tamanho: { normal: "", pequeno: "min-h-9 px-3 text-xs", icone: "min-h-11 min-w-11 px-0" },
    },
    defaultVariants: { nivel: "fantasma", tamanho: "normal" },
  },
);
