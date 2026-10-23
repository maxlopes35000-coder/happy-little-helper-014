import { useEffect } from "react";
import { recordUxMetric } from "@/lib/ninja-ux";

export function PwaRuntime() {
  useEffect(() => {
    const started = performance.now();
    recordUxMetric("app_boot", 0, { route: location.pathname });
    const ready = () => recordUxMetric("app_ready", performance.now() - started, { route: location.pathname });
    const onError = (event: ErrorEvent) => recordUxMetric("client_error", 0, { route: location.pathname, message: event.message.slice(0, 120) });
    const onUnhandled = () => recordUxMetric("unhandled_rejection", 0, { route: location.pathname });
    if (document.readyState === "complete") ready();
    else window.addEventListener("load", ready, { once: true });

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onUnhandled);

    if ("serviceWorker" in navigator) {
      // Never cache inside the editor preview or dev server: a stale worker there
      // would keep serving old code after every change.
      const host = location.hostname;
      const isPreview = import.meta.env.DEV || window.self !== window.top || host.startsWith("id-preview--") || host.endsWith(".lovableproject.com") || host === "localhost";
      if (isPreview) {
        void navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((reg) => void reg.unregister())).catch(() => undefined);
      } else {
        // The worker lives at the site root so its scope can cover every page.
        navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((error) => {
          console.warn("PWA registration failed", error);
          recordUxMetric("pwa_registration_error", 0, { route: location.pathname });
        });
      }
    }

    return () => { window.removeEventListener("load", ready); window.removeEventListener("error", onError); window.removeEventListener("unhandledrejection", onUnhandled); };
  }, []);

  return null;
}
