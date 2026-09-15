import type { ApiScope } from "./ninja-public-api-contract";

export type ApiKeyRecord = {
  id: string;
  projectId: string;
  scopes: ApiScope[];
  revokedAt: string | null;
  expiresAt: string | null;
};

export function isApiKeyUsable(key: ApiKeyRecord, requiredScope: ApiScope, now = new Date()): boolean {
  if (key.revokedAt && new Date(key.revokedAt) <= now) return false;
  if (key.expiresAt && new Date(key.expiresAt) <= now) return false;
  return key.scopes.includes(requiredScope);
}

export function maskApiKey(value: string): string {
  if (value.length <= 8) return "••••••••";
  return `${value.slice(0, 4)}••••••••${value.slice(-4)}`;
}
