import { getStoredAccessToken } from "@/services/integration-accounts.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { createHash } from "node:crypto";
import type { Json } from "@/integrations/supabase/types";

type Provider = "meta-ads" | "tiktok-ads";
type Status = "ACTIVE" | "PAUSED";
type Action = "set_status" | "set_budget";

function id(value:string, code:string){ const v=value.trim(); if(!/^\d{5,32}$/.test(v)) throw new Error(code); return v; }
function money(value:unknown){ const n=Number(value); if(!Number.isFinite(n)||n<=0) throw new Error("daily_budget_invalid"); return Math.round(n*100)/100; }

async function ctx(projectId:string,userId:string,connectionId:string,providerId:Provider){
  const {data:p}=await supabaseAdmin.from("projects").select("organization_id").eq("id",projectId).maybeSingle();
  if(!p) throw new Error("project_not_found");
  const {data:m}=await supabaseAdmin.from("organization_members").select("role").eq("organization_id",p.organization_id).eq("user_id",userId).maybeSingle();
  if(!m||!["Owner","Admin","Manager"].includes(String(m.role))) throw new Error("integration_sync_forbidden");
  const {data:c}=await supabaseAdmin.from("integration_connections").select("id,status,project_id,organization_id").eq("id",connectionId).eq("project_id",projectId).eq("provider_id",providerId).maybeSingle();
  if(!c||c.status!=="connected") throw new Error("integration_not_connected");
  return {organizationId:p.organization_id};
}
async function audit(input:{projectId:string;organizationId:string;connectionId:string;providerId:string;accountId:string;campaignId:string;action:Action;mode:"preview"|"execute";outcome:"success"|"failure"|"dry_run";metadata?:Record<string,unknown>;errorCode?:string}){
  const fingerprint=createHash("sha256").update(JSON.stringify(input)).digest("hex");
  await supabaseAdmin.from("media_action_logs").insert({
    project_id:input.projectId,organization_id:input.organizationId,connection_id:input.connectionId,
    provider_id:input.providerId,account_id:input.accountId,campaign_id:input.campaignId,
    action:input.action,mode:input.mode,outcome:input.outcome,request_fingerprint:fingerprint,
    safe_metadata:(input.metadata??{}) as Json,error_code:input.errorCode??null
  });
}
async function post(url:string,token:string,body:Record<string,unknown>){
  const r=await fetch(url,{method:"POST",headers:{"Access-Token":token,"Content-Type":"application/json"},body:JSON.stringify(body)});
  const p=await r.json().catch(()=>null) as {code?:number;message?:string;data?:unknown;error?:{message?:string}}|null;
  if(!r.ok||((p?.code??0)!==0)) throw new Error(String(p?.message??p?.error?.message??`provider_api_${r.status}`).slice(0,180));
  return p;
}

export async function previewMediaOperation(input:{provider:Provider;connectionId:string;projectId:string;userId:string;accountId:string;campaignId:string;action:Action;status?:Status;dailyBudget?:number;confirm?:boolean}){
  const account=id(input.accountId,input.provider==="meta-ads"?"meta_ad_account_id_invalid":"invalid_tiktok_advertiser_id");
  if(!input.campaignId.trim()) throw new Error("campaign_id_required");
  const c=await ctx(input.projectId,input.userId,input.connectionId,input.provider);
  if(input.action==="set_budget"&&input.dailyBudget==null) throw new Error("daily_budget_required");
  const plan={provider:input.provider,accountId:input.accountId.trim(),campaignId:input.campaignId.trim(),action:input.action,status:input.status??null,dailyBudget:input.dailyBudget==null?null:money(input.dailyBudget),requiresConfirmation:true,source:"DEMONSTRAÇÃO"};
  await audit({projectId:input.projectId,...c,connectionId:input.connectionId,providerId:input.provider,accountId:input.accountId,campaignId:input.campaignId,action:input.action,mode:"preview",outcome:"dry_run",metadata:plan});
  return plan;
}

export async function executeMediaOperation(input:{provider:Provider;connectionId:string;projectId:string;userId:string;accountId:string;campaignId:string;action:Action;status?:Status;dailyBudget?:number;confirm?:boolean}){
  if(input.confirm!==true) throw new Error("confirmation_required");
  const c=await ctx(input.projectId,input.userId,input.connectionId,input.provider);
  const account=id(input.accountId,input.provider==="meta-ads"?"meta_ad_account_id_invalid":"invalid_tiktok_advertiser_id");
  if(!input.campaignId.trim()) throw new Error("campaign_id_required");
  if(input.action==="set_budget"&&input.dailyBudget==null) throw new Error("daily_budget_required");
  try{
    const token=await getStoredAccessToken(input.connectionId,input.projectId,input.userId);
    let result:unknown;
    if(input.provider==="meta-ads"){
      const campaign=input.campaignId.trim();
      const body:Record<string,unknown>={};
      if(input.action==="set_status") body.status=input.status==="ACTIVE"?"ACTIVE":"PAUSED";
      if(input.action==="set_budget") body.daily_budget=Math.round(money(input.dailyBudget)*100);
      result=await fetch(`https://graph.facebook.com/v25.0/${campaign}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...body,access_token:token})}).then(async r=>{const p=await r.json().catch(()=>null);if(!r.ok||p?.error)throw new Error(String(p?.error?.message??`meta_api_${r.status}`).slice(0,180));return p;});
    }else{
      const payload=input.action==="set_status"
        ? await post("https://business-api.tiktok.com/open_api/v1.3/campaign/status/update/",token,{advertiser_id:account,campaign_ids:[input.campaignId],operation_status:input.status==="ACTIVE"?"ENABLE":"DISABLE"})
        : await post("https://business-api.tiktok.com/open_api/v1.3/campaign/update/",token,{advertiser_id:account,campaign_id:input.campaignId,budget:money(input.dailyBudget)});
      result=payload;
    }
    await audit({...c,projectId:input.projectId,connectionId:input.connectionId,providerId:input.provider,accountId:account,campaignId:input.campaignId,action:input.action,mode:"execute",outcome:"success",metadata:{status:input.status??null,dailyBudget:input.dailyBudget??null}});
    return {provider:input.provider,accountId:account,campaignId:input.campaignId,action:input.action,source:"OBSERVADO",result};
  }catch(e){
    await audit({...c,projectId:input.projectId,connectionId:input.connectionId,providerId:input.provider,accountId:account,campaignId:input.campaignId,action:input.action,mode:"execute",outcome:"failure",errorCode:e instanceof Error?e.message.slice(0,120):"provider_mutation_failed"});
    throw e;
  }
}
