import { describe, expect, it } from "vitest";
import { createNinjaTrackSession, updateNinjaTrackSession } from "./ninja-track-session";

describe("ninja track session", () => {
  it("preserves first touch while updating last touch", () => {
    const first = createNinjaTrackSession("s1", "2026-09-14T12:00:00.000Z");
    const withGoogle = updateNinjaTrackSession(
      first,
      { source: "google", medium: "cpc", campaign: "launch" },
      "/?utm_source=google",
      "2026-09-14T12:01:00.000Z",
    );
    const withMeta = updateNinjaTrackSession(
      withGoogle,
      { source: "meta", medium: "paid_social", campaign: "retarget" },
      "/?utm_source=meta",
      "2026-09-14T12:05:00.000Z",
    );

    expect(withMeta.firstTouch?.source).toBe("google");
    expect(withMeta.lastTouch?.source).toBe("meta");
  });

  it("does not create attribution from an empty UTM payload", () => {
    const session = createNinjaTrackSession("s2");
    const updated = updateNinjaTrackSession(session, {});
    expect(updated.firstTouch).toBeUndefined();
    expect(updated.lastTouch).toBeUndefined();
  });
});
