import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { ActionType, RuleInput, RunStatus, Stage, TriggerType } from "@/services/automation-rules";
import type { ExperimentInput, ManualResult, MetricRow } from "@/services/experiments";
import type { FunnelStepDef, TrackedEvent } from "@/services/custom-funnels";

// ───────────── Automations ─────────────
export type RuleRow = {
  id: string; name: string; enabled: boolean; trigger_type: TriggerType; trigger_stage: Stage | null; condition_source: string | null;
  action_type: ActionType; action_value: string; requires_approval: boolean; created_at: string; updated_at: string;
};
export type RunRow = {
  id: string; rule_id: string | null; rule_name: string; trigger_type: TriggerType; action_type: ActionType; action_value: string;
  customer_id: string | null; order_id: string | null; status: RunStatus; detail: string | null; decided_at: string | null; created_at: string;
};

const aKey = (p?: string) => ["automations", p] as const;

export function useAutomationRules(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: [...aKey(projectId), "rules"],
    queryFn: async (): Promise<RuleRow[]> => {
      const { data, error } = await supabase.from("automation_rules").select("id,name,enabled,trigger_type,trigger_stage,condition_source,action_type,action_value,requires_approval,created_at,updated_at").eq("project_id", projectId!).order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return (data ?? []) as unknown as RuleRow[];
    },
  });
}

export function useAutomationRuns(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: [...aKey(projectId), "runs"],
    queryFn: async (): Promise<RunRow[]> => {
      const { data, error } = await supabase.from("automation_runs").select("id,rule_id,rule_name,trigger_type,action_type,action_value,customer_id,order_id,status,detail,decided_at,created_at").eq("project_id", projectId!).order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return (data ?? []) as unknown as RunRow[];
    },
  });
}

export function useSaveRule(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...input }: RuleInput & { id?: string }) => {
      if (!projectId) throw new Error("project_required");
      const q = id
        ? supabase.from("automation_rules").update(input).eq("id", id).eq("project_id", projectId)
        : supabase.from("automation_rules").insert({ project_id: projectId, ...input });
      const { error } = await q;
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: aKey(projectId) }),
  });
}

export function useToggleRule(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, enabled }: { id: string; enabled: boolean }) => {
      const { error } = await supabase.from("automation_rules").update({ enabled }).eq("id", id).eq("project_id", projectId!);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: aKey(projectId) }),
  });
}

export function useDeleteRule(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("automation_rules").delete().eq("id", id).eq("project_id", projectId!);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: aKey(projectId) }),
  });
}

export function useDecideRun(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, approve }: { id: string; approve: boolean }) => {
      const { data, error } = await supabase.rpc("decide_automation_run", { _run_id: id, _approve: approve });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: aKey(projectId) });
      void qc.invalidateQueries({ queryKey: ["crm", projectId] });
    },
  });
}

// ───────────── Experiments ─────────────
export type ExperimentRow = {
  id: string; name: string; hypothesis: string | null; source: "campaigns" | "manual"; variant_a_label: string; variant_b_label: string;
  campaign_a_id: string | null; campaign_b_id: string | null; min_sample_per_variant: number; status: "running" | "finished";
  started_on: string; ended_on: string | null; decision_note: string | null; created_at: string;
};
export type ManualResultRow = ManualResult & { id: string; experiment_id: string; note: string | null; recorded_at: string };
export type CampaignOption = { id: string; name: string; channel: string | null };
export type ExperimentData = { experiments: ExperimentRow[]; manual: ManualResultRow[]; metrics: MetricRow[]; campaigns: CampaignOption[]; metricsTruncated: boolean };

const eKey = (p?: string) => ["experiments", p] as const;
const METRIC_CAP = 20000;

export function useExperimentData(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: [...eKey(projectId)],
    queryFn: async (): Promise<ExperimentData> => {
      const [ex, res, camp] = await Promise.all([
        supabase.from("experiments").select("id,name,hypothesis,source,variant_a_label,variant_b_label,campaign_a_id,campaign_b_id,min_sample_per_variant,status,started_on,ended_on,decision_note,created_at").eq("project_id", projectId!).order("created_at", { ascending: false }).limit(200),
        supabase.from("experiment_results").select("id,experiment_id,variant,sample_size,conversions,note,recorded_at").eq("project_id", projectId!).order("recorded_at", { ascending: false }).limit(5000),
        supabase.from("campaigns").select("id,name,channel").eq("project_id", projectId!).neq("data_kind", "DEMO").order("created_at", { ascending: false }).limit(500),
      ]);
      for (const r of [ex, res, camp]) if (r.error) throw r.error;
      const experiments = (ex.data ?? []) as unknown as ExperimentRow[];
      const ids = [...new Set(experiments.flatMap((e) => (e.source === "campaigns" ? [e.campaign_a_id, e.campaign_b_id] : [])).filter((x): x is string => Boolean(x)))];
      let metrics: MetricRow[] = [];
      if (ids.length) {
        const oldest = experiments.reduce((m, e) => (e.started_on < m ? e.started_on : m), "9999-12-31");
        const mr = await supabase.from("daily_metrics").select("campaign_id,metric_date,clicks,conversions").eq("project_id", projectId!).in("campaign_id", ids).gte("metric_date", oldest).limit(METRIC_CAP);
        if (mr.error) throw mr.error;
        metrics = (mr.data ?? []) as MetricRow[];
      }
      return { experiments, manual: (res.data ?? []) as unknown as ManualResultRow[], metrics, campaigns: (camp.data ?? []) as CampaignOption[], metricsTruncated: metrics.length >= METRIC_CAP };
    },
  });
}

