import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { classifyDbAudit, dbAttentionCount, dbEventFor, dbSignature, INFRA_SOURCES, parseDbCatalog } from "@/services/infra-health";

const ProjectInput = z.object({ projectId: z.string().uuid() });

/** Só o Owner da organização vê a saúde da infraestrutura. Verificado como o próprio usuário (RLS). */
async function assertOwner(sb: SupabaseClient<Database>, projectId: string) {
  const { data: proj } = await sb.from("projects").select("organization_id").eq("id", projectId).maybeSingle();
  if (!proj) throw new Error("Você não tem acesso a este projeto.");
  const { data: ok } = await sb.rpc("has_org_role", { _org: proj.organization_id, _roles: ["Owner"] });
  if (ok !== true) throw new Error("Só a dona/o dono da conta vê a Saúde da plataforma.");
}

/** Auditoria interna do banco (sem chave de fora). Nunca corrige nada; só lê o catálogo e registra. */
export const runDbAudit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ProjectInput.parse(d))
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, data.projectId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: raw, error } = await supabaseAdmin.rpc("infra_auditar_banco_catalogo");
    if (error) throw new Error("Não consegui ler o catálogo do banco agora. Tente de novo em instantes.");
    const catalog = parseDbCatalog(raw);
    const findings = classifyDbAudit(catalog);

    const { data: prev } = await supabaseAdmin.from("infra_estado").select("assinatura")
      .eq("project_id", data.projectId).eq("provedor", "banco").maybeSingle();
    const draft = dbEventFor(prev?.assinatura ?? null, findings);
    let eventoNovo = false;
    if (draft) {
      const { data: ins, error: evErr } = await supabaseAdmin.from("infra_eventos").upsert({
        project_id: data.projectId, provedor: draft.provedor, tipo: draft.tipo, severidade: draft.severidade,
        titulo: draft.titulo, resumo_redigido: draft.resumo, ref_externa: draft.ref, selo: "OBSERVADO",
      }, { onConflict: "project_id,provedor,tipo,ref_externa", ignoreDuplicates: true }).select("id");
      if (evErr) throw new Error("Não consegui registrar o aviso da auditoria.");
      eventoNovo = (ins?.length ?? 0) > 0;
    }
    const { error: stErr } = await supabaseAdmin.from("infra_estado").upsert({
      project_id: data.projectId, provedor: "banco", assinatura: dbSignature(findings), selo: "OBSERVADO",
      estado: { atencao: dbAttentionCount(findings), total_tabelas: catalog.total_tabelas, findings },
      verificado_em: new Date().toISOString(),
    }, { onConflict: "project_id,provedor" });
    if (stErr) throw new Error("Não consegui gravar o resultado da auditoria.");

    // Sucesso só depois de gravar e reler.
    const { data: reread } = await context.supabase.from("infra_estado").select("verificado_em, assinatura")
      .eq("project_id", data.projectId).eq("provedor", "banco").maybeSingle();
    if (!reread) throw new Error("A auditoria rodou, mas não consegui reler o resultado.");
    return { verificadoEm: reread.verificado_em, atencao: dbAttentionCount(findings), totalTabelas: catalog.total_tabelas, findings, eventoNovo };
  });

/** Estado do painel: o que já foi lido (RLS como o usuário) + quais chaves existem (só sim/não, nunca o valor). */
export const getInfraHealth = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ProjectInput.parse(d))
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, data.projectId);
    const sb = context.supabase;
    const [estado, eventos, gh] = await Promise.all([
      sb.from("infra_estado").select("provedor, assinatura, estado, selo, verificado_em").eq("project_id", data.projectId),
      sb.from("infra_eventos").select("id, provedor, tipo, severidade, titulo, resumo_redigido, selo, ocorrido_em, lido_em, silenciado_em")
        .eq("project_id", data.projectId).order("ocorrido_em", { ascending: false }).limit(30),
      sb.from("github_brain_connections").select("status, expires_at, last_test_at").eq("project_id", data.projectId).maybeSingle(),
    ]);
    const segredos = new Set(INFRA_SOURCES.flatMap((s) => s.segredos));
    const presentes = [...segredos].filter((n) => typeof process.env[n] === "string" && process.env[n]!.length > 0);
    return {
      estados: estado.data ?? [],
      eventos: eventos.data ?? [],
      leituraFalhou: Boolean(estado.error || eventos.error),
      github: gh.data ? { conectado: gh.data.status === "connected", expiraEm: gh.data.expires_at, ultimoTeste: gh.data.last_test_at } : null,
      segredosPresentes: presentes,
    };
  });

export const markInfraEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid(), eventId: z.string().uuid(), acao: z.enum(["lido", "silenciar"]) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, data.projectId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const now = new Date().toISOString();
    const patch = data.acao === "lido" ? { lido_em: now } : { silenciado_em: now, lido_em: now };
    const { data: rows, error } = await supabaseAdmin.from("infra_eventos").update(patch)
      .eq("id", data.eventId).eq("project_id", data.projectId).select("id");
    if (error || !rows?.length) throw new Error("Não consegui atualizar o aviso.");
    return { ok: true };
  });
