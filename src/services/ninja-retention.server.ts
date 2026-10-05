import { supabaseAdmin } from "@/integrations/supabase/client.server";

type RpcResult = { data: unknown; error: { message?: string } | null };
const db = supabaseAdmin as unknown as { rpc: (fn:string,args?:Record<string,unknown>) => Promise<RpcResult> };

export async function runNinjaOperationalCleanup() {
  const { data, error } = await db.rpc("run_ninja_operational_cleanup");
  if (error) throw new Error(error.message ?? "cleanup_failed");
  return data;
}
