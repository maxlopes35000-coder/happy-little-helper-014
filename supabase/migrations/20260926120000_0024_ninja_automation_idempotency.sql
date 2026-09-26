create unique index if not exists automation_executions_workflow_event_idx
  on public.automation_executions(workflow_id, event_id);

comment on index automation_executions_workflow_event_idx is
  'Prevents duplicate automation execution records for the same workflow and source event.';
