import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { podeAssumirRisco, textoParaLovable, type Peso } from "@/services/ninja-vigia";

async function assertOwner(sb: SupabaseClient<Database>, projectId: string) {
  const { data: proj } = await sb.from("projects").select("organization_id").eq("id", projectId).maybeSingle();
  if (!proj) throw new Error("Você não tem acesso a este projeto.");
  const { data: ok } = await sb.rpc("has_org_role", { _org: proj.organization_id, _roles: ["Owner"] });
  if (ok !== true) throw new Error("Só o dono da conta usa o Caixa Ninja.");
}

const P = z.object({ projectId: z.string().uuid() });

export const listCaixa = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => P.parse(d))
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, data.projectId);
    const { data: rows, error } = await context.supabase.from("caixa_ninja")
      .select("id, area, peso, status, titulo, explicacao, sugestao, acao, alvo, resultado, selo, criado_em, decidido_em")
      .eq("project_id", data.projectId).order("criado_em", { ascending: false }).limit(100);
    if (error) throw new Error("Não consegui ler o Caixa Ninja.");
    return rows ?? [];
  });

export const runVigiaNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => P.parse(d))
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, data.projectId);
    const { rodarVigia } = await import("./ninja-vigia.server");
    const r = await rodarVigia({ projectIds: [data.projectId] });
    if (r.travado) throw new Error("A vigia já está rodando. Tente em 1 minuto.");
    return r;
  });

export const decidirCaixa = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid(), id: z.string().uuid(), decisao: z.enum(["assumir", "lovable", "descartar"]) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertOwner(context.supabase, data.projectId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: item } = await supabaseAdmin.from("caixa_ninja").select("*").eq("id", data.id).eq("project_id", data.projectId).maybeSingle();
    if (!item) throw new Error("Item não encontrado.");
    if (item.status !== "aguardando" && item.status !== "falhou") throw new Error("Este item já foi decidido.");
    const base = { decidido_em: new Date().toISOString(), decidido_por: context.userId };

    if (data.decisao === "descartar") {
      await supabaseAdmin.from("caixa_ninja").update({ ...base, status: "descartado" }).eq("id", item.id);
      return { ok: true, resultado: "Descartado." };
    }
    if (data.decisao === "lovable") {
      const texto = textoParaLovable(item);
      await supabaseAdmin.from("caixa_ninja").update({ ...base, status: "enviado_lovable", resultado: "Texto copiado para colar no chat da Lovable." }).eq("id", item.id);
      return { ok: true, resultado: "Texto pronto.", texto };
    }
    // Assumir o risco: o servidor só executa ações conhecidas; dinheiro/apagar nunca.
    if (!podeAssumirRisco({ peso: item.peso as Peso, acao: item.acao, status: "aguardando" })) {
      throw new Error(item.peso === "bloqueado" ? "Bloqueado por segurança: dinheiro ou apagar dados nunca é feito por IA." : "Este item não tem ação automática. Mande para a Lovable.");
    }
    const srv = await import("./ninja-vigia.server");
    try {
      const resultado = item.acao === "tentar_coleta_de_novo" && item.alvo
        ? await srv.tentarColetaDeNovo(item.alvo)
        : await srv.abrirTarefaGithub(data.projectId, item.titulo, `${textoParaLovable(item)}\n\nRisco assumido pelo dono em ${base.decidido_em} (UTC).`);
      await supabaseAdmin.from("caixa_ninja").update({ ...base, status: "risco_assumido", resultado }).eq("id", item.id);
      return { ok: true, resultado };
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Falhou.";
      await supabaseAdmin.from("caixa_ninja").update({ ...base, status: "falhou", resultado: msg }).eq("id", item.id);
      throw new Error(msg);
    }
  });
