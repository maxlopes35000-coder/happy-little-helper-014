import { useEffect } from "react";
import { recordUxMetric } from "@/lib/ninja-ux";

export function PwaRuntime() {
  useEffect(() => {
    const started = performance.now();
    recordUxMetric("app_boot", 0, { route: location.pathname });
    const ready = () => recordUxMetric("app_ready", performance.now() - started, { route: location.pathname });
    if (document.readyState === "complete") ready();
    else window.addEventListener("load", ready, { once: true });

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/pwa/sw.js", { scope: "/" }).catch((error) => {
        console.warn("PWA registration failed", error);
        recordUxMetric("pwa_registration_error", 0, { route: location.pathname });
      });
    }

    return () => window.removeEventListener("load", ready);
  }, []);

  return null;
}
