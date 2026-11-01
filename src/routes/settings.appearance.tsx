import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { HelpCircle, Monitor, Smartphone, Wand2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { setShellPreferences, useShellPreferences, playUiTone, type DisplayMode, type EffectsLevel } from "@/lib/shell-preferences";

export const Route = createFileRoute("/settings/appearance")({
  head: () => ({
    meta: [
      { title: "Aparência — Configurações NINJA PROMAX" },
      { name: "description", content: "Escolha o modo de exibição (celular ou computador), o nível dos efeitos visuais e o som da interface." },
      { property: "og:title", content: "Aparência — Configurações NINJA PROMAX" },
      { property: "og:description", content: "Modo de exibição, efeitos visuais e som da interface da NINJA PROMAX." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AppearancePage,
});

function Option<T extends string>({ value, current, onPick, title, hint, icon }: { value: T; current: T; onPick: (v: T) => void; title: string; hint: string; icon?: ReactNode }) {
  const active = value === current;
  return (
    <button type="button" aria-pressed={active} onClick={() => onPick(value)} className={`flex min-w-0 flex-1 items-start gap-3 rounded-xl border p-4 text-left transition ${active ? "border-red-400/50 bg-red-500/[.07] shadow-[inset_0_0_0_1px_rgba(255,0,51,.15)]" : "border-white/10 hover:border-white/20"}`}>
      {icon && <span className={active ? "text-red-300" : "text-slate-500"}>{icon}</span>}
      <span className="min-w-0">
        <span className="block text-sm font-medium text-white">{title}</span>
        <span className="mt-1 block text-xs leading-5 text-slate-500">{hint}</span>
      </span>
    </button>
  );
}

function Setting({ title, what, recommended, children }: { title: string; what: string; recommended: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="rounded-2xl border border-white/10 bg-[#0D0E12] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-white">{title}</h2>
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white">
          <HelpCircle size={14} />O que é isso?
        </button>
      </div>
      {open && <p className="mt-2 rounded-lg border border-white/5 bg-black/30 p-3 text-xs leading-5 text-slate-400">{what}</p>}
      <p className="mt-2 font-mono text-[10px] tracking-[.12em] text-slate-500">RECOMENDADO: {recommended}</p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">{children}</div>
    </section>
  );
}

function AppearancePage() {
  const prefs = useShellPreferences();
  const pickDisplay = (displayMode: DisplayMode) => { setShellPreferences({ displayMode }); playUiTone(); };
  const pickEffects = (effects: EffectsLevel) => { setShellPreferences({ effects }); playUiTone(); };

  return (
    <AppShell>
      <main className="mx-auto max-w-4xl space-y-4 p-4 sm:p-6 lg:p-8">
        <header className="mb-2">
          <p className="font-mono text-[10px] tracking-[.2em] text-red-300">CONFIGURAÇÕES · APARÊNCIA</p>
          <h1 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">Aparência</h1>
          <p className="mt-2 text-sm text-slate-400">As escolhas ficam salvas neste aparelho e valem na hora.</p>
        </header>

        <Setting title="Modo de exibição" recommended="Automático" what="Define se a tela se monta como celular (menu embaixo, uma coluna) ou como computador (menu lateral). No Automático, a plataforma decide sozinha pelo tamanho da tela.">
          <Option value="auto" current={prefs.displayMode} onPick={pickDisplay} icon={<Wand2 size={18} />} title="Automático" hint="Se adapta ao tamanho da tela." />
          <Option value="mobile" current={prefs.displayMode} onPick={pickDisplay} icon={<Smartphone size={18} />} title="Celular" hint="Barra inferior com 5 atalhos e menu em sanfona." />
          <Option value="desktop" current={prefs.displayMode} onPick={pickDisplay} icon={<Monitor size={18} />} title="Computador" hint="Menu lateral fixo com todos os espaços." />
        </Setting>

        <Setting title="Efeitos visuais" recommended="Completo (ou Reduzido em aparelhos mais simples)" what="Controla fumaça, LEDs e varreduras de fundo. Efeitos nunca simulam venda ou número: são só ambiente. Se o seu aparelho estiver configurado para 'reduzir movimento', o Completo vira Reduzido automaticamente.">
          <Option value="full" current={prefs.effects} onPick={pickEffects} title="Completo" hint="Todos os efeitos de ambiente." />
          <Option value="reduced" current={prefs.effects} onPick={pickEffects} title="Reduzido" hint="Detalhes leves, sem varredura de tela." />
          <Option value="off" current={prefs.effects} onPick={pickEffects} title="Desligado" hint="Sem animações de ambiente." />
        </Setting>

        <Setting title="Som da interface" recommended="Desligado" what="Um toque curto e baixo ao confirmar ações. Começa desligado e só toca depois que você ligar aqui ou no botão de efeitos da barra superior.">
          <Option value="off" current={prefs.sound ? "on" : "off"} onPick={() => setShellPreferences({ sound: false })} title="Desligado" hint="Silêncio total." />
          <Option value="on" current={prefs.sound ? "on" : "off"} onPick={() => { setShellPreferences({ sound: true }); playUiTone("on"); }} title="Ligado" hint="Toque curto ao confirmar." />
        </Setting>

        <Setting title="Modo Demonstração do Radar" recommended="Desligado" what="Mostra pontos de EXEMPLO no globo do Radar, com a marca d'água DEMONSTRAÇÃO, para você ver o desenho enquanto conecta as fontes. Com ele ligado, o globo esconde os dados reais: exemplo e dado real nunca aparecem juntos.">
          <Option value="off" current={prefs.radarDemo ? "on" : "off"} onPick={() => setShellPreferences({ radarDemo: false })} title="Desligado" hint="O globo mostra só dados reais." />
          <Option value="on" current={prefs.radarDemo ? "on" : "off"} onPick={() => setShellPreferences({ radarDemo: true })} title="Ligado" hint="Pontos fictícios com marca d'água." />
        </Setting>
      </main>
    </AppShell>
  );
}
