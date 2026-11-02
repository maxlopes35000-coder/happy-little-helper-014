import { createFileRoute } from "@tanstack/react-router";
import { handleNinjaPublicApi } from "@/services/ninja-public-api.server";
import { handleNinjaWebhook } from "@/services/ninja-webhook.server";
import { listSecuritySessions, revokeSecuritySession, writeSecurityAudit } from "@/services/ninja-security-center.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

async function securityRoute(request: Request, splat: string) {
  if(splat.split("/")[0]!=="security") return null;
  const auth=request.headers.get("authorization")?.replace(/^Bearer\s+/i,"").trim();
  if(!auth) return Response.json({error:"authentication_required"},{status:401});
  const {data,error}=await supabaseAdmin.auth.getUser(auth);
  if(error || !data.user) return Response.json({error:"authentication_required"},{status:401});
  const parts=splat.split("/");
  if(parts[0]!=="security") return null;
  if(request.method==="GET" && parts[1]==="sessions") return Response.json({evidence:"OBSERVADO",sessions:await listSecuritySessions(data.user.id)});
  if(request.method==="POST" && parts[1]==="sessions" && parts[2] && parts[3]==="revoke"){const ok=await revokeSecuritySession(data.user.id,parts[2]);await writeSecurityAudit({actorUserId:data.user.id,action:"security.session.revoke",targetType:"session",targetId:parts[2]});return Response.json({ok,evidence:"OBSERVADO"});}
  return Response.json({error:"security_route_not_found"},{status:404});
}

async function route(request: Request, splat: string) {
  const match = splat.match(/^webhooks\/([^/]+)$/);
  if (match) return handleNinjaWebhook(request, match?.[1] ?? "");
  const security=await securityRoute(request,splat);
  if(security) return security;
  return handleNinjaPublicApi(request, splat);
}

export const Route = createFileRoute("/api/v1/$")({
  server: {
    handlers: {
      GET: async ({ request, params }) => route(request, params._splat ?? ""),
      POST: async ({ request, params }) => handleNinjaPublicApi(request, params._splat ?? ""),
      OPTIONS: async ({ request, params }) => handleNinjaPublicApi(request, params._splat ?? ""),
    },
  },
});
