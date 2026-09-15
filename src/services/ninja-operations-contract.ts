export type NinjaDataKind = 'OBSERVED' | 'DEMO';

export type NinjaOperationStatus = 'READY' | 'RUNNING' | 'BLOCKED' | 'ERROR' | 'SUCCESS';

export type NinjaOperation = {
  id: string;
  module: string;
  action: string;
  status: NinjaOperationStatus;
  dataKind: NinjaDataKind;
  startedAt?: string;
  finishedAt?: string;
  provider?: string;
  message: string;
};

/**
 * The Command Center must never imply that an action happened when it did not.
 * Every automation-capable module should expose an explicit operational state.
 */
export function createOperationState(input: Omit<NinjaOperation, 'id'> & { id?: string }): NinjaOperation {
  return {
    id: input.id ?? crypto.randomUUID(),
    ...input,
  };
}

export function canExecuteExternalAction(operation: NinjaOperation): boolean {
  return operation.dataKind === 'OBSERVED' && operation.status === 'READY' && Boolean(operation.provider);
}

export const NINJA_MODULES = [
  'command_center',
  'tracking',
  'attribution',
  'pay',
  'pay_global',
  'meta_ads',
  'google_ads',
  'creative_library',
  'creator_studio',
  'crm',
  'funnels',
  'automation',
  'ai_strategist',
  'market_radar',
  'distribution',
  'globe',
  'api',
  'security',
] as const;
