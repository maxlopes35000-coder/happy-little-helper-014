import { useState } from "react";
import { useNotificationPreferences } from "@/lib/notification-prefs";
import { panelCount } from "@/services/notifications";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient, useIsFetching } from "@tanstack/react-query";
import { Bell, CalendarRange, RefreshCw, Sparkles, Volume2, VolumeX, Building2 } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import { setActiveProjectId, useCurrentProject, useProjects } from "@/lib/ninja-data";
import { playUiTone, setShellPreferences, useShellPreferences, type EffectsLevel, type PeriodDays } from "@/lib/shell-preferences";

const chip = "inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 bg-white/[.02] px-2.5 text-xs text-slate-300 transition hover:border-red-400/30 hover:text-white focus-visible:outline focus-visible:outline-1 focus-visible:outline-red-400";
const panel = "w-72 border-white/10 bg-[#0D0E12] p-3 text-slate-200";

export function ProjectSwitcher({ compact = false }: { compact?: boolean }) {
  const queryClient = useQueryClient();
  const current = useCurrentProject();
  const projects = useProjects();
  const list = projects.data ?? [];
  return (
    <label className={`${chip} min-w-0 max-w-[15rem] ${compact ? "w-full max-w-none" : ""}`} title="Organização e projeto ativos. Todos os dados da tela são deste projeto.">
      <Building2 size={14} className="shrink-0 text-red-300" />
      <span className="hidden min-w-0 truncate text-[10px] text-slate-500 xl:inline">{current.data?.organizationName ?? "Organização"}</span>
      <select
        aria-label="Projeto ativo"
        value={current.data?.projectId ?? ""}
        disabled={projects.isLoading || list.length === 0}
        onChange={(event) => {
          if (!event.target.value) return;
          setActiveProjectId(event.target.value);
          void queryClient.invalidateQueries();
        }}
        className="min-w-0 flex-1 truncate bg-transparent text-xs text-slate-100 outline-none [&>option]:bg-[#0D0E12]"
      >
        {list.length === 0 && <option value="">{projects.isLoading ? "Carregando…" : "Nenhum projeto"}</option>}
        {list.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
      </select>
    </label>
  );
}

const PERIODS: PeriodDays[] = [7, 30, 90];

export function PeriodPicker() {
  const prefs = useShellPreferences();
  return (
    <Popover>
      <PopoverTrigger className={chip} aria-label="Escolher período">
        <CalendarRange size={14} className="text-red-300" />
        <span className="hidden md:inline">{prefs.periodDays} dias</span>
        {prefs.compare && <span className="hidden font-mono text-[9px] text-slate-500 xl:inline">vs anterior</span>}
      </PopoverTrigger>
      <PopoverContent align="end" className={panel}>
        <p className="font-mono text-[9px] tracking-[.18em] text-red-300">PERÍODO</p>
        <div className="mt-2 grid grid-cols-3 gap-1">
          {PERIODS.map((days) => (
            <button key={days} type="button" onClick={() => setShellPreferences({ periodDays: days })} className={`rounded-md border px-2 py-2 text-xs ${prefs.periodDays === days ? "border-red-400/40 bg-red-500/10 text-white" : "border-white/10 text-slate-400 hover:text-white"}`}>
              {days} dias
            </button>
          ))}
        </div>
        <label className="mt-3 flex items-center justify-between gap-3 text-xs text-slate-300">
          Comparar com o período anterior
          <input type="checkbox" checked={prefs.compare} onChange={(e) => setShellPreferences({ compare: e.target.checked })} className="accent-red-500" />
        </label>
        <p className="mt-3 text-[11px] leading-5 text-slate-500">O período escolhido fica guardado e é usado pelas telas que já leem esse filtro. As demais passam a usar a partir da nova Visão Geral (B5).</p>
      </PopoverContent>
    </Popover>
  );
}

export function AlertsBell() {
  const navigate = useNavigate();
  const project = useCurrentProject();
  const projectId = project.data?.projectId;
  const prefs = useNotificationPreferences(projectId);
  const open = useQuery({
    enabled: Boolean(projectId),
    queryKey: ["topbar-open-alerts", projectId],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("alerts").select("severity, rule_id, source").eq("project_id", projectId!).eq("resolved", false).limit(1000);
      if (error) throw error;
      return data ?? [];
    },
  });
  // Failed preference read falls back to defaults (show everything) so nothing is hidden by an error.
  const { shown: count, muted } = panelCount(open.data ?? [], prefs.data ?? {});
  const label = count ? `${count} alertas abertos` : "Alertas";
  const title = open.isError ? "Não foi possível ler os alertas" : muted ? `Alertas abertos deste projeto (${muted} silenciado(s) pelas suas notificações)` : "Alertas abertos deste projeto";
  return (
    <button type="button" onClick={() => void navigate({ to: "/alerts" })} className={`${chip} relative px-2`} aria-label={label} title={title}>
      <Bell size={15} />
      {count > 0 && <span className="absolute -right-1 -top-1 grid min-w-4 place-items-center rounded-full bg-[#FF0033] px-1 font-mono text-[9px] font-bold text-white">{count > 99 ? "99+" : count}</span>}
    </button>
  );
}

