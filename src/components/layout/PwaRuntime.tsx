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

    // Manifest-only installation. The same-path cleanup worker is fetched by
    // already-registered browsers; do not register app-shell workers anew.
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.getRegistrations().then((regs) => {
        for (const reg of regs) {
          const url = reg.active?.scriptURL ?? reg.waiting?.scriptURL ?? reg.installing?.scriptURL;
          if (!url || new URL(url).pathname !== "/sw.js") continue;
          if (import.meta.env.DEV || window.self !== window.top) void reg.unregister();
          else void reg.update().catch(() => undefined);
        }
      }).catch(() => undefined);
    }

    return () => { window.removeEventListener("load", ready); window.removeEventListener("error", onError); window.removeEventListener("unhandledrejection", onUnhandled); };
  }, []);

  return null;
}
