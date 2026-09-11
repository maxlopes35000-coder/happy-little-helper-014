import type { NinjaDataDisclosure, NinjaHealthStatus } from "../lib/domain-contracts";

export type CommandMetric = {
  id: "revenue" | "conversions" | "profit" | "ninja_score";
  label: string;
  value: string;
  status: string;
  health: NinjaHealthStatus;
  disclosure: NinjaDataDisclosure | null;
};

const emptyMetric = (
  id: CommandMetric["id"],
  label: string,
  status: string,
): CommandMetric => ({
  id,
  label,
  value: "—",
  status,
  health: "disconnected",
  disclosure: null,
});

export const commandCenterService = {
  getMetrics(): CommandMetric[] {
    return [
      emptyMetric("revenue", "Revenue", "No verified source"),
      emptyMetric("conversions", "Conversions", "Tracking not connected"),
      emptyMetric("profit", "Profit", "Calculation foundation"),
      emptyMetric("ninja_score", "NINJA Score", "Awaiting observed data"),
    ];
  },
};