export function SyncButton() {
  const queryClient = useQueryClient();
  const fetching = useIsFetching();
  const [last, setLast] = useState<Date | null>(null);
  const run = async () => {
    playUiTone();
    await queryClient.invalidateQueries();
    setLast(new Date());
  };
  return (
    <button type="button" onClick={() => void run()} className={`${chip} px-2`} aria-label="Atualizar dados" title={`Recarrega os dados do banco. Não força sincronização com Meta/Google — essas rodam no horário delas.${last ? ` Última atualização: ${last.toLocaleTimeString("pt-BR")}` : ""}`}>
      <RefreshCw size={15} className={fetching > 0 ? "animate-spin" : ""} />
    </button>
  );
}

const EFFECTS: Array<{ id: EffectsLevel; label: string; hint: string }> = [
  { id: "full", label: "Completo", hint: "Fumaça, LEDs e varreduras ativos." },
  { id: "reduced", label: "Reduzido", hint: "Só detalhes leves, sem varredura de tela." },
  { id: "off", label: "Desligado", hint: "Sem animações de ambiente." },
];

export function EffectsMenu() {
  const prefs = useShellPreferences();
  return (
    <Popover>
      <PopoverTrigger className={`${chip} px-2`} aria-label="Efeitos e som">
        <Sparkles size={15} className={prefs.effects === "off" ? "text-slate-600" : "text-red-300"} />
        {prefs.sound ? <Volume2 size={14} /> : <VolumeX size={14} className="text-slate-600" />}
      </PopoverTrigger>
      <PopoverContent align="end" className={panel}>
        <p className="font-mono text-[9px] tracking-[.18em] text-red-300">EFEITOS VISUAIS</p>
        <div className="mt-2 space-y-1">
          {EFFECTS.map((effect) => (
            <button key={effect.id} type="button" onClick={() => { setShellPreferences({ effects: effect.id }); playUiTone(); }} className={`block w-full rounded-md border px-3 py-2 text-left ${prefs.effects === effect.id ? "border-red-400/40 bg-red-500/10" : "border-white/5 hover:border-white/15"}`}>
              <span className="block text-xs text-white">{effect.label}</span>
              <span className="block text-[10px] text-slate-500">{effect.hint}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-[10px] leading-4 text-slate-500">Se o seu aparelho pede "menos movimento", o Completo vira Reduzido automaticamente.</p>
        <label className="mt-3 flex items-center justify-between gap-3 border-t border-white/5 pt-3 text-xs text-slate-300">
          Som da interface (baixo e curto)
          <input type="checkbox" checked={prefs.sound} onChange={(e) => { setShellPreferences({ sound: e.target.checked }); if (e.target.checked) playUiTone("on"); }} className="accent-red-500" />
        </label>
      </PopoverContent>
    </Popover>
  );
}
