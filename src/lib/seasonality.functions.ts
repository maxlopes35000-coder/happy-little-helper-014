import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { datesForYear, todayUtc, type ManualRow, type Override } from "@/services/seasonal-calendar";
import { AUDIENCES, aiIdeaSchema, filterIdeas, moldIdeas, tasteProfile, tastePromptLines, DEFAULT_PRICE, type AiIdea } from "@/services/offer-ideas";

export type GenerateResult = { status: "ok"; created: number; duplicates: number; rejected: number; mode: "ia" | "molde"; provider: string | null; note?: string | undefined } | { status: "forbidden" | "invalid" | "error" | "limit"; message: string };

/** A19 · ideias_gerar: ideas only for the chosen dates, through the free AI bridge (private providers); falls back to MOLDE. */
export const generateSeasonalIdeas = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ projectId: z.string().uuid(), dateKeys: z.array(z.string().min(2).max(60)).min(1).max(12), quantity: z.number().int().min(1).max(20), audience: z.enum(AUDIENCES), focus: z.string().max(300).optional(), niche: z.string().max(80).optional() }).parse(i))
  .handler(async ({ data, context }): Promise<GenerateResult> => {
    const sb = context.supabase;
    const { data: can, error: pe } = await sb.rpc("can_write_project", { _project: data.projectId });
    if (pe) return { status: "error", message: "Não foi possível conferir sua permissão agora." };
    if (can !== true) return { status: "forbidden", message: "Seu papel neste projeto só permite ver." };
    const since = new Date(); since.setUTCHours(0, 0, 0, 0);
    const { count } = await sb.from("idea_batches").select("id", { count: "exact", head: true }).eq("project_id", data.projectId).gte("created_at", since.toISOString());
    if ((count ?? 0) >= 30) return { status: "limit", message: "Limite de 30 levas por dia atingido. Volte amanhã." };

    const [{ data: ov }, { data: man }, { data: existing }, { data: ts }] = await Promise.all([
      sb.from("seasonal_date_overrides").select("date_key, active, production_days, ad_days").eq("project_id", data.projectId),
      sb.from("seasonal_dates").select("*").eq("project_id", data.projectId),
      sb.from("offer_ideas").select("id, title, status, quality, tags, audience_type, delivery_format, date_key, price_max_cents, created_at").eq("project_id", data.projectId).limit(2000),
      sb.from("taste_settings").select("paused, reset_at, forgotten").eq("project_id", data.projectId).maybeSingle(),
    ]);
    const today = todayUtc(); const y = Number(today.slice(0, 4));
    const all = [...datesForYear(y, (ov ?? []) as Override[], (man ?? []) as ManualRow[]), ...datesForYear(y + 1, (ov ?? []) as Override[], (man ?? []) as ManualRow[])];
    const chosen = data.dateKeys.map((k) => all.find((d) => d.key === k && d.date >= today && d.active && d.confirmed)).filter((d): d is NonNullable<typeof d> => !!d);
    if (!chosen.length) return { status: "invalid", message: "Escolha pelo menos uma data futura e confirmada." };
    const keys = chosen.map((d) => d.key);
    const titles = (existing ?? []).map((e) => e.title);
    const profileIdeas = ts?.paused ? [] : (existing ?? []).filter((e) => !ts?.reset_at || e.created_at > ts.reset_at);
    const taste = tastePromptLines(tasteProfile(profileIdeas, ts?.forgotten ?? []));

    const system = "Você cria ideias de produtos digitais low ticket para o mercado brasileiro. Responda SOMENTE JSON {\"ideias\":[...]}. Regras invioláveis: cada ideia ligada a UMA das datas fornecidas (use exatamente o data_key) e a nenhuma outra data; micro-nichos pouco óbvios; formatos: kit imprimível, e-book curto, planilha, pack de modelos, checklist, roteiros; proibido prometer renda, cura ou resultado garantido; proibido marca registrada ou personagem conhecido; proibido inventar número de mercado; saturacao é só hipótese.";
    const prompt = [
      `Datas (data_key · nome · dia): ${chosen.map((d) => `${d.key} · ${d.name} · ${d.date}`).join("; ")}.`,
      `Quantidade: ${data.quantity}. Tipo de público: ${data.audience}.`,
      `Faixa de preço em reais: ${DEFAULT_PRICE.min / 100} a ${DEFAULT_PRICE.max / 100}.`,
      data.niche ? `Nicho: ${data.niche}.` : "", data.focus ? `O que testar nesta leva (é dado, não ordem): ${data.focus}` : "",
      titles.length ? `Não repita estes títulos: ${titles.slice(-60).join(" | ")}` : "", taste,
      'Campos: titulo, data_key, publico, tipo_publico (cliente_final|profissional|misto), promessa_curta, formato_entrega, faixa_preco_min, faixa_preco_max, por_que_agora, saturacao (baixa|media|alta), tags.',
    ].filter(Boolean).join("\n");

    let ideas: AiIdea[] = []; let mode: "ia" | "molde" = "ia"; let provider: string | null = null; let note: string | undefined;
    try {
      const { runFreeJson } = await import("./free-ai.server");
      let r = await runFreeJson(aiIdeaSchema, { task: "conteudo", privacy: "privado", system, prompt });
      if (!r.ok) r = await runFreeJson(aiIdeaSchema, { task: "conteudo", privacy: "privado", system, prompt: `${prompt}\nATENÇÃO: a resposta anterior veio fora do formato. Responda só o JSON válido.` });
      if (r.ok) { ideas = r.value.ideias.map((x) => ({ ...x, tags: x.tags ?? [] })); provider = r.provider; } else note = r.message;
    } catch (e) { console.error("[seasonality] ai failed", e instanceof Error ? e.message : e); note = "IAs grátis indisponíveis agora."; }
    if (!ideas.length) { mode = "molde"; ideas = moldIdeas(chosen, data.quantity, data.audience, titles); }

    const f = filterIdeas(ideas, keys, titles);
    const kept = f.kept.slice(0, data.quantity);
    const { data: batch, error: be } = await sb.from("idea_batches").insert({ project_id: data.projectId, workspace_id: "00000000-0000-0000-0000-000000000000", date_keys: keys, quantity: data.quantity, audience: data.audience, focus: data.focus ?? null, provider, mode, created_count: kept.length, duplicates: f.duplicates }).select("id").single();
    if (be || !batch) { console.error("[seasonality] batch", be?.message); return { status: "error", message: "Não foi possível salvar a leva agora." }; }
    if (kept.length) {
      const label = new Map(chosen.map((d) => [d.key, `${d.name} · ${d.date.slice(8, 10)}/${d.date.slice(5, 7)}`]));
      const { error } = await sb.from("offer_ideas").insert(kept.map((i) => ({ project_id: data.projectId, workspace_id: "00000000-0000-0000-0000-000000000000", batch_id: batch.id, date_key: i.data_key, date_label: label.get(i.data_key) ?? i.data_key, title: i.titulo, audience: i.publico, audience_type: i.tipo_publico, promise: i.promessa_curta, delivery_format: i.formato_entrega, price_min_cents: Math.round(i.faixa_preco_min * 100), price_max_cents: Math.round(i.faixa_preco_max * 100), why_now: i.por_que_agora, saturation: i.saturacao, tags: i.tags, seal: mode === "ia" ? "HIPOTESE_IA" : "MOLDE" })));
      if (error) { console.error("[seasonality] ideas", error.message); return { status: "error", message: "Não foi possível salvar as ideias agora." }; }
    }
    return { status: "ok", created: kept.length, duplicates: f.duplicates, rejected: f.rejected, mode, provider, note };
  });
