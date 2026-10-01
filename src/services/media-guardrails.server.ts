import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { normalizeAdMetrics } from "@/services/ads-metrics-normalizer";

export type GuardrailDecision = {
  allowed: boolean;
  shouldPause: boolean;
  reasons: string[];
  source: "OBSERVADO";
};

export async function evaluateMediaGuardrails(input:{
  projectId:string; providerId:string; accountId:string; campaignId:string;
  metrics:{spend?:number;impressions?:number;clicks?:number;conversions?:number;revenue?:number|null};
  dailySpend?:number; totalSpend?:number;
}):Promise<GuardrailDecision>{
  const metrics=normalizeAdMetrics(input.metrics);
  const {data:rule}=await supabaseAdmin.from("media_control_rules").select("*")
    .eq("project_id",input.projectId).eq("provider_id",input.providerId).eq("account_id",input.accountId).eq("enabled",true).maybeSingle();
  if(!rule) return {allowed:true,shouldPause:false,reasons:[],source:"OBSERVADO"};
  const reasons:string[]=[];
  const dailyCap=rule.daily_spend_cap==null?null:Number(rule.daily_spend_cap);
  const totalCap=rule.total_spend_cap==null?null:Number(rule.total_spend_cap);
  if(dailyCap!=null && (input.dailySpend??metrics.spend)>=dailyCap) reasons.push("daily_spend_cap_reached");
  if(totalCap!=null && (input.totalSpend??metrics.spend)>=totalCap) reasons.push("total_spend_cap_reached");
  const maxCpa=rule.max_cpa==null?null:Number(rule.max_cpa);
  if(maxCpa!=null && metrics.conversions>0 && metrics.cpa!=null && metrics.cpa>maxCpa) reasons.push("max_cpa_exceeded");
  const minRoas=rule.min_roas==null?null:Number(rule.min_roas);
  if(minRoas!=null && metrics.roas!=null && metrics.roas<minRoas) reasons.push("min_roas_below_threshold");
  const maxCpc=rule.max_cpc==null?null:Number(rule.max_cpc);
  if(maxCpc!=null && metrics.cpc!=null && metrics.cpc>maxCpc) reasons.push("max_cpc_exceeded");
  return {allowed:reasons.length===0,shouldPause:Boolean(rule.pause_on_cap)&&reasons.some(r=>r.includes("cap")),reasons,source:"OBSERVADO"};
}