export function useCreateExperiment(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ExperimentInput) => {
      if (!projectId) throw new Error("project_required");
      const { error } = await supabase.from("experiments").insert({
        project_id: projectId, ...input, hypothesis: input.hypothesis || null,
        campaign_a_id: input.source === "campaigns" ? input.campaign_a_id : null,
        campaign_b_id: input.source === "campaigns" ? input.campaign_b_id : null,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: eKey(projectId) }),
  });
}

export function useUpdateExperiment(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...patch }: { id: string; status?: "running" | "finished"; decision_note?: string | null }) => {
      const { error } = await supabase.from("experiments").update(patch).eq("id", id).eq("project_id", projectId!);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: eKey(projectId) }),
  });
}

export function useDeleteExperiment(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("experiments").delete().eq("id", id).eq("project_id", projectId!);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: eKey(projectId) }),
  });
}

export function useAddManualResult(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { experiment_id: string; variant: "A" | "B"; sample_size: number; conversions: number; note: string | null }) => {
      if (!projectId) throw new Error("project_required");
      const { error } = await supabase.from("experiment_results").insert({ project_id: projectId, ...input });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: eKey(projectId) }),
  });
}

export function useDeleteManualResult(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("experiment_results").delete().eq("id", id).eq("project_id", projectId!);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: eKey(projectId) }),
  });
}

// ───────────── Custom funnels ─────────────
export type CustomFunnelRow = { id: string; name: string; window_days: number; steps: FunnelStepDef[]; created_at: string; updated_at: string };
const fKey = (p?: string) => ["custom-funnels", p] as const;
export const FUNNEL_EVENT_CAP = 20000;

export function useCustomFunnels(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: [...fKey(projectId), "list"],
    queryFn: async (): Promise<CustomFunnelRow[]> => {
      const { data, error } = await supabase.from("custom_funnels").select("id,name,window_days,steps,created_at,updated_at").eq("project_id", projectId!).order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return (data ?? []) as unknown as CustomFunnelRow[];
    },
  });
}

/** Events of the funnel's step names inside its window, plus the event names seen in the project. */
export function useFunnelEvents(projectId: string | undefined, eventNames: string[], windowDays: number) {
  const names = [...new Set(eventNames)].sort();
  return useQuery({
    enabled: Boolean(projectId) && names.length > 0,
    queryKey: [...fKey(projectId), "events", names.join(","), windowDays],
    queryFn: async (): Promise<{ events: TrackedEvent[]; truncated: boolean }> => {
      const since = new Date(Date.now() - windowDays * 86400000).toISOString();
      const { data, error } = await supabase.from("tracking_events").select("event_name,visitor_id,session_id,url,data_kind,created_at").eq("project_id", projectId!).in("event_name", names).gte("created_at", since).order("created_at", { ascending: true }).limit(FUNNEL_EVENT_CAP);
      if (error) throw error;
      const events = (data ?? []) as unknown as TrackedEvent[];
      return { events, truncated: events.length >= FUNNEL_EVENT_CAP };
    },
  });
}

export function useSeenEventNames(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: [...fKey(projectId), "names"],
    queryFn: async (): Promise<string[]> => {
      const { data, error } = await supabase.from("tracking_events").select("event_name").eq("project_id", projectId!).neq("data_kind", "DEMO").order("created_at", { ascending: false }).limit(2000);
      if (error) throw error;
      return [...new Set((data ?? []).map((r: { event_name: string }) => r.event_name))].sort();
    },
  });
}

export function useSaveFunnel(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...input }: { id?: string; name: string; window_days: number; steps: FunnelStepDef[] }) => {
      if (!projectId) throw new Error("project_required");
      const q = id
        ? supabase.from("custom_funnels").update(input).eq("id", id).eq("project_id", projectId)
        : supabase.from("custom_funnels").insert({ project_id: projectId, ...input });
      const { error } = await q;
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: fKey(projectId) }),
  });
}

export function useDeleteFunnel(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("custom_funnels").delete().eq("id", id).eq("project_id", projectId!);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: fKey(projectId) }),
  });
}

/** Maps database refusals to Portuguese without leaking internals. */
export function dbErrorMessage(e: unknown): string {
  const m = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : "";
  const map: Record<string, string> = {
    tag_too_long: "Etiqueta com até 40 caracteres.", invalid_stage: "Etapa inválida.", stage_loop: "A etapa de destino não pode ser a mesma do gatilho.",
    alert_too_long: "Alerta com até 160 caracteres.", note_too_long: "Anotação com até 500 caracteres.", run_already_decided: "Essa execução já foi decidida.",
    run_not_found: "Execução não encontrada ou sem permissão.", two_campaigns_required: "Escolha duas campanhas diferentes.",
    campaign_not_in_project: "As campanhas precisam ser reais e deste projeto.", results_come_from_campaigns: "Esse teste lê os números das campanhas; não aceita lançamento manual.",
    experiment_finished: "O teste foi encerrado; reabra para lançar números.", end_before_start: "O fim não pode ser antes do início.",
    steps_between_2_and_8: "Use de 2 a 8 etapas.", invalid_step: "Alguma etapa está incompleta.",
  };
  for (const [k, v] of Object.entries(map)) if (m.includes(k)) return v;
  if (/row-level security|permission/i.test(m)) return "Sem permissão para alterar este projeto.";
  return "Não foi possível salvar. Tente de novo.";
}
