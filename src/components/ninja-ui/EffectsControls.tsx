import { Gauge, Power, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setShellPreferences, useShellPreferences, type EffectsLevel } from "@/lib/shell-preferences";

export function EffectsControls() {
  const prefs = useShellPreferences();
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
    <p className="rounded-lg border border-border/70 bg-background/40 p-3 text-xs text-muted-foreground">
      O fundo do app é operacional e leve (malha + varredura de radar, só CSS). Nada de cena 3D rodando em segundo plano.
    </p>
  </div>;
}
