import { Link } from "@tanstack/react-router";
import trackAsset from "@/assets/ninja-track.jpg.asset.json";
import intelligenceAsset from "@/assets/ninja-ai-core.jpg.asset.json";
import radarAsset from "@/assets/ninja-market-radar.jpg.asset.json";
import funnelAsset from "@/assets/ninja-funnel.jpg.asset.json";

const panels = [
  [trackAsset.url, "TRACK", "Sinal vivo", "/track"],
  [intelligenceAsset.url, "INTELLIGENCE", "Decisão assistida", "/intelligence"],
  [radarAsset.url, "MARKET RADAR", "Mercado em movimento", "/market-radar"],
  [funnelAsset.url, "FUNNEL", "Gargalo sob controle", "/analytics"],
] as const;

export function VisualMissionStrip() {
  return (
    <section aria-label="Visualização dos principais módulos" className="mt-8">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.28em] text-primary">NINJA VISUAL GRID</p>
          <h2 className="mt-1 text-lg font-semibold">O estado da operação, em imagem</h2>
        </div>
        <span className="hidden text-xs text-muted-foreground sm:block">Carregamento otimizado • responsivo</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {panels.map(([src, label, text, to]) => (
          <Link
            key={label}
            to={to}
            className="group relative min-h-[150px] overflow-hidden rounded-2xl border border-border bg-card"
          >
            <img
              src={src}
              alt={`${label}: ${text}`}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover opacity-70 transition-opacity duration-300 group-hover:opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/55 to-transparent" />
            <div className="relative flex min-h-[150px] flex-col justify-end p-4">
              <p className="text-[10px] font-semibold tracking-[0.22em] text-primary">{label}</p>
              <p className="mt-1 text-sm font-medium">{text}</p>
              <span className="mt-2 text-[10px] text-muted-foreground">Abrir módulo →</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
