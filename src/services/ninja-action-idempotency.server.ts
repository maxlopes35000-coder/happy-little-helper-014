import { createHash } from "node:crypto";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

type Result = { data: unknown; error: { message?: string } | null };
type RecordResult = { data: Record<string, unknown> | null; error: { message?: string } | null };
type Query = PromiseLike<Result> & {
  select: (...args: unknown[]) => Query;
  insert: (value: unknown) => Query;
  update: (value: unknown) => Query;
  eq: (column: string, value: unknown) => Query;
  maybeSingle: () => Promise<RecordResult>;
  single: () => Promise<RecordResult>;
};
type Db = { from: (table: string) => Query };
const db = supabaseAdmin as unknown as Db;

export type ActionReplay = { state:"new"|"replay"|"processing"|"conflict"; response?:unknown; status?:number; resourceId?:string|null };

export function hashActionBody(value:unknown) {
  return createHash("sha256").update(JSON.stringify(value),"utf8").digest("hex");
}

export async function reserveNinjaAction(input:{projectId:string;actionType:string;idempotencyKey:string;requestHash:string;leaseMs?:number}):Promise<ActionReplay> {
  const key=input.idempotencyKey.trim();
  if (!key) throw new Error("idempotency_key_required");
  const { error } = await db.from("ninja_action_idempotency").insert({
    project_id:input.projectId, action_type:input.actionType, idempotency_key:key,
    request_hash:input.requestHash, state:"processing", locked_until:new Date(Date.now()+(input.leaseMs??10*60_000)).toISOString()
  });
  if (!error) return {state:"new"};
  if (!/duplicate|unique/i.test(error.message ?? "")) throw new Error(error.message ?? "idempotency_insert_failed");
  const {data,error:readError}=await db.from("ninja_action_idempotency").select("request_hash,state,response_status,response_body,resource_id,locked_until").eq("project_id",input.projectId).eq("action_type",input.actionType).eq("idempotency_key",key).maybeSingle();
  if (readError || !data) throw new Error("idempotency_record_unavailable");
  if (String(data.request_hash)!==input.requestHash) return {state:"conflict"};
  if (data.state==="completed") return {state:"replay",status:Number(data.response_status??200),response:data.response_body,resourceId:data.resource_id as string|null};
  if (data.state==="processing" && data.locked_until && new Date(String(data.locked_until)).getTime()>Date.now()) return {state:"processing"};
  const {data:claimed,error:claimError}=await db.from("ninja_action_idempotency").update({state:"processing",locked_until:new Date(Date.now()+(input.leaseMs??10*60_000)).toISOString(),updated_at:new Date().toISOString()}).eq("project_id",input.projectId).eq("action_type",input.actionType).eq("idempotency_key",key).eq("request_hash",input.requestHash).select("id").maybeSingle();
  if (claimError || !claimed) return {state:"processing"};
  return {state:"new"};
}

export async function completeNinjaAction(input:{projectId:string;actionType:string;idempotencyKey:string;status:number;response:unknown;resourceId?:string|null}) {
  const {error}=await db.from("ninja_action_idempotency").update({state:"completed",response_status:input.status,response_body:input.response,resource_id:input.resourceId??null,locked_until:null,completed_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("project_id",input.projectId).eq("action_type",input.actionType).eq("idempotency_key",input.idempotencyKey);
  if(error) throw new Error(error.message ?? "idempotency_complete_failed");
}
