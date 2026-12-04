import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ECO_SECRET_NAMES } from "@/services/developer-ecosystem";

/** Returns only the NAMES of agent secrets that are set on the server — never values. */
export const getEcosystemSecretPresence = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async () => ({
    present: ECO_SECRET_NAMES.filter((name) => Boolean(process.env[name]?.trim())),
  }));
