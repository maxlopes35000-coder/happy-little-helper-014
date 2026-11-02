// Pure rules for the floating "install the app" card.

export type InstallPlatform = "native-prompt" | "ios-safari" | "mac-safari" | "unsupported";

/** Days the card stays hidden after the person closes it. */
export const INSTALL_DISMISS_DAYS = 7;

export function detectInstallPlatform(userAgent: string, maxTouchPoints = 0, hasNativePrompt = false): InstallPlatform {
  if (hasNativePrompt) return "native-prompt";
  const ua = userAgent.toLowerCase();
  // iPadOS reports itself as "Macintosh" but has touch points.
  const isIos = /iphone|ipad|ipod/.test(ua) || (ua.includes("macintosh") && maxTouchPoints > 1);
  const isOtherBrowser = /crios|fxios|edgios|opios|chrome|chromium|android/.test(ua);
  if (isIos) return /crios|fxios|edgios|opios/.test(ua) ? "unsupported" : "ios-safari";
  if (ua.includes("macintosh") && ua.includes("safari") && !isOtherBrowser) return "mac-safari";
  return "unsupported";
}

export function shouldOfferInstall(input: {
  platform: InstallPlatform;
  isStandalone: boolean;
  isEmbedded: boolean;
  dismissedAt: number | null;
  now: number;
}): boolean {
  if (input.isStandalone || input.isEmbedded || input.platform === "unsupported") return false;
  if (input.dismissedAt !== null && input.now - input.dismissedAt < INSTALL_DISMISS_DAYS * 86_400_000) return false;
  return true;
}
