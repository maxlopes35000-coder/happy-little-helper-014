import type { NinjaDataDisclosure, NinjaHealthStatus } from "../lib/domain-contracts";
import { calculateNinjaScore } from "./ninja-score";

export type CommandMetric = { id: "revenue" | "conversions" | "profit" | "ninja_score"; label: string; value: string; status: string; health: NinjaHealthStatus; disclosure: NinjaDataDisclosure | null };
export type ObservedCommandInput = { revenueCents: number; conversions: number; profitCents: number; spendCents: number; impressions: number; clicks: number; hasData: boolean; observedAt?: string | null };
export type OperationalAlert = { severity: "info" | "warning" | "critical"; message: string; source: string };
export type IntegrationStatus = { name: string; category: string; status: NinjaHealthStatus; message: string };

const disclosure: NinjaDataDisclosure = { kind: "DEMO DATA", source: "NINJA PROMAX local demonstration", timestamp: new Date().toISOString() };
export type CommandCenterMode = "empty" | "demo";

export function calculateNinjaHealth(connected: number, total: number): NinjaHealthStatus {
  if (total <= 0 || connected <= 0) return "disconnected";
  if (connected >= total) return "success";
  return "warning";
}

function observedDisclosure(input: ObservedCommandInput): NinjaDataDisclosure {
  return { kind: "OBSERVED DATA", source: "NINJA PROMAX live metrics", timestamp: input.observedAt ?? new Date().toISOString() };
}

export const commandCenterService = {
  getMetrics(mode: CommandCenterMode = "empty", observed?: ObservedCommandInput): CommandMetric[] {
    if (mode === "demo") return [
      { id: "revenue", label: "Revenue", value: "R$ 192.453", status: "DEMO DATA • +18,4% vs. previous period", health: "success", disclosure },
      { id: "conversions", label: "Conversions", value: "387", status: "DEMO DATA • funnel events simulated", health: "success", disclosure },
      { id: "profit", label: "Net Profit", value: "R$ 74.812", status: "DEMO DATA • configurable cost model", health: "success", disclosure },
      { id: "ninja_score", label: "NINJA Score", value: "84/100", status: "DEMO DATA • explained health score", health: "warning", disclosure },
    ];

    if (observed?.hasData) {
      const score = calculateNinjaScore(observed);
      const dataDisclosure = observedDisclosure(observed);
      const money = (cents: number) => `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;
      return [
        { id: "revenue", label: "Revenue", value: money(observed.revenueCents), status: "OBSERVED DATA • fonte: métricas ao vivo", health: "success", disclosure: dataDisclosure },
        { id: "conversions", label: "Conversions", value: String(observed.conversions), status: "OBSERVED DATA • compras/conversões verificadas", health: "success", disclosure: dataDisclosure },
        { id: "profit", label: "Net Profit", value: money(observed.profitCents), status: "OBSERVED DATA • receita menos custos conhecidos", health: observed.profitCents >= 0 ? "success" : "warning", disclosure: dataDisclosure },
        { id: "ninja_score", label: "NINJA Score", value: score.score === null ? "—" : `${score.score}/100`, status: `OBSERVED DATA • ${score.factors.length} fatores explicáveis`, health: score.score !== null && score.score >= 70 ? "success" : "warning", disclosure: dataDisclosure },
      ];
    }

    return [
      { id: "revenue", label: "Revenue", value: "—", status: "No verified source", health: "disconnected", disclosure: null },
      { id: "conversions", label: "Conversions", value: "—", status: "Tracking not connected", health: "disconnected", disclosure: null },
      { id: "profit", label: "Profit", value: "—", status: "Calculation foundation ready", health: "warning", disclosure: null },
      { id: "ninja_score", label: "NINJA Score", value: "—", status: "Awaiting observed data", health: "warning", disclosure: null },
    ];
  },
  summarizeIntegrations(integrations: IntegrationStatus[]) {
    const connected = integrations.filter((item) => item.status === "success").length;
    return { connected, total: integrations.length, health: calculateNinjaHealth(connected, integrations.length), updatedAt: new Date().toISOString() };
  },
  buildOperationalAlerts(integrations: IntegrationStatus[]): OperationalAlert[] {
    return integrations.flatMap((item) => item.status === "success" ? [] : [{ severity: item.status === "disconnected" ? "critical" : "warning", source: item.name, message: item.message }]);
  },
  getIntegrations(mode: CommandCenterMode = "empty"): IntegrationStatus[] {
    if (mode === "demo") return [
      { name: "Meta Ads", category: "Traffic", status: "success", message: "Demo sync healthy" },
      { name: "Google Analytics", category: "Analytics", status: "success", message: "Demo events flowing" },
      { name: "Stripe", category: "Payments", status: "warning", message: "Provider adapter ready" },
      { name: "Webhooks", category: "Automation", status: "success", message: "Demo delivery verified" },
    ];
    return [
      { name: "Meta Ads", category: "Traffic", status: "disconnected", message: "Not connected" },
      { name: "Google Analytics", category: "Analytics", status: "disconnected", message: "Not connected" },
      { name: "Payment provider", category: "Payments", status: "disconnected", message: "Provider required" },
      { name: "Webhooks", category: "Automation", status: "warning", message: "Endpoint not configured" },
    ];
  },
};
