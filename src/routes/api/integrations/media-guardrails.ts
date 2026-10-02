import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { evaluateMediaGuardrails } from "@/services/media-guardrails.server";

export const Route=createFileRoute("/api/integrations/media-guardrails")({server:{handlers:{POST:async({request})=>{
  const auth=request.headers.get("authorization")??"";
  const token=auth.startsWith("Bearer ")?auth.slice(7).trim():"";
  if(!token) return Response.json({error:"authentication_required"},{status:401});
  const {data:user,error}=await supabaseAdmin.auth.getUser(token);
  if(error||!user.user) return Response.json({error:"invalid_session"},{status:401});
  const body=await request.json().catch(()=>null) as {projectId?:string;providerId?:string;accountId?:string;campaignId?:string;metrics?:unknown;dailySpend?:number;totalSpend?:number}|null;
  if(!body?.projectId||!body?.providerId||!body?.accountId||!body?.campaignId)
    return Response.json({error:"invalid_guardrail_request"},{status:400});
  try{
    return Response.json(await evaluateMediaGuardrails({
      projectId:body.projectId,providerId:body.providerId,accountId:body.accountId,campaignId:body.campaignId,
      metrics:(body.metrics??{}) as {spend?:number;impressions?:number;clicks?:number;conversions?:number;revenue?:number|null},
      ...(body.dailySpend===undefined?{}:{dailySpend:body.dailySpend}),...(body.totalSpend===undefined?{}:{totalSpend:body.totalSpend})
    }));
  }catch(e){
    return Response.json({error:"guardrail_evaluation_failed",code:e instanceof Error?e.message:"unknown"},{status:422});
  }
}}}});
