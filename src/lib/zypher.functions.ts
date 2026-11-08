import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { parseZypherBalance, type ZypherBalance } from "@/services/zypher-balance";

type Result = { balance?: ZypherBalance; error?: string };

/** Read-only Zypher balance. The API credentials belong to one account, so only Owners/Admins of the
 *  organization that owns the oldest active Zypher sale-notice endpoint may read it. */
export const getZypherBalance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Result> => {
    const id = process.env.ZYPHER_CLIENT_ID;
    const secret = process.env.ZYPHER_CLIENT_SECRET;
    if (!id || !secret) return { error: "Os códigos da Zypher não estão salvos." };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: ep } = await supabaseAdmin.from("inbound_webhook_endpoints")
      .select("project_id").eq("provider", "zypher").eq("active", true)
      .order("created_at", { ascending: true }).limit(1).maybeSingle();
    if (!ep) return { error: "Gere primeiro a URL do aviso de venda da Zypher para liberar o saldo." };
    const { data: proj } = await supabaseAdmin.from("projects").select("organization_id").eq("id", ep.project_id).maybeSingle();
    if (!proj) return { error: "Não verificado." };
    const { data: allowed } = await context.supabase.rpc("has_org_role", { _org: proj.organization_id, _roles: ["Owner", "Admin"] as never });
    if (!allowed) return { error: "Só a dona da conta Zypher pode ver este saldo." };

    try {
      const res = await fetch("https://api.zypher.lat/balance", { headers: { "X-Client-Id": id, "X-Client-Secret": secret } });
      const parsed = parseZypherBalance(await res.json().catch(() => null));
      if (!res.ok || !parsed) return { error: "A Zypher não respondeu o saldo agora. Não verificado." };
      return { balance: parsed };
    } catch {
      return { error: "A Zypher não respondeu o saldo agora. Não verificado." };
    }
  });
