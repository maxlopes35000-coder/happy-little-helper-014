import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertTriangle, Copy, Link2, Loader2, Route as RouteIcon } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { supabase } from "../integrations/supabase/client";
import { useCurrentProject } from "../lib/ninja-data";
import { useShellPreferences } from "../lib/shell-preferences";
import { buildOriginReport, buildUtmLink, LEVELS, UTM_PRESETS, type OriginLevel, type UtmParams } from "../services/sales-origin";

const TITLE = "Origem das vendas — NINJA PROMAX";
const DESCRIPTION = "Veja de qual fonte, campanha e anúncio veio cada venda, com investimento e retorno por campanha, e gere links com UTM para seus anúncios.";

export const Route = createFileRoute("/origem-vendas")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OriginPage,
});

function money(cents: number | null, currency: string | null) {
  if (cents === null) return "—";
  if (!currency) return (cents / 100).toFixed(2).replace(".", ",");
  try { return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(cents / 100); }
  catch { return `${(cents / 100).toFixed(2)} ${currency}`; }
}
const pct = (v: number) => `${(v * 100).toFixed(1).replace(".", ",")}%`;

function useOriginData(projectId: string | null, days: number) {
  return useQuery({
    queryKey: ["sales-origin", projectId, days],
    enabled: !!projectId,
    queryFn: async () => {
      const end = new Date();
      const start = new Date(end.getTime() - days * 86400_000);
      const [orders, campaigns, spend] = await Promise.all([
        supabase.from("orders").select("status, amount_cents, fee_cents, currency, data_kind, campaign_id, utm_source, utm_medium, utm_campaign, utm_content, utm_term").eq("project_id", projectId!).gte("created_at", start.toISOString()).lt("created_at", end.toISOString()).limit(10000),
        supabase.from("campaigns").select("id, name, channel").eq("project_id", projectId!).limit(2000),
        supabase.from("daily_metrics").select("campaign_id, spend_cents").eq("project_id", projectId!).gte("metric_date", start.toISOString().slice(0, 10)).lte("metric_date", end.toISOString().slice(0, 10)).limit(20000),
      ]);
      if (orders.error || campaigns.error || spend.error) throw new Error("read_failed");
      return { orders: orders.data ?? [], campaigns: campaigns.data ?? [], spend: spend.data ?? [] };
    },
  });
}

const EMPTY_UTM: UtmParams = { utm_source: "", utm_medium: "", utm_campaign: "", utm_content: "", utm_term: "" };
const UTM_FIELDS: { key: keyof UtmParams; label: string; hint: string }[] = [
  { key: "utm_source", label: "Fonte", hint: "facebook, google, instagram" },
  { key: "utm_medium", label: "Meio / conjunto", hint: "cpc, stories, público-frio" },
  { key: "utm_campaign", label: "Campanha", hint: "lancamento-maio" },
  { key: "utm_content", label: "Anúncio", hint: "video-depoimento-1" },
  { key: "utm_term", label: "Termo / público", hint: "palavra-chave ou posição" },
];

