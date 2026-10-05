import { supabaseAdmin } from "@/integrations/supabase/client.server";\nconst db = supabaseAdmin as unknown as { rpc: (fn:string,args?:Record<string,unknown>) => any };

export async function runNinjaOperationalCleanup() {
  const { data, error } = await db.rpc("run_ninja_operational_cleanup");
  if (error) throw new Error(error.message);
  return data;
}
