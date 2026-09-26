export type NinjaAlertMetrics = {
  revenueCents: number;
  spendCents: number;
  roas: number | null;
  ctr: number | null;
  cpmCents: number | null;
  conversions: number;
  trackingEvents: number;
};

export type NinjaAlertRule = {
  id: "roas_drop" | "ctr_drop" | "cpm_spike" | "no_conversion" | "revenue_drop" | "tracking_stopped";
  severity: "info" | "warning" | "critical";
  title: string;
  detail: string;
};

export function evaluateNinjaAlertRules(current: NinjaAlertMetrics, previous?: NinjaAlertMetrics): NinjaAlertRule[] {
  const alerts: NinjaAlertRule[] = [];
  if (previous?.roas != null && current.roas != null && previous.roas > 0 && current.roas <= previous.roas * 0.8) {
    alerts.push({ id: "roas_drop", severity: "warning", title: "ROAS caiu 20% ou mais", detail: "O ROAS observado está pelo menos 20% abaixo do período comparável anterior." });
  }
  if (previous?.ctr != null && current.ctr != null && previous.ctr > 0 && current.ctr <= previous.ctr * 0.8) {
    alerts.push({ id: "ctr_drop", severity: "warning", title: "CTR caiu 20% ou mais", detail: "A taxa de cliques observada está pelo menos 20% abaixo do período comparável anterior." });
  }
  if (previous?.cpmCents != null && current.cpmCents != null && previous.cpmCents > 0 && current.cpmCents >= previous.cpmCents * 1.3) {
    alerts.push({ id: "cpm_spike", severity: "warning", title: "CPM subiu 30% ou mais", detail: "O CPM observado está pelo menos 30% acima do período comparável anterior." });
  }
  if (current.spendCents > 0 && current.conversions === 0) {
    alerts.push({ id: "no_conversion", severity: "critical", title: "Nenhuma conversão registrada", detail: "Há gasto observado no período, mas nenhuma conversão observada foi registrada." });
  }
  if (previous?.revenueCents != null && previous.revenueCents > 0 && current.revenueCents <= previous.revenueCents * 0.8) {
    alerts.push({ id: "revenue_drop", severity: "warning", title: "Receita caiu 20% ou mais", detail: "A receita observada está pelo menos 20% abaixo do período comparável anterior." });
  }
  if (current.trackingEvents === 0) {
    alerts.push({ id: "tracking_stopped", severity: "critical", title: "Tracking sem eventos", detail: "Nenhum evento de tracking observado no período analisado." });
  }
  return alerts;
}


export function buildNinjaAlertFingerprint(input: {
  projectId: string;
  ruleId: NinjaAlertRule["id"];
  windowKey: string;
}): string {
  return [input.projectId, input.ruleId, input.windowKey].join(":");
}
