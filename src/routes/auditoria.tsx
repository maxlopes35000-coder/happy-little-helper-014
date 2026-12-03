import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { AlertTriangle, ScrollText } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { supabase } from "@/integrations/supabase/client";
import { formatDateTimeLocalized } from "@/i18n/runtime";
import { FRAUD_RULES, detectFraudSignals, type FraudOrder, type FraudSession } from "../services/fraud-signals";

const TITLE = "Auditoria e fraude — NINJA PROMAX";
const DESCRIPTION = "Registro das ações críticas da sua organização e sinais de possível fraude para revisão humana.";

export const Route = createFileRoute("/auditoria")({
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
  component: AuditPage,
});

type AuditRow = { id: string; actor_user_id: string | null; action: "insert" | "update" | "delete"; target_table: string; target_id: string | null; changed_fields: string[]; created_at: string };
const TABLE_LABEL: Record<string, string> = {
  organization_members: "Pessoa da equipe", organization_invitations: "Convite", ninja_api_keys: "Chave de API", products: "Produto",
  customers: "Contato", integration_connections: "Conta conectada",
};
const ACTION_LABEL: Record<string, string> = { insert: "criou", update: "alterou", delete: "apagou" };
const FIELD_LABEL: Record<string, string> = { role: "papel", revoked_at: "cancelamento", price_cents: "preço", cost_cents: "custo", status: "situação", accepted_at: "aceite", accepted_by: "aceite" };

