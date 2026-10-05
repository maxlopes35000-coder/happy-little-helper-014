import { supabaseAdmin } from "@/integrations/supabase/client.server";

export async function runNinjaOperationalCleanup() {
  const { data, error } = await supabaseAdmin.rpc("run_ninja_operational_cleanup");
  if (error) throw new Error(error.message);
  return data;
}
