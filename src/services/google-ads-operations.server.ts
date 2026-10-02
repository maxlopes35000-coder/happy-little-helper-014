import { getStoredAccessToken } from "@/services/integration-accounts.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { createHash } from "node:crypto";
import type { Json } from "@/integrations/supabase/types";

const BASE = "https://googleads.googleapis.com/v25";
const ROLES = ["Owner", "Admin", "Manager"] as const;
type Action = "create_campaign" | "update_campaign" | "set_status" | "set_budget";

export type MediaGuardrails = {
  dailySpendCap?: number | null;
  totalSpendCap?: number | null;
  pauseOnCap?: boolean;
  maxDailyIncreasePercent?: number;
  requireConfirmation?: boolean;
};

function customerId(value: string) {
  const normalized = value.replace(/-/g, "").trim();
  if (!/^\d{10}$/.test(normalized)) throw new Error("google_ads_customer_id_invalid");
  return normalized;
}
function positiveMoney(value: unknown, code: string) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) throw new Error(code);
  return Math.round(n * 100) / 100;
}
async function googleMutate(url: string, token: string, body: unknown, loginCustomerId?: string) {
  const headers: Record<string,string> = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const login = loginCustomerId?.replace(/-/g, "").trim();
  if (login) headers["login-customer-id"] = login;
  const response = await fetch(url, { method: "POST", headers, body: JSON.stringify(body) });
  const payload = await response.json().catch(() => null) as { error?: { message?: string }; results?: unknown[]; partialFailureError?: { message?: string } } | null;
  if (!response.ok || payload?.error) throw new Error((payload?.error?.message ?? `google_ads_mutation_${response.status}`).slice(0,180));
  if (payload?.partialFailureError?.message) throw new Error(payload.partialFailureError.message.slice(0,180));
  return payload;
}
async function projectContext(projectId: string, userId: string) {
  const { data: project } = await supabaseAdmin.from("projects").select("organization_id").eq("id", projectId).maybeSingle();
  if (!project) throw new Error("project_not_found");
  const { data: member } = await supabaseAdmin.from("organization_members").select("role").eq("organization_id", project.organization_id).eq("user_id", userId).maybeSingle();
  if (!member || !ROLES.includes(String(member.role) as typeof ROLES[number])) throw new Error("integration_sync_forbidden");
  return { organizationId: project.organization_id };
}
async function connectionContext(connectionId: string, projectId: string, providerId: string) {
  const { data } = await supabaseAdmin.from("integration_connections").select("id,project_id,organization_id,status")
    .eq("id",connectionId).eq("project_id",projectId).eq("provider_id",providerId).maybeSingle();
  if (!data || data.status !== "connected") throw new Error("integration_not_connected");
  return data;
}
async function logAction(input:{projectId:string;organizationId:string;connectionId:string;providerId:string;accountId:string;campaignId?:string|undefined;action:Action;mode:"preview"|"execute"|"auto_pause";outcome:"success"|"failure"|"blocked"|"dry_run";metadata?:Record<string,unknown>;errorCode?:string;}) {
  const fingerprint=createHash("sha256").update(JSON.stringify({provider:input.providerId,account:input.accountId,campaign:input.campaignId??null,action:input.action,mode:input.mode,metadata:input.metadata??{}})).digest("hex");
  await supabaseAdmin.from("media_action_logs").insert({project_id:input.projectId,organization_id:input.organizationId,connection_id:input.connectionId,provider_id:input.providerId,account_id:input.accountId,campaign_id:input.campaignId??null,action:input.action,mode:input.mode,outcome:input.outcome,request_fingerprint:fingerprint,safe_metadata:(input.metadata??{}) as Json,error_code:input.errorCode??null});
}
async function guardrail(input:{projectId:string;providerId:string;accountId:string;dailyBudget?:number;}) {
  const { data } = await supabaseAdmin.from("media_control_rules").select("daily_spend_cap,pause_on_cap,max_daily_increase_percent,require_confirmation")
    .eq("project_id",input.projectId).eq("provider_id",input.providerId).eq("account_id",input.accountId).eq("enabled",true).maybeSingle();
  if (!data) return;
  const cap=data.daily_spend_cap==null?null:Number(data.daily_spend_cap);
  if (cap!=null && input.dailyBudget!=null && input.dailyBudget>cap) throw new Error("daily_spend_cap_exceeded");
  if (input.dailyBudget!=null && data.max_daily_increase_percent!=null && Number(data.max_daily_increase_percent)<0) throw new Error("invalid_budget_guardrail");
}
export async function previewGoogleAdsMutation(input:{connectionId:string;projectId:string;userId:string;customerId:string;action:Action;campaignId?:string;name?:string;status?:"ENABLED"|"PAUSED";dailyBudget?:number;loginCustomerId?:string;guardrails?:MediaGuardrails;}) {
  const account=customerId(input.customerId);
  if(input.action==="create_campaign"&&!input.name?.trim()) throw new Error("campaign_name_required");
  const ctx=await projectContext(input.projectId,input.userId); await connectionContext(input.connectionId,input.projectId,"google-ads");
  if(input.action!=="create_campaign"&&!input.campaignId) throw new Error("campaign_id_required");
  if((input.action==="create_campaign"||input.action==="set_budget")&&input.dailyBudget==null) throw new Error("daily_budget_required");
  if(input.action==="update_campaign"&&!input.name?.trim()&&!input.status&&input.dailyBudget==null) throw new Error("campaign_update_fields_required");
  if(input.action==="update_campaign"&&!input.name?.trim()&&!input.status&&input.dailyBudget==null) throw new Error("campaign_update_fields_required");
  if(input.dailyBudget!=null) await guardrail({projectId:input.projectId,providerId:"google-ads",accountId:account,dailyBudget:positiveMoney(input.dailyBudget,"daily_budget_invalid")});
  const plan={provider:"google-ads",accountId:account,action:input.action,campaignId:input.campaignId??null,name:input.name?.trim()??null,status:input.status??(input.action==="create_campaign"?"PAUSED":null),dailyBudget:input.dailyBudget==null?null:positiveMoney(input.dailyBudget,"daily_budget_invalid"),requiresConfirmation:input.guardrails?.requireConfirmation!==false,source:"DEMONSTRAÇÃO"};
  await logAction({projectId:input.projectId,...ctx,connectionId:input.connectionId,providerId:"google-ads",accountId:account,campaignId:input.campaignId,action:input.action,mode:"preview",outcome:"dry_run",metadata:plan});
  return plan;
}
export async function executeGoogleAdsMutation(input:{connectionId:string;projectId:string;userId:string;customerId:string;action:Action;campaignId?:string;name?:string;status?:"ENABLED"|"PAUSED";dailyBudget?:number;loginCustomerId?:string;confirm?:boolean;}) {
  if(input.confirm!==true) throw new Error("confirmation_required");
  const ctx=await projectContext(input.projectId,input.userId); const account=customerId(input.customerId); await connectionContext(input.connectionId,input.projectId,"google-ads");
  if(input.action==="create_campaign"&&!input.name?.trim()) throw new Error("campaign_name_required");
  if(input.action!=="create_campaign"&&!input.campaignId) throw new Error("campaign_id_required");
  if((input.action==="create_campaign"||input.action==="set_budget")&&input.dailyBudget==null) throw new Error("daily_budget_required");
  if(input.dailyBudget!=null) await guardrail({projectId:input.projectId,providerId:"google-ads",accountId:account,dailyBudget:positiveMoney(input.dailyBudget,"daily_budget_invalid")});
  try {
    const token=await getStoredAccessToken(input.connectionId,input.projectId,input.userId); let result:unknown;
    if(input.action==="create_campaign"){
      const budget=positiveMoney(input.dailyBudget,"daily_budget_invalid");
      const budgetResult=await googleMutate(`${BASE}/customers/${account}/campaignBudgets:mutate`,token,{operations:[{create:{name:`NINJA ${input.name!.trim()}`,amountMicros:Math.round(budget*1_000_000),explicitlyShared:false,deliveryMethod:"STANDARD"}}]},input.loginCustomerId);
      const resourceName=String((budgetResult?.results?.[0] as {resourceName?:string} | undefined)?.resourceName??""); if(!resourceName) throw new Error("campaign_budget_creation_failed");
      result=await googleMutate(`${BASE}/customers/${account}/campaigns:mutate`,token,{operations:[{create:{name:`NINJA ${input.name!.trim()}`,status:"PAUSED",advertisingChannelType:"SEARCH",campaignBudget:resourceName,manualCpc:{},networkSettings:{targetGoogleSearch:true,targetSearchNetwork:true,targetContentNetwork:false,targetPartnerSearchNetwork:false}}}]},input.loginCustomerId);
    } else if(input.action==="set_status"){
      result=await googleMutate(`${BASE}/customers/${account}/campaigns:mutate`,token,{operations:[{update:{resourceName:`customers/${account}/campaigns/${input.campaignId}`,status:input.status??"PAUSED"},updateMask:"status"}]},input.loginCustomerId);
    } else {
      const budget=positiveMoney(input.dailyBudget,"daily_budget_invalid");
      const search=await googleMutate(`${BASE}/customers/${account}/googleAds:search`,token,{query:`SELECT campaign.campaign_budget FROM campaign WHERE campaign.id = ${input.campaignId}`},input.loginCustomerId) as {results?:Array<{campaign?:{campaignBudget?:string}}>};
      const budgetResource=search.results?.[0]?.campaign?.campaignBudget; if(!budgetResource) throw new Error("campaign_budget_not_found");
      result=await googleMutate(`${BASE}/customers/${account}/campaignBudgets:mutate`,token,{operations:[{update:{resourceName:budgetResource,amountMicros:Math.round(budget*1_000_000)},updateMask:"amount_micros"}]},input.loginCustomerId);
    }
    await logAction({projectId:input.projectId,...ctx,connectionId:input.connectionId,providerId:"google-ads",accountId:account,campaignId:input.campaignId,action:input.action,mode:"execute",outcome:"success",metadata:{dailyBudget:input.dailyBudget??null,status:input.status??null}});
    return {provider:"google-ads",accountId:account,campaignId:input.campaignId??null,action:input.action,source:"OBSERVADO",result};
  } catch(error) {
    await logAction({projectId:input.projectId,...ctx,connectionId:input.connectionId,providerId:"google-ads",accountId:account,campaignId:input.campaignId,action:input.action,mode:"execute",outcome:"failure",metadata:{},errorCode:error instanceof Error?error.message.slice(0,120):"mutation_failed"}); throw error;
  }
}
