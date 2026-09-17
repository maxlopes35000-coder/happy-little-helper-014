import type { ApiScope } from "./ninja-public-api-contract";

export const NINJA_API_KEY_PREFIX = "ninja_live_" as const;

export type ApiKeyRecord = {
  id: string;
  projectId: string;
  scopes: ApiScope[];
  revokedAt: string | null;
  expiresAt: string | null;
};

function isValidDate(value: string): boolean {
  return !Number.isNaN(Date.parse(value));
}

export function isApiKeyUsable(key: ApiKeyRecord, requiredScope: ApiScope, now = new Date()): boolean {
  if (!isValidDate(now.toISOString())) return false;
  if (key.revokedAt && (!isValidDate(key.revokedAt) || new Date(key.revokedAt) <= now)) return false;
  if (key.expiresAt && (!isValidDate(key.expiresAt) || new Date(key.expiresAt) <= now)) return false;
  return key.scopes.includes(requiredScope);
}

export function isNinjaLiveApiKey(value: string): boolean {
  return /^ninja_live_[A-Za-z0-9_-]{16,256}$/.test(value);
}

export function maskApiKey(value: string): string {
  if (value.length <= 8) return "••••••••";
  return `${value.slice(0, 4)}••••••••${value.slice(-4)}`;
}

export async function hashApiKey(value: string): Promise<string> {
  if (!isNinjaLiveApiKey(value)) throw new Error("Invalid NINJA API key format");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function apiKeysMatch(storedHash: string, presentedKey: string): Promise<boolean> {
  if (!/^[a-f0-9]{64}$/.test(storedHash) || !isNinjaLiveApiKey(presentedKey)) return false;
  const presentedHash = await hashApiKey(presentedKey);
  return presentedHash === storedHash;
}
