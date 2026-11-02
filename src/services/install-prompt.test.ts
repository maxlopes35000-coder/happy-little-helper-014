import { describe, expect, it } from "vitest";
import { detectInstallPlatform, shouldOfferInstall } from "./install-prompt";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
const IPHONE_CHROME = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0 Mobile/15E148 Safari/604.1";
const MAC_SAFARI = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15";
const FIREFOX_WIN = "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:120.0) Gecko/20100101 Firefox/120.0";
const DAY = 86_400_000;

describe("install prompt", () => {
  it("uses the browser's own install button when it offers one (Chrome/Edge on phone or PC)", () => {
    expect(detectInstallPlatform(FIREFOX_WIN, 0, true)).toBe("native-prompt");
  });
  it("shows Share → Add to Home Screen steps on iPhone Safari", () => {
    expect(detectInstallPlatform(IPHONE)).toBe("ios-safari");
  });
  it("does not offer install in iPhone Chrome, which cannot install", () => {
    expect(detectInstallPlatform(IPHONE_CHROME)).toBe("unsupported");
  });
  it("shows Add to Dock steps on Mac Safari", () => {
    expect(detectInstallPlatform(MAC_SAFARI)).toBe("mac-safari");
  });
  it("hides the card for 7 days after it is closed", () => {
    const base = { platform: "native-prompt" as const, isStandalone: false, isEmbedded: false, now: 100 * DAY };
    expect(shouldOfferInstall({ ...base, dismissedAt: 100 * DAY - 6 * DAY })).toBe(false);
    expect(shouldOfferInstall({ ...base, dismissedAt: 100 * DAY - 7 * DAY })).toBe(true);
  });
  it("never shows once the app is already installed and open as an app", () => {
    expect(shouldOfferInstall({ platform: "native-prompt", isStandalone: true, isEmbedded: false, dismissedAt: null, now: 0 })).toBe(false);
  });
});
