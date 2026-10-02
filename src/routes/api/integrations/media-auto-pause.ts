import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { runMediaAutoPause } from "@/services/media-auto-pause.server";

export const Route=createFileRoute("/api/integrations/media-auto-pause")({server:{handlers:{POST:async({request})=>{
 const auth=request.headers.get("authorization")??"";
 const token=auth.startsWith("Bearer ")?auth.slice(7).trim():"";
 if(!token) return Response.json({error:"authentication_required"},{status:401});
 const {data:user,error}=await supabaseAdmin.auth.getUser(token);
 if(error||!user.user) return Response.json({error:"invalid_session"},{status:401});
 const body=await request.json().catch(()=>null) as {projectId?:string;connectionId?:string;provider?:"google-ads"|"meta-ads"|"tiktok-ads";accountId?:string;campaignId?:string;customerId?:string;loginCustomerId?:string;metrics?:{spend?:number;impressions?:number;clicks?:number;conversions?:number;revenue?:number|null};dailySpend?:number;totalSpend?:number}|null;
 if(!body?.projectId||!body?.connectionId||!body?.provider||!body?.accountId||!body?.campaignId)
   return Response.json({error:"invalid_auto_pause_request"},{status:400});
 try{
   const {data:p}=await supabaseAdmin.from("projects").select("organization_id").eq("id",body.projectId).maybeSingle();
   if(!p) return Response.json({error:"project_not_found"},{status:404});
   const {data:m}=await supabaseAdmin.from("organization_members").select("role").eq("organization_id",p.organization_id).eq("user_id",user.user.id).maybeSingle();
   if(!m||!["Owner","Admin","Manager"].includes(String(m.role))) return Response.json({error:"forbidden"},{status:403});
   const result=await runMediaAutoPause({projectId:body.projectId,connectionId:body.connectionId,provider:body.provider,accountId:body.accountId,campaignId:body.campaignId,userId:user.user.id,organizationId:p.organization_id,metrics:body.metrics??{},...(body.customerId===undefined?{}:{customerId:body.customerId}),...(body.loginCustomerId===undefined?{}:{loginCustomerId:body.loginCustomerId}),...(body.dailySpend===undefined?{}:{dailySpend:body.dailySpend}),...(body.totalSpend===undefined?{}:{totalSpend:body.totalSpend})});
   return Response.json(result);
 }catch(e){ return Response.json({error:"auto_pause_failed",code:e instanceof Error?e.message.slice(0,160):"unknown"},{status:422});}
}}}});
