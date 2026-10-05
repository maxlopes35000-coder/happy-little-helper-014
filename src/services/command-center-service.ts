import type { NinjaDataDisclosure, NinjaHealthStatus } from "../lib/domain-contracts";
import { calculateNinjaScore } from "./ninja-score";
import { formatMoneyLocalized } from "../i18n/runtime";
import { ptBR } from "../i18n/pt-BR";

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
      { id: "revenue", label: "Receita", value: "R$ 192.453", status: `${ptBR.data.demo} • +18,4% vs. período anterior`, health: "success", disclosure },
      { id: "conversions", label: "Conversões", value: "387", status: `${ptBR.data.demo} • eventos do funil simulados`, health: "success", disclosure },
      { id: "profit", label: "Lucro líquido", value: "R$ 74.812", status: `${ptBR.data.demo} • modelo de custos configurável`, health: "success", disclosure },
      { id: "ninja_score", label: "NINJA Score", value: "84/100", status: `${ptBR.data.demo} • pontuação de saúde explicável`, health: "warning", disclosure },
    ];

    if (observed?.hasData) {
      const score = calculateNinjaScore(observed);
      const dataDisclosure = observedDisclosure(observed);
      const money = (cents: number) => formatMoneyLocalized(cents);
      return [
        { id: "revenue", label: "Receita", value: money(observed.revenueCents), status: `${ptBR.data.observed} • fonte: métricas ao vivo`, health: "success", disclosure: dataDisclosure },
        { id: "conversions", label: "Conversões", value: String(observed.conversions), status: `${ptBR.data.observed} • compras/conversões verificadas`, health: "success", disclosure: dataDisclosure },
        { id: "profit", label: "Lucro líquido", value: money(observed.profitCents), status: `${ptBR.data.observed} • receita menos custos conhecidos`, health: observed.profitCents >= 0 ? "success" : "warning", disclosure: dataDisclosure },
        { id: "ninja_score", label: "NINJA Score", value: score.score === null ? "—" : `${score.score}/100`, status: `${ptBR.data.observed} • ${score.factors.length} fatores explicáveis`, health: score.score !== null && score.score >= 70 ? "success" : "warning", disclosure: dataDisclosure },
      ];
    }

    return [
      { id: "revenue", label: "Receita", value: "—", status: ptBR.data.noSource, health: "disconnected", disclosure: null },
      { id: "conversions", label: "Conversões", value: "—", status: ptBR.data.trackingDisconnected, health: "disconnected", disclosure: null },
      { id: "profit", label: "Lucro", value: "—", status: ptBR.data.calculationReady, health: "warning", disclosure: null },
      { id: "ninja_score", label: "NINJA Score", value: "—", status: ptBR.data.awaitingObserved, health: "warning", disclosure: null },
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
      { name: "Meta Ads", category: "Tráfego", status: "success", message: "Sincronização de demonstração saudável" },
      { name: "Google Analytics", category: "Análises", status: "success", message: "Eventos de demonstração fluindo" },
      { name: "Stripe", category: "Pagamentos", status: "warning", message: "Adaptador do provedor pronto" },
      { name: "Webhooks", category: "Automação", status: "success", message: "Entrega de demonstração verificada" },
    ];
    return [
      { name: "Meta Ads", category: "Tráfego", status: "disconnected", message: ptBR.health.disconnected },
      { name: "Google Analytics", category: "Análises", status: "disconnected", message: ptBR.health.disconnected },
      { name: "Provedor de pagamento", category: "Pagamentos", status: "disconnected", message: "Provedor necessário" },
      { name: "Webhooks", category: "Automação", status: "warning", message: "Endpoint não configurado" },
    ];
  },
};
