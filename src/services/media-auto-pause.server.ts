import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { evaluateMediaGuardrails } from "@/services/media-guardrails.server";
import { executeMediaOperation } from "@/services/meta-tiktok-operations.server";
import { executeGoogleAdsMutation } from "@/services/google-ads-operations.server";

type Provider="google-ads"|"meta-ads"|"tiktok-ads";

export async function runMediaAutoPause(input:{
 projectId:string; userId:string; organizationId:string; connectionId:string; provider:Provider;
 accountId:string; campaignId:string;
 customerId?:string; loginCustomerId?:string;
 metrics:{spend?:number;impressions?:number;clicks?:number;conversions?:number;revenue?:number|null};
 dailySpend?:number; totalSpend?:number;
}){
 const decision=await evaluateMediaGuardrails({projectId:input.projectId,providerId:input.provider,accountId:input.accountId,campaignId:input.campaignId,metrics:input.metrics,...(input.dailySpend===undefined?{}:{dailySpend:input.dailySpend}),...(input.totalSpend===undefined?{}:{totalSpend:input.totalSpend})});
 if(!decision.shouldPause) return {action:"none",decision,source:"OBSERVADO"};
 try{
   if(input.provider==="google-ads"){
     if(!input.customerId) throw new Error("google_ads_customer_id_required");
     await executeGoogleAdsMutation({
       connectionId:input.connectionId,projectId:input.projectId,userId:input.userId,
       customerId:input.customerId,action:"set_status",campaignId:input.campaignId,
       status:"PAUSED",...(input.loginCustomerId===undefined?{}:{loginCustomerId:input.loginCustomerId}),confirm:true
     });
   }else{
     await executeMediaOperation({
       provider:input.provider,connectionId:input.connectionId,projectId:input.projectId,userId:input.userId,
       accountId:input.accountId,campaignId:input.campaignId,action:"set_status",status:"PAUSED",confirm:true
     });
   }
   await supabaseAdmin.from("media_action_logs").insert({
     project_id:input.projectId,organization_id:input.organizationId,connection_id:input.connectionId,
     provider_id:input.provider,account_id:input.accountId,campaign_id:input.campaignId,
     action:"set_status",mode:"auto_pause",outcome:"success",
     safe_metadata:{reasons:decision.reasons,source:"OBSERVADO"}
   });
   return {action:"auto_pause",decision,source:"OBSERVADO"};
 }catch(error){
   await supabaseAdmin.from("media_action_logs").insert({
     project_id:input.projectId,organization_id:input.organizationId,connection_id:input.connectionId,
     provider_id:input.provider,account_id:input.accountId,campaign_id:input.campaignId,
     action:"set_status",mode:"auto_pause",outcome:"failure",
     safe_metadata:{reasons:decision.reasons,source:"OBSERVADO"},
     error_code:error instanceof Error?error.message.slice(0,120):"auto_pause_failed"
   });
   throw error;
 }
}
