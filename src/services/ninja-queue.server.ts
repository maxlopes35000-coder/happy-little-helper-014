import { randomUUID } from "node:crypto";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

type Result = { data: unknown; error: { message?: string } | null };
type Query = PromiseLike<Result> & {
  select: (...args: unknown[]) => Query;
  insert: (value: unknown) => Query;
  update: (value: unknown) => Query;
  eq: (column: string, value: unknown) => Query;
  maybeSingle: () => Promise<{data:Record<string,unknown>|null;error:{message?:string}|null}>;
  single: () => Promise<{data:Record<string,unknown>|null;error:{message?:string}|null}>;
};
type Db = { from: (table:string) => Query; rpc: (fn:string,args:Record<string,unknown>) => Promise<Result> };
const db = supabaseAdmin as unknown as Db;

type JobRow = { id:string; project_id:string|null; job_type:string; provider_id:string|null; payload:Record<string,unknown>; attempts:number; max_attempts:number };
type Handler = (job: JobRow) => Promise<void>;

export async function enqueueNinjaJob(input:{projectId?:string|null;jobType:string;providerId?:string|null;payload?:Record<string,unknown>;idempotencyKey?:string|null;createdBy?:string|null;maxAttempts?:number;availableAt?:string}) {
  const { data, error } = await db.from("ninja_job_queue").insert({
    project_id: input.projectId ?? null, job_type: input.jobType, provider_id: input.providerId ?? null,
    payload: input.payload ?? {}, idempotency_key: input.idempotencyKey ?? null, created_by: input.createdBy ?? null,
    max_attempts: input.maxAttempts ?? 5, available_at: input.availableAt ?? new Date().toISOString(),
  }).select("id,project_id,job_type,provider_id,status,attempts,max_attempts,available_at").single();
  if (error) {
    if (input.idempotencyKey && /duplicate|unique/i.test(error.message ?? "")) {
      const existing = await db.from("ninja_job_queue").select("id,project_id,job_type,provider_id,status,attempts,max_attempts,available_at").eq("project_id", input.projectId ?? null).eq("job_type", input.jobType).eq("idempotency_key", input.idempotencyKey).maybeSingle();
      if (!existing.error && existing.data) return existing.data;
    }
    throw new Error(error.message ?? "queue_insert_failed");
  }
  return data;
}

export async function runNinjaQueue(handlers:Record<string,Handler>, limit=10) {
  const workerId = `worker-${randomUUID()}`;
  const { data, error } = await db.rpc("claim_ninja_job",{p_worker:workerId,p_limit:Math.min(100,Math.max(1,limit))});
  if (error) throw new Error(error.message ?? "queue_claim_failed");
  const jobs = (Array.isArray(data) ? data : []) as JobRow[];
  let completed=0, retrying=0, dead=0, rateLimited=0;
  for (const job of jobs) {
    const provider = job.provider_id;
    if (provider) {
      const token = await db.rpc("try_consume_ninja_provider_token",{p_provider_id:provider});
      if (token.error) throw new Error(token.error.message ?? "rate_limit_failed");
      if (!token.data) {
        await db.from("ninja_job_queue").update({status:"queued",available_at:new Date(Date.now()+60_000).toISOString(),locked_at:null,locked_by:null,updated_at:new Date().toISOString()}).eq("id",job.id);
        await db.from("ninja_job_attempts").insert({job_id:job.id,attempt_no:job.attempts,provider_id:provider,outcome:"rate_limited",started_at:new Date().toISOString(),finished_at:new Date().toISOString()});
        rateLimited++; continue;
      }
    }
    const startedAt = new Date().toISOString();
    try {
      const handler = handlers[job.job_type];
      if (!handler) throw new Error(`queue_handler_not_registered:${job.job_type}`);
      await handler(job);
      await db.from("ninja_job_queue").update({status:"completed",locked_at:null,locked_by:null,completed_at:new Date().toISOString(),updated_at:new Date().toISOString(),last_error:null}).eq("id",job.id);
      await db.from("ninja_job_attempts").insert({job_id:job.id,attempt_no:job.attempts,provider_id:provider,outcome:"success",started_at:startedAt,finished_at:new Date().toISOString()});
      completed++;
    } catch (error) {
      const message=(error instanceof Error?error.message:"queue_job_failed").slice(0,1000);
      const retry=job.attempts < job.max_attempts;
      await db.rpc("requeue_ninja_job",{p_job_id:job.id,p_error:message,p_retry:retry});
      await db.from("ninja_job_attempts").insert({job_id:job.id,attempt_no:job.attempts,provider_id:provider,outcome:retry?"retry":"failed",error_message:message,started_at:startedAt,finished_at:new Date().toISOString()});
      if (retry) retrying++; else dead++;
    }
  }
  return {workerId,claimed:jobs.length,completed,retrying,dead,rateLimited};
}
