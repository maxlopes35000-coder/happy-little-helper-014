import { createServerFn } from "@tanstack/react-start";
import { isValidMeasurementId } from "@/services/analytics-tracking";

/**
 * Public on purpose: a GA4 Measurement ID (G-…) is not a secret — every visitor's browser receives it in
 * the gtag script. The browser build cannot rely on VITE_* values because `.env` is git-ignored, so the
 * id is read from the linked Google Analytics connection on the server and returned only when it has
 * the Measurement ID format (anything else returns null and is never echoed).
 */
export const getAnalyticsMeasurementId = createServerFn({ method: "GET" }).handler(async () => {
  const value = process.env.GOOGLE_ANALYTICS_API_KEY?.trim() ?? "";
  return { measurementId: isValidMeasurementId(value) ? value : null };
});
