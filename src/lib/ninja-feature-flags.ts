export type FeatureFlagContext = { userId?: string; rolloutPercent?: number; localOverride?: boolean };

const DEFAULT_FLAGS: Record<string, boolean> = {
  "dashboard-customization": true,
  "c15-ux-foundation": true,
};

function hash(value: string) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) { h ^= value.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) % 100;
}

export function isFeatureEnabled(flag: string, context: FeatureFlagContext = {}) {
  if (context.localOverride !== undefined) return context.localOverride;
  if (typeof window !== "undefined") {
    const override = localStorage.getItem(`ninja:flag:${flag}`);
    if (override === "on") return true;
    if (override === "off") return false;
  }
  if (DEFAULT_FLAGS[flag] === false) return false;
  const rollout = Math.max(0, Math.min(100, context.rolloutPercent ?? 100));
  if (rollout >= 100) return true;
  if (rollout <= 0) return false;
  const identity = context.userId ?? "anonymous-browser";
  return hash(`${flag}:${identity}`) < rollout;
}

export function setLocalFeatureFlag(flag: string, enabled: boolean | null) {
  if (typeof window === "undefined") return;
  const key = `ninja:flag:${flag}`;
  if (enabled === null) localStorage.removeItem(key);
  else localStorage.setItem(key, enabled ? "on" : "off");
}
