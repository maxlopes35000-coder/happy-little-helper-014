import { supabaseAdmin } from "@/integrations/supabase/client.server";

type SessionRow={id:string;created_at:string;updated_at:string;not_after:string|null;user_agent:string|null;ip:string|null;tag:string|null};
type InsertResult={data:unknown;error:{message?:string}|null};
type InsertBuilder=PromiseLike<InsertResult>&{select:(columns:string)=>{single:()=>Promise<InsertResult>}};
type Db={rpc:(fn:string,args:Record<string,unknown>)=>Promise<InsertResult>;from:(table:string)=>{insert:(values:Record<string,unknown>)=>InsertBuilder}};
const db=supabaseAdmin as unknown as Db;

export async function listSecuritySessions(userId:string){const r=await db.rpc("ninja_list_user_sessions",{p_user_id:userId});if(r.error)throw new Error(r.error.message??"session_list_failed");return (Array.isArray(r.data)?r.data:[]) as SessionRow[];}
export async function revokeSecuritySession(userId:string,sessionId:string){const r=await db.rpc("ninja_revoke_user_session",{p_user_id:userId,p_session_id:sessionId});if(r.error)throw new Error(r.error.message??"session_revoke_failed");return Boolean(r.data);}
export async function writeSecurityAudit(input:{actorUserId?:string|null;projectId?:string|null;action:string;targetType?:string;targetId?:string;ip?:string|null;userAgent?:string|null;requestId?:string|null;metadata?:Record<string,unknown>}){const {error}=await db.from("ninja_security_audit").insert({actor_user_id:input.actorUserId??null,project_id:input.projectId??null,action:input.action,target_type:input.targetType??null,target_id:input.targetId??null,ip:input.ip??null,user_agent:input.userAgent??null,request_id:input.requestId??null,metadata:input.metadata??{}});if(error)throw new Error(error.message??"security_audit_write_failed");}
export async function createFraudReviewAlert(input:{projectId:string;buyerFingerprint:string;reasonCode:string;evidence:Record<string,unknown>;severity?:"low"|"medium"|"high"|"critical"}){const {data,error}=await db.from("ninja_fraud_alerts").insert({project_id:input.projectId,buyer_fingerprint:input.buyerFingerprint,reason_code:input.reasonCode,evidence:input.evidence,severity:input.severity??"medium",status:"review_required"}).select("id").single();if(error)throw new Error(error.message??"fraud_alert_write_failed");return data;}
