import { randomUUID } from "node:crypto";
import { serviceRestHeaders } from "./supabase-rest-headers";

type AuditInput = {
  projectId: string;
  apiKeyId: string;
  requestId: string;
  method: string;
  resource: string;
  status: number;
  occurredAt?: string;
};

function env() {
  const url = process.env["SUPABASE_URL"]?.replace(/\/$/, "");
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!url || !key) throw new Error("Supabase server credentials are not configured");
  return { url, key };
}

export async function writeNinjaApiAudit(input: AuditInput): Promise<void> {
  const { url, key } = env();
  const response = await fetch(`${url}/rest/v1/ninja_api_audit`, {
    method: "POST",
    headers: {
      ...serviceRestHeaders(key),
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify({
      id: randomUUID(),
      project_id: input.projectId,
      api_key_id: input.apiKeyId,
      request_id: input.requestId,
      method: input.method,
      resource: input.resource,
      response_status: input.status,
      occurred_at: input.occurredAt ?? new Date().toISOString(),
    }),
  });
  if (!response.ok) throw new Error(`NINJA API audit write failed: ${response.status}`);
}