function UtmBuilder() {
  const [base, setBase] = useState("");
  const [params, setParams] = useState<UtmParams>(EMPTY_UTM);
  const result = base.trim() ? buildUtmLink(base, params) : null;
  const copy = async () => {
    if (!result?.ok) return;
    try { await navigator.clipboard.writeText(result.url); toast.success("Link copiado"); }
    catch { toast.error("Não foi possível copiar. Selecione o link e copie manualmente."); }
  };
  return (
    <section className="ninja-cyber-panel rounded-2xl p-4">
      <div className="flex items-center gap-2 text-slate-300"><Link2 size={14} className="text-red-300" /><h2 className="text-[11px] font-semibold uppercase tracking-[.12em]">Gerador de link com UTM</h2></div>
      <p className="mt-1 text-[11px] text-slate-500">Use este link no anúncio. Quando alguém comprar pelo seu checkout, a venda aparece acima com a origem certa.</p>
      <label className="mt-3 block text-[10px] text-slate-500">Endereço da página
        <input value={base} onChange={(e) => setBase(e.target.value)} placeholder="https://seusite.com/oferta" inputMode="url" className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white" />
      </label>
      <div className="mt-2 flex flex-wrap gap-2">
        {(Object.keys(UTM_PRESETS) as (keyof typeof UTM_PRESETS)[]).map((k) => (
          <button key={k} type="button" onClick={() => setParams(UTM_PRESETS[k].params)} className="rounded-lg border border-white/10 px-3 py-1.5 text-[10px] text-slate-300 hover:border-red-400/30">Preencher para {UTM_PRESETS[k].label}</button>
        ))}
        <button type="button" onClick={() => setParams(EMPTY_UTM)} className="rounded-lg border border-white/10 px-3 py-1.5 text-[10px] text-slate-500 hover:text-slate-300">Limpar</button>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
        {UTM_FIELDS.map((f) => (
          <label key={f.key} className="text-[10px] text-slate-500">{f.label}
            <input value={params[f.key]} onChange={(e) => setParams({ ...params, [f.key]: e.target.value })} placeholder={f.hint} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-2.5 py-2 text-[11px] text-white" />
          </label>
        ))}
      </div>
      <p className="mt-2 text-[10px] text-slate-600">Os campos com {"{{ }}"} ou {"{ }"} são preenchidos pela própria plataforma de anúncios no momento do clique.</p>
      {result && !result.ok && <p className="mt-3 text-[11px] text-amber-300">{result.error}</p>}
      {result?.ok && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-white/8 bg-black/30 p-2">
          <code className="min-w-0 flex-1 break-all text-[11px] text-slate-200">{result.url}</code>
          <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/40 bg-red-500/[.12] px-3 py-2 text-[11px] font-semibold text-red-100 hover:bg-red-500/[.2]"><Copy size={12} /> Copiar</button>
        </div>
      )}
    </section>
  );
}

