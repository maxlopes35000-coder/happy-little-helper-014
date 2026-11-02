import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { manualCollectBlockReason, type RadarSource } from "@/services/radar/sources";

const ALLOWED_ROLES = new Set(["Owner", "Admin"]);

/** "Coletar agora": owner/admin only, refused during cooldown or when quota/credential is missing. */
export const collectRadarSourceNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { slug: string }) => {
    if (!input || typeof input.slug !== "string" || !/^[a-z0-9_]{2,60}$/.test(input.slug)) throw new Error("Fonte inválida.");
    return { slug: input.slug };
  })
  .handler(async ({ data, context }) => {
    const { data: memberships, error: mErr } = await context.supabase.from("organization_members").select("role").eq("user_id", context.userId);
    if (mErr) throw new Error("Não foi possível verificar sua permissão.");
    if (!(memberships ?? []).some((m) => ALLOWED_ROLES.has(String(m.role)))) throw new Error("Só o dono ou um administrador pode iniciar uma coleta.");

    const { data: source, error } = await context.supabase.from("radar_sources").select("*").eq("slug", data.slug).maybeSingle();
    if (error || !source) throw new Error("Fonte não encontrada.");
    const { data: last } = await context.supabase.from("radar_collections").select("started_at,status").eq("source_id", source.id).order("started_at", { ascending: false }).limit(1);
    // The stored state may still say "aguardando_credenciais" after the key was saved; trust the server env, not the stale row.
    const typed = source as unknown as RadarSource;
    const credsPresent = (typed.credential_env ?? []).every((name) => Boolean(process.env[name]));
    const effective = typed.state === "aguardando_credenciais" && credsPresent ? { ...typed, state: "aguardando_primeira_coleta" as const } : typed;
    const reason = manualCollectBlockReason({ source: effective, lastStartedAt: last?.[0]?.started_at ?? null, running: last?.[0]?.status === "rodando", now: new Date() });
    if (reason) return { ok: false as const, message: reason };

    const { collectRadarSource } = await import("@/lib/radar-collect.server");
    const result = await collectRadarSource(data.slug, { trigger: "manual", requestedBy: context.userId });
    return { ok: result.status === "sucesso" || result.status === "parcial", status: result.status, rows: result.rows, message: result.message };
  });
