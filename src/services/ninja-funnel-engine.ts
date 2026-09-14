import type { NinjaCrmLead, NinjaLeadStage } from "./ninja-crm-engine";

export type NinjaFunnelStep = {
  stage: NinjaLeadStage;
  label: string;
  visitors: number;
  leads: number;
  conversionRate: number;
};

export type NinjaFunnelSnapshot = {
  totalLeads: number;
  qualifiedLeads: number;
  proposals: number;
  won: number;
  leadToWinRate: number;
};

export function buildNinjaFunnelSnapshot(leads: NinjaCrmLead[]): NinjaFunnelSnapshot {
  const count = (stage: NinjaLeadStage) => leads.filter((lead) => lead.stage === stage).length;
  const totalLeads = leads.length;
  const qualifiedLeads = count("qualified");
  const proposals = count("proposal");
  const won = count("won");
  return {
    totalLeads,
    qualifiedLeads,
    proposals,
    won,
    leadToWinRate: totalLeads ? (won / totalLeads) * 100 : 0,
  };
}

export function calculateNinjaConversion(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return Math.max(0, Math.min(100, (numerator / denominator) * 100));
}
