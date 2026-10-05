import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { runNinjaOperationalCleanup } from "@/services/ninja-retention.server";
import { runNinjaQueue } from "@/services/ninja-queue.server";

async function handler({request}:{request:Request}) {
  if (request.method!=="GET" && request.method!=="POST") return new Response("Method Not Allowed",{status:405});
  const authError=await authenticateCronRequest(request);
  if(authError) return authError;
  try {
    const cleanup=await runNinjaOperationalCleanup();
    const queue=await runNinjaQueue({});
    return Response.json({ok:true,source:"OBSERVADO",cleanup,queue});
  } catch(error) {
    return Response.json({ok:false,error:error instanceof Error?error.message:"infrastructure_cron_failed"},{status:500});
  }
}
export const Route=createFileRoute("/api/cron/infrastructure")({server:{handlers:{GET:handler,POST:handler}}});
