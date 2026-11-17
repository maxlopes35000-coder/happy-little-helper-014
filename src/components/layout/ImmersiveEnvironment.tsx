import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useQualidade } from "@/lib/design/hooks";
import { useShellPreferences } from "@/lib/shell-preferences";

function subscribeCompact(callback: () => void) {
  const media = window.matchMedia("(max-width: 767px)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

/** The existing ambient mount owns one lazy, disposable Shadow Core. */
export function ImmersiveEnvironment({ moduleId, pathname }: { moduleId?: string | undefined; pathname: string }) {
  const host = useRef<HTMLDivElement>(null);
  const quality = useQualidade();
  const { effectIntensity, effects } = useShellPreferences();
  const [failed, setFailed] = useState(false);
  const compact = useSyncExternalStore(subscribeCompact, () => window.matchMedia("(max-width: 767px)").matches, () => false);
  const [operational, setOperational] = useState(false);
  useEffect(() => {
    const check = () => setOperational(Array.from(document.querySelectorAll('canvas')).some(canvas => {
      if (host.current?.contains(canvas) || !canvas.closest('[data-modo="3d"],.d7-globe-frame,.ninja-editor-workspace')) return false;
      const rect = canvas.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && rect.top < innerHeight && rect.bottom > 0;
    }));
    const timer = setInterval(check, 300); check();
    return () => clearInterval(timer);
  }, [pathname]);
  const enabled = (quality === "alta" || quality === "media") && effects === "full" && effectIntensity > 0 && !failed && !operational;
  useEffect(() => {
    const node = host.current;
    if (!node || !enabled) return;
    let disposed = false;
    let cleanup = () => {};
    void import("@/cenas/shadow-core-scene").then(({ mountShadowCore }) => {
      if (disposed) return;
      try { cleanup = mountShadowCore(node, compact || quality === "media", () => setFailed(true), undefined, moduleId); }
      catch { setFailed(true); }
    }).catch(() => setFailed(true), undefined, moduleId);
    return () => { disposed = true; cleanup(); };
  }, [enabled, quality, compact, moduleId, pathname]);
  return <div ref={host} data-core-mode={enabled ? "webgl" : effects === "off" || effectIntensity === 0 ? "off" : "fallback"} data-core-module={moduleId} className="ninja-immersive-environment fixed inset-0 pointer-events-none" aria-hidden="true">
    {!enabled && !operational && effects !== "off" && effectIntensity > 0 && <div className="shadow-core-fallback"><i /><i /><i /></div>}
  </div>;
}
