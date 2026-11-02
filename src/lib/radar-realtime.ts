import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { radarKeys } from "@/lib/radar-data";

/**
 * F5 — Radar live feed. Listens to collection runs (start/finish) and refreshes counters, sweep and globe
 * right when a real run ends. No polling loop of its own; one channel per mounted Radar screen.
 */
export function useRadarRealtime(enabled = true) {
  const qc = useQueryClient();
  const [state, setState] = useState<{ connected: boolean; lastEventAt: string | null }>({ connected: false, lastEventAt: null });

  useEffect(() => {
    if (!enabled) return;
    const channel = supabase
      .channel(`radar-collections-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "radar_collections" }, (payload) => {
        const status = (payload.new as { status?: string } | null)?.status;
        console.info("[radar-realtime-debug]", payload.eventType, status);
        setState((s) => ({ ...s, lastEventAt: new Date().toISOString() }));
        void qc.invalidateQueries({ queryKey: radarKeys.collections });
        if (status === "sucesso" || status === "parcial" || status === "erro") {
          for (const key of [radarKeys.sources, radarKeys.globe, radarKeys.counters, radarKeys.attention]) void qc.invalidateQueries({ queryKey: key });
        }
      })
      .subscribe((status, err) => { console.info("[radar-realtime-debug] sub", status, err?.message); return setState((s) => ({ ...s, connected: status === "SUBSCRIBED" })); });
    return () => { void supabase.removeChannel(channel); };
  }, [enabled, qc]);

  return state;
}