function OriginPage() {
  const { data: project, isLoading: projectLoading } = useCurrentProject();
  const projectId = project?.projectId ?? null;
  const { periodDays } = useShellPreferences();
  const [level, setLevel] = useState<OriginLevel>("source");
  const data = useOriginData(projectId, periodDays);
  const report = useMemo(() => (data.data ? buildOriginReport({ ...data.data, level }) : null), [data.data, level]);
  const cur = report?.currency ?? null;
  const levelLabel = LEVELS.find((l) => l.id === level)!.label;

  return (
    <AppShell>
      <main className="px-3 pb-12 pt-4 sm:px-5 lg:px-7">
        <PageHeader eyebrow="DADOS // ORIGEM DAS VENDAS" title="Origem das vendas" description="De qual fonte, campanha e anúncio veio cada venda. Investimento e retorno aparecem por campanha quando os gastos estão sincronizados." />

        {!projectLoading && !projectId && <p className="text-[12px] text-amber-300">Crie ou escolha um projeto para ver a origem das vendas.</p>}

        {projectId && (
          <>
            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                ["Vendas pagas", report ? String(report.totals.paid) : "—", `Últimos ${periodDays} dias`],
                ["Receita", report ? money(report.totals.revenueCents, cur) : "—", cur ? `Em ${cur}, sem conversão` : "Sem vendas pagas"],
                ["Com origem", report && report.totals.paid ? pct(report.totals.withOrigin / report.totals.paid) : "—", report ? `${report.totals.withOrigin} venda(s) com UTM ou campanha` : ""],
                ["Sem origem", report ? String(report.totals.withoutOrigin) : "—", "Vendas sem UTM nem campanha ligada"],
              ].map(([label, value, hint]) => (
                <article key={label} className="ninja-cyber-panel rounded-2xl p-4">
                  <p className="text-[10px] uppercase tracking-[.14em] text-slate-500">{label}</p>
                  <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
                  <p className="mt-1 text-[10px] text-slate-600">{hint}</p>
                </article>
              ))}
            </section>

            <section className="ninja-cyber-panel mt-3 rounded-2xl p-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 text-slate-300"><RouteIcon size={14} className="text-red-300" /><h2 className="text-[11px] font-semibold uppercase tracking-[.12em]">Vendas por {levelLabel.toLowerCase()}</h2></div>
                <div role="group" aria-label="Agrupar por" className="ml-auto inline-flex flex-wrap rounded-xl border border-white/8 bg-white/[.02] p-1">
                  {LEVELS.map((l) => (
                    <button key={l.id} type="button" aria-pressed={level === l.id} onClick={() => setLevel(l.id)} className={`rounded-lg px-3 py-1.5 text-[11px] font-medium transition ${level === l.id ? "bg-gradient-to-br from-red-500 to-red-700 text-white" : "text-slate-500 hover:text-white"}`}>{l.label}</button>
                  ))}
                </div>
              </div>

              {data.isLoading && <p className="mt-4 inline-flex items-center gap-2 text-[12px] text-slate-400"><Loader2 size={14} className="animate-spin" /> Lendo as vendas…</p>}
              {data.isError && <p className="mt-4 text-[12px] text-amber-300">Não foi possível ler as vendas agora. Recarregue a página.</p>}
              {report && report.rows.length === 0 && (
                <div className="mt-4 rounded-xl border border-dashed border-white/10 p-5 text-center">
                  <p className="text-[13px] font-semibold text-white">Nenhuma venda nos últimos {periodDays} dias</p>
                  <p className="mt-1 text-[11px] text-slate-500">Quando as vendas chegarem pelo seu checkout com links de UTM, elas aparecem aqui separadas por origem. Gere o link abaixo.</p>
                </div>
              )}
              {report && report.rows.length > 0 && (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[860px] text-left text-[11px]">
                    <thead className="text-[9px] uppercase tracking-wider text-slate-500">
                      <tr className="border-b border-white/6">
                        <th className="py-2 font-medium">{levelLabel}</th><th className="font-medium">Vendas</th><th className="font-medium">Receita</th><th className="font-medium">% da receita</th><th className="font-medium">Ticket médio</th><th className="font-medium">Reemb.</th><th className="font-medium">Pend.</th><th className="font-medium">Investimento</th><th className="font-medium">ROAS</th><th className="font-medium" title="Receita − taxas − anúncios. Custo do produto não entra.">Resultado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.rows.map((r) => (
                        <tr key={r.key} className="border-t border-white/5">
                          <td className="py-2.5 pr-2"><p className={`font-medium ${r.noOrigin ? "text-slate-500" : "text-white"}`}>{r.label}</p>{r.hint && <p className="text-[9px] text-slate-600">{r.hint}</p>}</td>
                          <td className="text-slate-200">{r.paid}</td>
                          <td className="font-semibold text-white">{money(r.revenueCents, cur)}</td>
                          <td className="text-slate-400">{pct(r.share)}</td>
                          <td className="text-slate-300">{money(r.avgTicketCents, cur)}</td>
                          <td className={r.refunds ? "text-amber-300" : "text-slate-500"}>{r.refunds}</td>
                          <td className="text-slate-500">{r.pending}</td>
                          <td className="text-slate-300">{money(r.spendCents, cur)}</td>
                          <td className={r.roas !== null && r.roas < 1 ? "text-amber-300" : "text-slate-200"}>{r.roas === null ? "—" : `${r.roas.toFixed(2).replace(".", ",")}x`}</td>
                          <td className={r.resultCents !== null && r.resultCents < 0 ? "text-amber-300" : "text-slate-200"}>{money(r.resultCents, cur)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="mt-3 text-[10px] text-slate-600">
                Investimento e ROAS só aparecem no nível Campanha, para vendas ligadas a uma campanha cadastrada com gastos sincronizados no período. Resultado = receita − taxas − anúncios (sem custo do produto; veja <Link to="/finance" className="underline hover:text-slate-300">Lucro e custos</Link>).
              </p>
              {report && report.warnings.length > 0 && (
                <ul className="mt-3 space-y-1">
                  {report.warnings.map((w) => <li key={w} className="flex gap-2 text-[11px] text-amber-300/90"><AlertTriangle size={12} className="mt-0.5 shrink-0" />{w}</li>)}
                </ul>
              )}
            </section>

            <div className="mt-3"><UtmBuilder /></div>
          </>
        )}
      </main>
    </AppShell>
  );
}
