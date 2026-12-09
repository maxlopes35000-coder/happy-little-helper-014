// Browser side of /api/integrations/readiness.
// Why this file exists: five screens called the route with whatever access token getSession()
// returned. A tab idle for a while sent an expired token and the route answered invalid_session,
// with no retry. This helper renews first, retries once, and returns typed data or a safe code.
import { supabase } from "@/integrations/supabase/client";
import { getFreshAccessToken } from "@/lib/session-retry";
import type { IntegrationReadiness } from "@/services/integration-readiness.server";

export type IntegrationReadinessPayload = {
  evidenceStatus: string;
  checkedAt: string;
  summary: { connected: number; configured: number; catalog: number };
  integrations: IntegrationReadiness[];
  providers: Record<string, { ready: boolean; missing: string[] }>;
  presentSecretNames: string[];
};

export class ReadinessError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, status: number, message?: string) {
    super(message ?? code);
    this.name = "ReadinessError";
    this.code = code;
    this.status = status;
  }
}

const SAFE_MESSAGES: Record<string, string> = {
  authentication_required: "Entre na sua conta para verificar as integrações.",
  session_expired: "Sua sessão expirou. Renove e tente de novo.",
  invalid_session: "A sessão não foi aceita. Entre novamente.",
  project_id_required: "Escolha um projeto antes de verificar as integrações.",
  project_not_found: "Este projeto não existe ou não está mais disponível.",
  integration_readiness_forbidden: "Sua conta não tem acesso a este projeto.",
  integration_readiness_failed: "O servidor não conseguiu verificar as integrações agora.",
};

function safeMessage(code: string): string {
  return SAFE_MESSAGES[code] ?? "Não foi possível verificar as integrações agora.";
}

/** One renewal + one retry; never sends a token from another project and never invents a state. */
export async function fetchIntegrationReadiness(projectId: string): Promise<IntegrationReadinessPayload> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const token = await getFreshAccessToken();
    if (!token) throw new ReadinessError("authentication_required", 401, safeMessage("authentication_required"));

    const response = await fetch(`/api/integrations/readiness?projectId=${encodeURIComponent(projectId)}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    }).catch(() => null);
    if (!response) {
      throw new ReadinessError("readiness_network_failed", 0, "Sem conexão com o servidor agora. Tente de novo.");
    }

    if (response.status === 401 && attempt === 0) {
      const { data } = await supabase.auth.refreshSession();
      if (data.session) continue;
    }

    const body = (await response.json().catch(() => ({}))) as Partial<IntegrationReadinessPayload> & { error?: string };
    if (!response.ok) {
      const code = body.error ?? "integration_readiness_failed";
      throw new ReadinessError(code, response.status, safeMessage(code));
    }

    return {
      evidenceStatus: body.evidenceStatus ?? "observed",
      checkedAt: body.checkedAt ?? new Date().toISOString(),
      summary: body.summary ?? { connected: 0, configured: 0, catalog: 0 },
      integrations: body.integrations ?? [],
      providers: body.providers ?? {},
      presentSecretNames: body.presentSecretNames ?? [],
    };
  }

  throw new ReadinessError("session_expired", 401, safeMessage("session_expired"));
}
