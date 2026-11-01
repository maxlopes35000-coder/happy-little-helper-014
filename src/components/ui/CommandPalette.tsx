import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { commands, type Command } from "../../lib/command-palette";
import { searchCapabilities, STATE_LABEL } from "../../services/capability-registry";
import { ptBR } from "@/i18n/pt-BR";
import { uxFeedback } from "@/components/ui/ux-feedback";

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const navigate = useNavigate();

  const list = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const nav = commands.filter((command) =>
      !normalized ||
      command.label.toLowerCase().includes(normalized) ||
      command.group.toLowerCase().includes(normalized)
    );
    if (!normalized) return nav;
    const found: Command[] = searchCapabilities(query, undefined, 5).map(({ capability: c }) => ({
      id: `capability:${c.id}`, label: c.name, group: `Função · ${STATE_LABEL[c.state]}`, to: "/capacidades", search: { c: c.id },
    }));
    return [...nav, ...found];
  }, [query]);

  const execute = useCallback(async (command: Command) => {
    setOpen(false);
    setQuery("");
    if (command.action === "refresh") { uxFeedback.info("Atualizando a tela."); window.location.reload(); return; }
    if (command.action === "clear_filters") {
      Object.keys(sessionStorage).filter((key) => key.startsWith("ninja:filter-state:")).forEach((key) => sessionStorage.removeItem(key));
      uxFeedback.success("Filtros persistidos limpos.");
      window.location.reload();
      return;
    }
    if (command.action === "dashboard_customize") {
      await navigate({ to: "/dashboard" as never });
      window.setTimeout(() => document.querySelector("[aria-label=\"Personalização da Visão Geral\"]")?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
      return;
    }
    if (command.to) await navigate({ to: command.to as never, search: (command.search ?? undefined) as never });
  }, [navigate]);

  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
        return;
      }
      if (!open) return;
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        setSelected((value) => Math.min(value + 1, Math.max(list.length - 1, 0)));
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setSelected((value) => Math.max(value - 1, 0));
      } else if (event.key === "Enter" && list[selected]) {
        event.preventDefault();
        void execute(list[selected]);
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [open, list, selected, execute]);

  useEffect(() => {
    setSelected(0);
  }, [query, open]);


  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={ptBR.app.abrirPaleta}
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 bg-white/[.02] px-2.5 text-xs text-slate-400 transition hover:border-red-400/30 hover:text-white"
      >
        <Search size={14} /><span className="hidden lg:inline">Buscar</span> <kbd className="hidden font-mono text-[9px] text-slate-600 xl:inline">Ctrl/Cmd K</kbd>
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ptBR.app.abrirPaleta}
      className="fixed inset-0 z-[100] grid place-items-start bg-black/70 p-4 pt-[12vh] backdrop-blur-sm"
      onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-red-400/20 bg-[#0a0809] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-white/10 p-4">
          <Search size={18} className="text-red-300" />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={ptBR.app.pesquisar}
            aria-label={ptBR.app.pesquisar}
            className="flex-1 bg-transparent text-sm outline-none"
          />
          <kbd className="hidden rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-slate-600 sm:block">ESC</kbd>
          <button type="button" onClick={() => setOpen(false)} aria-label={ptBR.app.fecharMenu}><X size={18} /></button>
        </div>
        <div className="max-h-[55vh] overflow-auto p-2">
          {list.map((command, index) => (
            <button
              key={command.id}
              type="button"
              onMouseEnter={() => setSelected(index)}
              onClick={() => void execute(command)}
              className={`block w-full rounded-xl px-4 py-3 text-left transition ${index === selected ? "bg-red-500/[.10] text-white" : "text-slate-300 hover:bg-white/[.04]"}`}
            >
              <span className="flex items-center gap-2 text-sm">{command.label}{command.soon && <span className="rounded border border-white/10 px-1 font-mono text-[8px] tracking-wider text-slate-500">EM BREVE</span>}</span>
              <span className="mt-0.5 block text-[10px] text-slate-600">{command.group}</span>
            </button>
          ))}
          {!list.length && <p className="p-4 text-sm text-slate-500">{ptBR.app.nenhumResultado}</p>}
        </div>
        <div className="flex gap-4 border-t border-white/5 px-4 py-2 font-mono text-[9px] text-slate-600">
          <span>↑↓ navegar</span><span>Enter abrir</span><span>Esc fechar</span>
        </div>
      </div>
    </div>
  );
}
