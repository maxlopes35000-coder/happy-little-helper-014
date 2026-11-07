import { useNavigate } from "@tanstack/react-router";
import { RadarTrendingStrip } from "./RadarTrendingStrip";
import { useCurrentProject } from "@/lib/ninja-data";
import { useShellPreferences } from "@/lib/shell-preferences";

/** Same "Em alta agora" strip as the Radar (same rows, same evidence/traffic-light rules), reused on other screens. */
export function TrendingNowBlock({ title }: { title: string }) {
  const { data: project } = useCurrentProject();
  const prefs = useShellPreferences();
  const navigate = useNavigate();
  return (
    <section aria-label={title} className="space-y-2">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{title}</h2>
      <RadarTrendingStrip projectId={project?.projectId} demo={prefs.radarDemo} onSelectCountry={() => void navigate({ to: "/radar" })} />
    </section>
  );
}
