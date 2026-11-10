/**
 * A11 · Vigia (server only). Lê fontes do globo e auditoria do banco, grava achados no Caixa Ninja
 * e executa SÓ as ações leves permitidas (tentar coleta de novo). Nunca corrige banco, código ou dinheiro.
 */
import { analisarBanco, analisarFontes, finalizar, type Achado } from "@/services/ninja-vigia";
import { missingCredentials, type RadarSource } from "@/services/radar/sources";
import { redigir } from "@/services/project-brain";
import type { DbFinding } from "@/services/infra-health";

const MAX_PROJETOS = 20;

async function db() {
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin;
}

/** Ação leve: só antecipa a próxima coleta. A coleta em si continua com cota, trava e limites próprios. */
export async function tentarColetaDeNovo(slug: string): Promise<string> {
  const sb = await db();
  const { data, error } = await sb.from("radar_sources").update({ next_run_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("slug", slug).eq("collector_status", "pronto").select("slug");
  if (error || !data?.length) throw new Error("Não consegui agendar a nova tentativa.");
  return "Nova tentativa agendada para a próxima rodada de coleta (até 1 h).";
}

export async function abrirTarefaGithub(projectId: string, titulo: string, corpo: string): Promise<string> {
  const { loadConnection, github } = await import("./project-brain.server");
  const loaded = await loadConnection(projectId);
  if (!loaded) throw new Error("GitHub não conectado no Cérebro do Projeto.");
  if (loaded.conn.level !== 2) throw new Error("Abrir tarefa no GitHub exige o Nível 2 no Cérebro.");
  const res = await github(loaded.token, `repos/${loaded.conn.repository}/issues`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: `[Caixa Ninja] ${redigir(titulo).text}`.slice(0, 200), body: redigir(corpo).text }),
  });
  if (res.status !== 201) throw new Error(res.status === 403 ? "O GitHub recusou: a chave não pode criar tarefas." : `O GitHub respondeu ${res.status}.`);
  return `Tarefa aberta no GitHub: ${(res.body as { html_url?: string }).html_url ?? "(sem link)"}`;
}

export type VigiaResumo = { projetos: number; novos: number; autoResolvidos: number; travado?: boolean };

export async function rodarVigia(opts: { projectIds?: string[] } = {}): Promise<VigiaResumo> {
  const sb = await db();
  const now = new Date();
  // Trava única: duas rodadas não rodam juntas.
  await sb.from("vigia_trava").delete().eq("id", "vigia").lt("expira_em", now.toISOString());
  const { error: lockErr } = await sb.from("vigia_trava").insert({ id: "vigia", expira_em: new Date(now.getTime() + 5 * 60_000).toISOString() });
  if (lockErr) return { projetos: 0, novos: 0, autoResolvidos: 0, travado: true };
  try {
    const dia = now.toISOString().slice(0, 10);
    const { data: fontesRaw } = await sb.from("radar_sources").select("slug, name, state, collector_status, last_error, next_run_at, last_ok_at, cadence_minutes, credential_env");
    const fontes = (fontesRaw ?? []).map((f) => ({
      ...f, faltaChave: missingCredentials(f as unknown as RadarSource, (n) => Boolean(process.env[n])).length > 0,
    }));
    let projetos = opts.projectIds;
    if (!projetos) {
      const { data } = await sb.from("projects").select("id").limit(MAX_PROJETOS);
      projetos = (data ?? []).map((p) => p.id);
    }
    let novos = 0, autoResolvidos = 0;
    for (const projectId of projetos.slice(0, MAX_PROJETOS)) {
      const { data: hoje } = await sb.from("caixa_ninja").select("ref").eq("project_id", projectId).like("ref", `retry:%:${dia}:%`);
      const tentativas: Record<string, number> = {};
      for (const r of hoje ?? []) { const slug = r.ref.split(":")[1] ?? ""; tentativas[slug] = (tentativas[slug] ?? 0) + 1; }
      const { data: banco } = await sb.from("infra_estado").select("estado").eq("project_id", projectId).eq("provedor", "banco").maybeSingle();
      const findings = ((banco?.estado as { findings?: DbFinding[] } | null)?.findings ?? []);
      const achados: Achado[] = finalizar([...analisarFontes(fontes, tentativas, dia), ...analisarBanco(findings)]);
      for (const a of achados) {
        const { data: ins } = await sb.from("caixa_ninja").upsert({
          project_id: projectId, area: a.area, peso: a.peso, titulo: redigir(a.titulo).text,
          explicacao: redigir(a.explicacao).text, sugestao: redigir(a.sugestao).text, acao: a.acao, alvo: a.alvo,
          ref: a.ref, selo: "OBSERVADO", status: "aguardando",
        }, { onConflict: "project_id,ref", ignoreDuplicates: true }).select("id");
        const id = ins?.[0]?.id;
        if (!id) continue; // já existia: não repete aviso nem ação
        novos++;
        if (a.peso === "leve" && a.acao === "tentar_coleta_de_novo" && a.alvo) {
          try {
            const resultado = await tentarColetaDeNovo(a.alvo);
            await sb.from("caixa_ninja").update({ status: "auto_resolvido", resultado, decidido_em: new Date().toISOString() }).eq("id", id);
            autoResolvidos++;
          } catch (e) {
            await sb.from("caixa_ninja").update({ status: "falhou", peso: "pesado", resultado: e instanceof Error ? e.message : "falhou" }).eq("id", id);
          }
        }
      }
    }
    return { projetos: projetos.length, novos, autoResolvidos };
  } finally {
    await sb.from("vigia_trava").delete().eq("id", "vigia");
  }
}
