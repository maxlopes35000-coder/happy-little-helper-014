export type IdempotencyRecord = {
  key: string;
  projectId: string;
  requestHash: string;
  responseStatus: number;
  responseBody: string;
  createdAt: string;
};

export type IdempotencyDecision =
  | { kind: "new"; key: string }
  | { kind: "replay"; record: IdempotencyRecord }
  | { kind: "conflict"; record: IdempotencyRecord };

export function buildIdempotencyKey(projectId: string, clientKey: string): string {
  const project = projectId.trim();
  const client = clientKey.trim();
  if (!project) throw new Error("projectId is required");
  if (!client) throw new Error("idempotency key is required");
  return `${project}:${client}`;
}

export function sameIdempotentRequest(existing: IdempotencyRecord, requestHash: string): boolean {
  return existing.requestHash === requestHash;
}

/**
 * Pure decision layer for API handlers. Persistence must enforce a unique key
 * on (project_id, idempotency_key); this function never treats a different
 * request body as a safe replay.
 */
export function decideIdempotency(
  projectId: string,
  clientKey: string,
  requestHash: string,
  existing?: IdempotencyRecord,
): IdempotencyDecision {
  const key = buildIdempotencyKey(projectId, clientKey);
  if (!existing) return { kind: "new", key };
  return sameIdempotentRequest(existing, requestHash)
    ? { kind: "replay", record: existing }
    : { kind: "conflict", record: existing };
}