function AuditPage() {
  const { data: project, isLoading: projectLoading } = useCurrentProject();
  const orgId = project?.organizationId;
  const projectId = project?.projectId;
  const [table, setTable] = useState("todas");

  const audit = useQuery({
    enabled: Boolean(orgId),
    queryKey: ["audit", orgId],
    queryFn: async (): Promise<AuditRow[]> => {
      const { data, error } = await supabase.from("audit_events").select("id,actor_user_id,action,target_table,target_id,changed_fields,created_at").eq("organization_id", orgId!).order("created_at", { ascending: false }).limit(300);
      if (error) throw error;
      return (data ?? []) as AuditRow[];
    },
  });
  const team = useQuery({
    enabled: Boolean(orgId),
    queryKey: ["team", orgId, "members"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("organization_member_directory", { _org: orgId! });
      if (error) throw error;
      return (data ?? []) as { user_id: string; email: string | null; full_name: string | null; role: string; is_me: boolean }[];
    },
  });
  const isManager = ["Owner", "Admin"].includes(team.data?.find((m) => m.is_me)?.role ?? "");
  const who = (id: string | null) => {
    if (!id) return "Sistema (checkout, coleta ou rotina automática)";
    const m = team.data?.find((x) => x.user_id === id);
    return m?.full_name || m?.email || "Pessoa que saiu da organização";
  };

  const fraud = useQuery({
    enabled: Boolean(projectId),
    queryKey: ["fraud", projectId],
    queryFn: async () => {
      const since = new Date(Date.now() - 30 * 86400000).toISOString();
      const [o, s, c, a] = await Promise.all([
        supabase.from("orders").select("id,customer_id,affiliate_id,status,amount_cents,currency,data_kind,created_at").eq("project_id", projectId!).gte("created_at", since).limit(10000),
        supabase.from("checkout_sessions").select("id,visitor_id,status,created_at").eq("project_id", projectId!).gte("created_at", since).limit(10000),
        supabase.from("customers").select("id,email").eq("project_id", projectId!).limit(5000),
        supabase.from("affiliate_partners").select("id,email").eq("project_id", projectId!).limit(2000),
      ]);
      for (const r of [o, s, c, a]) if (r.error) throw r.error;
      return detectFraudSignals({
        orders: (o.data ?? []) as FraudOrder[],
        sessions: (s.data ?? []) as FraudSession[],
        customerEmails: Object.fromEntries((c.data ?? []).map((x) => [x.id, x.email])),
        affiliateEmails: Object.fromEntries((a.data ?? []).map((x) => [x.id, x.email])),
      });
    },
  });

  const rows = useMemo(() => audit.data ?? [], [audit.data]);
  const tables = useMemo(() => [...new Set(rows.map((r) => r.target_table))], [rows]);
  const visible = rows.filter((r) => table === "todas" || r.target_table === table);

  return (
    <AppShell>
      <main className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="SEGURANÇA // AUDITORIA" title="Auditoria e fraude" description="Quem fez cada ação importante e sinais de possível fraude nas vendas. Nada é bloqueado automaticamente: você revisa e decide." />
        {projectLoading ? <p className="text-sm text-slate-500">Carregando…</p> : !orgId ? (
          <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Entre na sua conta e selecione um projeto. <Link to="/auth" className="text-red-300 underline">Entrar</Link></p>
        ) : (
          <div className="space-y-5">
            <section className="rounded-2xl border border-white/8 bg-black/25 p-5" aria-label="Sinais de possível fraude">
              <h2 className="flex items-center gap-2 text-base font-semibold text-white"><AlertTriangle size={16} className="text-orange-300" />Sinais de possível fraude (últimos 30 dias)</h2>
              <p className="text-[11px] text-slate-500">Regras fixas: {FRAUD_RULES.failedPayments.count}+ pagamentos recusados do mesmo visitante em 24 h · {FRAUD_RULES.refunds.count}+ reembolsos do mesmo cliente · {FRAUD_RULES.burst.count}+ pedidos do mesmo cliente em 10 min · afiliado comprando pelo próprio link. Só dados reais.</p>
              {fraud.isError ? <p role="alert" className="mt-3 text-sm text-red-300">Não foi possível ler as vendas. Sinais não verificados.</p> : null}
              {fraud.isLoading ? <p className="mt-3 text-sm text-slate-500">Analisando…</p> : null}
              {fraud.data && !fraud.data.length ? <p className="mt-3 text-sm text-slate-400">Nenhum sinal com as vendas do período.</p> : null}
              <ul className="mt-3 grid gap-3 lg:grid-cols-2">
                {(fraud.data ?? []).map((f) => (
                  <li key={f.id} className={`rounded-xl border p-4 ${f.severity === "alta" ? "border-red-400/30 bg-red-500/5" : "border-orange-400/25 bg-orange-500/5"}`}>
                    <div className="flex items-start justify-between gap-2"><p className="text-sm font-medium text-white">{f.title}</p><span className="text-[10px] text-slate-300">{f.severity === "alta" ? "Atenção alta" : "Atenção média"}</span></div>
                    <ul className="mt-2 text-xs text-slate-300">{f.evidence.map((e) => <li key={e}>• {e}</li>)}</ul>
                    <p className="mt-2 text-xs text-slate-400">{f.nextStep}</p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-2xl border border-white/8 bg-black/25 p-5" aria-label="Registro de ações">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div><h2 className="flex items-center gap-2 text-base font-semibold text-white"><ScrollText size={16} className="text-red-300" />Registro de ações críticas</h2>
                  <p className="text-[11px] text-slate-500">Equipe, convites, chaves de API, preço/custo/situação de produtos, contatos apagados e contas conectadas. Guardamos só o nome do campo alterado, nunca o valor.</p></div>
                {tables.length ? <select value={table} onChange={(e) => setTable(e.target.value)} aria-label="Filtrar por tipo" className="rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-xs text-white"><option value="todas">Tudo</option>{tables.map((t) => <option key={t} value={t}>{TABLE_LABEL[t] ?? t}</option>)}</select> : null}
              </div>
              {audit.isError ? <p role="alert" className="mt-3 text-sm text-red-300">Não foi possível ler o registro.</p> : null}
              {!team.isLoading && !isManager ? <p className="mt-3 text-sm text-slate-400">Só Donos e Administradores veem o registro de ações.</p> : null}
              {isManager && !audit.isLoading && !rows.length ? <p className="mt-3 text-sm text-slate-400">Nenhuma ação registrada ainda. O registro começou em 02/11/2026; ações anteriores não aparecem.</p> : null}
              <ol className="mt-3 space-y-2">
                {visible.map((r) => (
                  <li key={r.id} className="rounded-lg border border-white/6 bg-white/[.02] p-3 text-xs">
                    <p className="text-slate-200"><span className="text-white">{who(r.actor_user_id)}</span> {ACTION_LABEL[r.action]} {TABLE_LABEL[r.target_table] ?? r.target_table}{r.changed_fields.length ? ` (${r.changed_fields.map((f) => FIELD_LABEL[f] ?? f).join(", ")})` : ""}</p>
                    <p className="mt-0.5 text-[10px] text-slate-500">{formatDateTimeLocalized(r.created_at)}</p>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        )}
      </main>
    </AppShell>
  );
}
