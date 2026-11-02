/**
 * Automation rules (pure). Mirrors the automation_rules_fill trigger: the database is authoritative,
 * this module only validates the form early, labels things in Portuguese and summarizes runs.
 * Rule: messages always wait for a person (the app has no sending provider) and automations never chain.
 */
export type TriggerType = "contact_created" | "contact_stage_changed" | "order_paid";
export type ActionType = "add_tag" | "set_stage" | "add_note" | "create_alert" | "send_message";
export type RunStatus = "executed" | "pending_approval" | "approved" | "rejected" | "skipped" | "failed";
export type Stage = "lead" | "qualified" | "proposal" | "won" | "lost";

export const STAGES: Stage[] = ["lead", "qualified", "proposal", "won", "lost"];
export const STAGE_LABEL: Record<Stage, string> = { lead: "Novo contato", qualified: "Interessado", proposal: "Proposta enviada", won: "Fechou", lost: "Perdido" };

export const TRIGGER_LABEL: Record<TriggerType, string> = {
  contact_created: "Quando um contato é cadastrado",
  contact_stage_changed: "Quando um contato muda de etapa",
  order_paid: "Quando uma venda é paga",
};
export const ACTION_LABEL: Record<ActionType, string> = {
  add_tag: "Adicionar etiqueta",
  set_stage: "Mudar a etapa do contato",
  add_note: "Registrar anotação no contato",
  create_alert: "Criar alerta para a equipe",
  send_message: "Preparar mensagem (você envia)",
};
export const RUN_STATUS_LABEL: Record<RunStatus, string> = {
  executed: "Executada",
  pending_approval: "Aguardando aprovação",
  approved: "Aprovada — envio manual",
  rejected: "Recusada",
  skipped: "Pulada",
  failed: "Falhou",
};

export type RuleInput = {
  name: string;
  trigger_type: TriggerType;
  trigger_stage: Stage | null;
  condition_source: string | null;
  action_type: ActionType;
  action_value: string;
  requires_approval: boolean;
};

const MAX_VALUE: Record<ActionType, number> = { add_tag: 40, set_stage: 20, add_note: 500, create_alert: 160, send_message: 1000 };

/** Messages always need approval; the rest run alone unless the person asked to approve. */
export function needsApproval(action: ActionType, requested: boolean): boolean {
  return action === "send_message" ? true : requested;
}

export function validateRule(input: RuleInput): { ok: boolean; errors: Partial<Record<keyof RuleInput, string>>; value: RuleInput } {
  const errors: Partial<Record<keyof RuleInput, string>> = {};
  const name = input.name.trim();
  const action_value = input.action_value.trim();
  const condition_source = input.condition_source?.trim().toLowerCase() || null;
  const trigger_stage = input.trigger_type === "contact_stage_changed" ? input.trigger_stage : null;
  if (!name) errors.name = "Dê um nome para a automação.";
  else if (name.length > 80) errors.name = "Use até 80 caracteres.";
  if (!action_value) errors.action_value = "Preencha o que a ação deve fazer.";
  else if (action_value.length > MAX_VALUE[input.action_type]) errors.action_value = `Use até ${MAX_VALUE[input.action_type]} caracteres.`;
  if (input.action_type === "set_stage" && !STAGES.includes(action_value as Stage)) errors.action_value = "Escolha uma etapa.";
  if (input.action_type === "set_stage" && trigger_stage && trigger_stage === action_value) errors.action_value = "A etapa de destino não pode ser a mesma do gatilho.";
  if (condition_source && condition_source.length > 60) errors.condition_source = "Use até 60 caracteres.";
  const value: RuleInput = { ...input, name, action_value, condition_source, trigger_stage, requires_approval: needsApproval(input.action_type, input.requires_approval) };
  return { ok: Object.keys(errors).length === 0, errors, value };
}

export function describeRule(r: Pick<RuleInput, "trigger_type" | "trigger_stage" | "condition_source" | "action_type" | "action_value" | "requires_approval">): string {
  const when = r.trigger_type === "contact_stage_changed" && r.trigger_stage
    ? `Quando um contato vai para "${STAGE_LABEL[r.trigger_stage]}"`
    : TRIGGER_LABEL[r.trigger_type];
  const cond = r.condition_source ? ` e veio de "${r.condition_source}"` : "";
  const value = r.action_type === "set_stage" ? STAGE_LABEL[r.action_value as Stage] ?? r.action_value : r.action_value;
  const how = needsApproval(r.action_type, r.requires_approval) ? " — espera sua aprovação" : " — automático";
  return `${when}${cond}: ${ACTION_LABEL[r.action_type].toLowerCase()} "${value}"${how}.`;
}

export function summarizeRuns(runs: { status: RunStatus }[]): Record<RunStatus, number> {
  const out: Record<RunStatus, number> = { executed: 0, pending_approval: 0, approved: 0, rejected: 0, skipped: 0, failed: 0 };
  for (const r of runs) if (r.status in out) out[r.status] += 1;
  return out;
}
