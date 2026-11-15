import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentProject } from "../lib/ninja-data";
import { STATUSES } from "../services/offer-plan";

const TITLE = "Minhas ofertas — NINJA PROMAX";
const DESCRIPTION = "Ofertas montadas a partir das ideias aprovadas: status, versão e acesso a cada bloco.";
export const Route = createFileRoute("/minhas-ofertas")({
  head: () => ({ meta: [{ title: TITLE }, { name: "description", content: DESCRIPTION }, { property: "og:title", content: TITLE }, { property: "og:description", content: DESCRIPTION }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});
const LABEL = Object.fromEntries(STATUSES);
function Page() {
  const project = useCurrentProject(); const pid = project.data?.projectId;
  const q = useQuery({ queryKey: ["offer-plans", pid], enabled: !!pid, queryFn: async () => { const { data, error } = await supabase.from("offer_plans").select("id, name, status, version, updated_at").eq("project_id", pid!).order("updated_at", { ascending: false }).limit(200); if (error) throw error; return data; } });
  return <AppShell><PageHeader eyebrow="A20 · OFERTAS" title="Minhas ofertas" description="Cada ideia aprovada na Sazonalidade vira uma oferta aqui com o botão “Montar oferta”." />
    {q.isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
    {q.error && <p className="text-sm text-red-200">Não foi possível ler as ofertas. <button className="underline" onClick={() => q.refetch()}>Tentar de novo</button></p>}
    {q.data && !q.data.length && <p className="text-sm text-slate-400">Nenhuma oferta ainda. <Link to="/sazonalidade" className="underline">Aprovar ideias na Sazonalidade</Link></p>}
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{q.data?.map((o) => <li key={o.id}><Link to="/oferta/$id" params={{ id: o.id }} className="block min-h-11 rounded-2xl border border-white/10 bg-white/[.02] p-4 hover:bg-white/5"><div className="font-semibold text-white">{o.name}</div><div className="mt-1 text-xs text-slate-400">{LABEL[o.status] ?? o.status} · v{o.version}</div></Link></li>)}</ul>
  </AppShell>;
}
