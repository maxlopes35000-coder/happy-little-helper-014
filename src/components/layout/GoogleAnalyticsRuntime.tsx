import { useEffect, useRef } from "react";
import { useRouterState } from "@tanstack/react-router";
import { isValidMeasurementId, shouldTrackHost, trackablePagePath } from "@/services/analytics-tracking";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const MEASUREMENT_ID = import.meta.env.VITE_LOVABLE_CONNECTOR_GOOGLE_ANALYTICS_API_KEY as string | undefined;

// Counts page views on the published site with Google Analytics (gtag.js).
export function GoogleAnalyticsRuntime() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const ready = useRef(false);

  useEffect(() => {
    if (!isValidMeasurementId(MEASUREMENT_ID)) return;
    if (!shouldTrackHost({ hostname: location.hostname, isDev: import.meta.env.DEV, inIframe: window.self !== window.top })) return;
    const id = MEASUREMENT_ID.trim();
    if (!document.querySelector(`script[data-ga="${id}"]`)) {
      const script = document.createElement("script");
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
      script.dataset.ga = id;
      document.head.appendChild(script);
    }
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params -- gtag.js needs the Arguments object
      window.dataLayer!.push(arguments);
    };
    window.gtag("set", "developer_id.dZjgwMW", true);
    window.gtag("js", new Date());
    // Page views are sent manually on every route change (SPA navigation).
    window.gtag("config", id, { send_page_view: false });
    ready.current = true;
  }, []);

  useEffect(() => {
    if (!ready.current || !window.gtag) return;
    const path = trackablePagePath(pathname);
    window.gtag("event", "page_view", { page_path: path, page_location: `${location.origin}${path}`, page_title: document.title });
  }, [pathname]);

  return null;
}
