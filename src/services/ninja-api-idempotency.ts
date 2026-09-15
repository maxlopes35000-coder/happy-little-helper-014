export type IdempotencyRecord = { key: string; projectId: string; requestHash: string; responseStatus: number; responseBody: string; createdAt: string };

export function buildIdempotencyKey(projectId: string, clientKey: string): string {
  return `${projectId}:${clientKey.trim()}`;
}

export function sameIdempotentRequest(existing: IdempotencyRecord, requestHash: string): boolean {
  return existing.requestHash === requestHash;
}
