import { contentHead } from "@/lib/content-head";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { supabase } from "../integrations/supabase/client";
import { useCurrentProject } from "../lib/ninja-data";

type Membership = { id: string; status: string; access_starts_at: string; access_ends_at: string | null; product_id: string | null };
export const Route = createFileRoute("/members")({ head: () => contentHead("Área do cliente", "Consulte os acessos aos produtos vinculados à sua conta."), component: MembersPage });

function MembersPage() {
  const project = useCurrentProject();
  const [rows, setRows] = useState<Membership[]>([]);
  const [email, setEmail] = useState<string | null>(null);
  const [status, setStatus] = useState("Carregando acesso...");
  useEffect(() => {
    let active = true;
    void (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!active) return;
      const userEmail = auth.user?.email ?? null;
      setEmail(userEmail);
      if (!project.data?.projectId || !userEmail) { setStatus("Faça login para consultar sua área de cliente."); return; }
      const { data: customers, error: customerError } = await supabase.from("customers").select("id").eq("project_id", project.data.projectId).eq("email", userEmail).limit(1);
      if (customerError || !customers?.[0]) { setStatus("Nenhum cliente encontrado para esta conta."); return; }
      const { data, error } = await supabase.from("customer_memberships" as never).select("id,status,access_starts_at,access_ends_at,product_id" as never).eq("project_id", project.data.projectId).eq("customer_id", customers[0].id).order("created_at", { ascending: false });
      if (!active) return;
      if (error) { setStatus("Não foi possível carregar seus acessos."); return; }
      setRows((data ?? []) as unknown as Membership[]);
      setStatus("");
    })();
    return () => { active = false; };
  }, [project.data?.projectId]);
  return <AppShell><main className="mx-auto max-w-5xl p-4 sm:p-6 lg:p-8"><PageHeader eyebrow="NINJA MEMBERS" title="Área do cliente" description="Acesso baseado em entitlements persistidos após confirmação de compra." /><section className="mt-6 rounded-3xl border border-white/10 bg-[#0D0F16] p-6"><div className="flex items-center gap-3 text-emerald-300"><ShieldCheck size={18} /><span className="text-xs tracking-[.18em]">ACESSO SEGURO</span></div><p className="mt-4 text-sm text-slate-400">{status || `Conta: ${email}`}</p>{rows.length === 0 && !status ? <p className="mt-6 rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-slate-500">Nenhum produto liberado nesta conta.</p> : <div className="mt-6 grid gap-3">{rows.map((row) => <article key={row.id} className="rounded-2xl border border-white/10 bg-black/20 p-5"><div className="flex items-center justify-between"><div><p className="text-sm font-semibold text-white">Produto protegido</p><p className="mt-1 text-xs text-slate-500">Início: {new Date(row.access_starts_at).toLocaleDateString("pt-BR")}</p></div><span className="rounded-full border border-emerald-400/20 px-2.5 py-1 text-[10px] text-emerald-300">{row.status}</span></div><button type="button" disabled={row.status !== "active"} className="mt-4 inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 disabled:opacity-50"><LockKeyhole size={13} /> Entrar no conteúdo</button></article>)}</div>}</section></main></AppShell>;
}
