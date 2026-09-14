export type NinjaLeadStage = "new" | "qualified" | "proposal" | "won" | "lost";

export type NinjaCrmLead = {
  id: string;
  name: string;
  email?: string;
  source?: string;
  stage: NinjaLeadStage;
  score: number;
  createdAt: string;
  updatedAt: string;
};

export type NinjaFunnelStage = {
  stage: NinjaLeadStage;
  label: string;
  count: number;
  conversionFromPrevious?: number;
};

const stageOrder: NinjaLeadStage[] = ["new", "qualified", "proposal", "won", "lost"];

export function validateCrmLead(lead: NinjaCrmLead): boolean {
  return Boolean(
    lead.id &&
    lead.name.trim() &&
    stageOrder.includes(lead.stage) &&
    Number.isFinite(lead.score) &&
    lead.score >= 0 &&
    lead.score <= 100 &&
    !Number.isNaN(Date.parse(lead.createdAt)) &&
    !Number.isNaN(Date.parse(lead.updatedAt)),
  );
}

export function moveLeadToStage(
  lead: NinjaCrmLead,
  stage: NinjaLeadStage,
  updatedAt = new Date().toISOString(),
): NinjaCrmLead {
  if (!validateCrmLead(lead)) throw new Error("Cannot move an invalid CRM lead");
  return { ...lead, stage, updatedAt };
}

export function buildNinjaFunnel(leads: NinjaCrmLead[]): NinjaFunnelStage[] {
  const activeStages: Array<{ stage: NinjaLeadStage; label: string }> = [
    { stage: "new", label: "Novos" },
    { stage: "qualified", label: "Qualificados" },
    { stage: "proposal", label: "Proposta" },
    { stage: "won", label: "Ganhos" },
  ];

  let previous: number | undefined;
  return activeStages.map(({ stage, label }) => {
    const count = leads.filter((lead) => lead.stage === stage).length;
    const conversionFromPrevious =
      previous === undefined ? undefined : previous > 0 ? (count / previous) * 100 : 0;
    previous = count;
    return { stage, label, count, conversionFromPrevious };
  });
}

export function calculateLeadScore(input: {
  hasEmail: boolean;
  hasSource: boolean;
  engaged: boolean;
  converted: boolean;
}): number {
  const score =
    (input.hasEmail ? 20 : 0) +
    (input.hasSource ? 15 : 0) +
    (input.engaged ? 30 : 0) +
    (input.converted ? 35 : 0);
  return Math.min(100, score);
}


export type NinjaCrmStageChange = {
  leadId: string;
  from: NinjaLeadStage;
  to: NinjaLeadStage;
  occurredAt: string;
};

export function createCrmStageChange(
  lead: NinjaCrmLead,
  to: NinjaLeadStage,
  occurredAt = new Date().toISOString(),
): NinjaCrmStageChange {
  return {
    leadId: lead.id,
    from: lead.stage,
    to,
    occurredAt,
  };
}
