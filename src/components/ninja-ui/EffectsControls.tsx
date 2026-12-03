import { Box, Gauge, Pause, Play, Power, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  setScene3dSessionActive,
  setShellPreferences,
  useScene3dSessionActive,
  useShellPreferences,
  type EffectsLevel,
} from "@/lib/shell-preferences";

export function EffectsControls() {
  const prefs = useShellPreferences();
  const active3d = useScene3dSessionActive();
  const modes: { id: EffectsLevel; label: string; icon: typeof Gauge }[] = [
    { id: "full", label: "Máxima", icon: Sparkles },
    { id: "reduced", label: "Otimizada", icon: Gauge },
    { id: "off", label: "Desligada", icon: Power },
  ];
  return <div className="w-full space-y-4 text-foreground">
    <div className="grid grid-cols-3 gap-1" role="group" aria-label="Qualidade dos efeitos">
      {modes.map(({ id, label, icon: Icon }) => <Button key={id} size="sm" variant={prefs.effects === id ? "secondary" : "ghost"} aria-pressed={prefs.effects === id} onClick={() => setShellPreferences({ effects: id })} className="h-auto min-h-11 flex-col gap-1 px-1 text-xs"><Icon size={16} />{label}</Button>)}
    </div>
    <label className="block space-y-2 text-xs">
      <span className="flex justify-between"><span>Intensidade do fundo</span><output>{prefs.effectIntensity}%</output></span>
      <input className="w-full accent-foreground" type="range" aria-label="Intensidade do fundo" min={0} max={100} step={10} value={prefs.effectIntensity} disabled={prefs.effects === "off"} onChange={e => setShellPreferences({ effectIntensity: Number(e.target.value) })} />
    </label>
    <div className="rounded-lg border border-border/70 bg-background/40 p-3 text-xs space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-medium"><Box size={14} /> Animação Ninja 3D sob demanda</span>
        <Button
          type="button"
          size="sm"
          variant={active3d ? "secondary" : "outline"}
          disabled={prefs.effects !== "full" || prefs.effectIntensity === 0}
          onClick={() => setScene3dSessionActive(!active3d)}
          className="h-8 gap-1.5 text-xs"
        >
          {active3d ? <><Pause size={12} /> Pausar cena 3D</> : <><Play size={12} /> Ativar cena 3D</>}
        </Button>
      </div>
      <label className="flex cursor-pointer items-center gap-2 text-muted-foreground">
        <input
          type="checkbox"
          checked={prefs.scene3dOnDemand}
          onChange={(e) => setShellPreferences({ scene3dOnDemand: e.target.checked })}
        />
        <span>Iniciar leve (só carregar 3D quando eu ativar; respeita movimento reduzido)</span>
      </label>
    </div>
  </div>;
}