import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Diz só se cada motor gratuito tem chave (sim/não); nunca devolve a chave. */
export const getFactoryEngines = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const has = (k: string) => Boolean(process.env[k]?.trim());
    return { groq: has("GROQ_API_KEY"), cloudflare: has("CLOUDFLARE_ACCOUNT_ID") && has("CLOUDFLARE_API_TOKEN") };
  });
