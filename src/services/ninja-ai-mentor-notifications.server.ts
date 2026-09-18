import { createHmac } from "node:crypto";
import type { MentorInsight } from "./ninja-ai-mentor";

export type MentorNotification = {
  event: "mentor.proactive_signal";
  requestId: string;
  observedAt: string;
  projectId: string;
  headline: string;
  priority: "high" | "medium" | "low";
  recommendation: string;
  evidence: "OBSERVED";
};

export function buildMentorNotification(projectId: string, insight: MentorInsight, requestId: string): MentorNotification | null {
  const recommendation = insight.recommendations[0];
  if (!recommendation || recommendation.evidence !== "OBSERVED") return null;
  return {
    event: "mentor.proactive_signal",
    requestId,
    observedAt: insight.generatedAt,
    projectId,
    headline: insight.headline,
    priority: recommendation.priority,
    recommendation: recommendation.action,
    evidence: "OBSERVED",
  };
}

export async function deliverMentorWebhook(
  webhookUrl: string | undefined,
  signingSecret: string | undefined,
  payload: MentorNotification,
): Promise<{ delivered: boolean; status: "delivered" | "not_connected" | "error"; detail: string }> {
  if (!webhookUrl || !signingSecret) {
    return { delivered: false, status: "not_connected", detail: "Webhook de notificações não configurado." };
  }

  let url: URL;
  try {
    url = new URL(webhookUrl);
    if (url.protocol !== "https:") return { delivered: false, status: "error", detail: "Webhook deve usar HTTPS." };
  } catch {
    return { delivered: false, status: "error", detail: "URL de webhook inválida." };
  }

  const body = JSON.stringify(payload);
  const signature = createHmac("sha256", signingSecret).update(body).digest("hex");
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", "x-ninja-signature": signature },
      body,
    });
    return response.ok
      ? { delivered: true, status: "delivered", detail: "Notificação entregue ao webhook configurado." }
      : { delivered: false, status: "error", detail: `Webhook respondeu HTTP ${response.status}.` };
  } catch {
    return { delivered: false, status: "error", detail: "Falha de rede ao entregar notificação." };
  }
}
