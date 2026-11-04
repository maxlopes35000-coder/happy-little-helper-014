import { useEffect, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { isValidMeasurementId, shouldTrackHost, trackablePagePath } from "@/services/analytics-tracking";
import { getAnalyticsMeasurementId } from "@/lib/analytics-config.functions";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const BUILD_MEASUREMENT_ID = import.meta.env.VITE_LOVABLE_CONNECTOR_GOOGLE_ANALYTICS_API_KEY as string | undefined;

// Counts page views on the published site with Google Analytics (gtag.js).
export function GoogleAnalyticsRuntime() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const ready = useRef(false);
  const [measurementId, setMeasurementId] = useState<string | null>(null);

  // The published build may lack the VITE_ value (.env is git-ignored): ask the server's connection then.
  useEffect(() => {
    if (!shouldTrackHost({ hostname: location.hostname, isDev: import.meta.env.DEV, inIframe: window.self !== window.top })) return;
    if (isValidMeasurementId(BUILD_MEASUREMENT_ID)) { setMeasurementId(BUILD_MEASUREMENT_ID.trim()); return; }
    let alive = true;
    getAnalyticsMeasurementId().then((r) => { if (alive && isValidMeasurementId(r.measurementId)) setMeasurementId(r.measurementId); }).catch(() => { /* no tracking when unavailable */ });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!measurementId || ready.current) return;
    const id = measurementId;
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
    const path = trackablePagePath(location.pathname);
    window.gtag("event", "page_view", { page_path: path, page_location: `${location.origin}${path}`, page_title: document.title });
  }, [measurementId]);

  useEffect(() => {
    if (!ready.current || !window.gtag) return;
    const path = trackablePagePath(pathname);
    window.gtag("event", "page_view", { page_path: path, page_location: `${location.origin}${path}`, page_title: document.title });
  }, [pathname]);

  return null;
}
