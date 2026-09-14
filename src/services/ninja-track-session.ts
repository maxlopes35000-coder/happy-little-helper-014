import type { NinjaUtm } from "./ninja-track-engine";

export type NinjaTrackSession = {
  sessionId: string;
  firstTouch?: NinjaUtm;
  lastTouch?: NinjaUtm;
  landingUrl?: string;
  updatedAt: string;
};

/** Keeps first-touch and last-touch campaign context without inventing missing values. */
export function updateNinjaTrackSession(
  session: NinjaTrackSession,
  utm: NinjaUtm,
  landingUrl?: string,
  now = new Date().toISOString(),
): NinjaTrackSession {
  const hasUtm = Object.values(utm).some(Boolean);
  if (!hasUtm && !landingUrl) return { ...session, updatedAt: now };

  const nextTouch = hasUtm ? { ...utm } : undefined;
  return {
    ...session,
    firstTouch: session.firstTouch ?? nextTouch,
    lastTouch: nextTouch ?? session.lastTouch,
    landingUrl: landingUrl ?? session.landingUrl,
    updatedAt: now,
  };
}

export function createNinjaTrackSession(sessionId: string, now = new Date().toISOString()): NinjaTrackSession {
  if (!sessionId.trim()) throw new Error("sessionId is required");
  return { sessionId, updatedAt: now };
}
