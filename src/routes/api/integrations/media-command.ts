import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { executeGoogleAdsMutation, previewGoogleAdsMutation } from "@/services/google-ads-operations.server";
import { executeMediaOperation, previewMediaOperation } from "@/services/meta-tiktok-operations.server";

type Body = {
  provider:"google-ads"|"meta-ads"|"tiktok-ads"; mode:"preview"|"execute"; connectionId:string; projectId:string; customerId:string;
  action:"create_campaign"|"update_campaign"|"set_status"|"set_budget"; campaignId?:string; name?:string;
  status?:"ENABLED"|"PAUSED"; dailyBudget?:number; loginCustomerId?:string; confirm?:boolean;
};
export const Route=createFileRoute("/api/integrations/media-command")({server:{handlers:{POST:async({request})=>{
  const authorization=request.headers.get("authorization")??""; const token=authorization.startsWith("Bearer ")?authorization.slice(7).trim():"";
  if(!token) return Response.json({error:"authentication_required"},{status:401});
  const {data:auth,error}=await supabaseAdmin.auth.getUser(token); if(error||!auth.user) return Response.json({error:"invalid_session"},{status:401});
  const body=await request.json().catch(()=>null) as Body|null;
  if(!body?.provider||!body.connectionId||!body.projectId||!body.customerId||!body.action||!body.mode) return Response.json({error:"invalid_media_command"},{status:400});
  try {
    const input={...body,userId:auth.user.id};
    const result=body.provider==="google-ads"
      ? (body.mode==="preview"?await previewGoogleAdsMutation(input):await executeGoogleAdsMutation(input))
      : (body.mode==="preview"?await previewMediaOperation({...input,accountId:body.customerId}):await executeMediaOperation({...input,accountId:body.customerId}));
    return Response.json(result);
  } catch(error) {
    const code=error instanceof Error?error.message:"media_command_failed";
    const status=code==="confirmation_required"?400:code==="project_not_found"?404:code==="integration_sync_forbidden"?403:code==="integration_not_connected"?409:422;
    return Response.json({error:"media_command_failed",code},{status});
  }
}}}});
