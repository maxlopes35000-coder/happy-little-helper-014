import { useEffect, useRef, useState } from "react";
import { useQualidade } from "@/lib/design/hooks";
import { useShellPreferences } from "@/lib/shell-preferences";

/** The existing ambient mount owns one lazy, disposable Shadow Core. */
export function ImmersiveEnvironment({ moduleId, pathname }: { moduleId?: string | undefined; pathname: string }) {
  const host = useRef<HTMLDivElement>(null);
  const quality = useQualidade();
  const { effectIntensity, effects } = useShellPreferences();
  const [failed, setFailed] = useState(false);
  const enabled = (quality === "alta" || quality === "media") && effects === "full" && effectIntensity > 0 && !failed;
  useEffect(() => {
    const node = host.current;
    if (!node || !enabled) return;
    let disposed = false;
    let cleanup = () => {};
    void import("@/cenas/shadow-core-scene").then(({ mountShadowCore }) => {
      if (disposed) return;
      try { cleanup = mountShadowCore(node, window.matchMedia("(max-width: 767px)").matches || quality === "media", () => setFailed(true)); }
      catch { setFailed(true); }
    }).catch(() => setFailed(true));
    return () => { disposed = true; cleanup(); };
  }, [enabled, quality, moduleId, pathname]);
  return <div ref={host} data-core-mode={enabled ? "webgl" : effects === "off" || effectIntensity === 0 ? "off" : "fallback"} data-core-module={moduleId} className="ninja-immersive-environment fixed inset-0 pointer-events-none" aria-hidden="true">
    {!enabled && effects !== "off" && effectIntensity > 0 && <div className="shadow-core-fallback"><i /><i /><i /></div>}
  </div>;
}
