import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Activity, ArrowUpRight, BarChart3, Bot, CheckCircle2, FileUp, Gauge, Link2, Palette, PlugZap, Radar, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentProject } from "@/lib/ninja-data";

type Campaign = { id: string; name: string; channel: string; status: string; created_at: string };
type Offer = { id: string; offer_name: string; trend: string; saturation_status: string | null; saturation_index: number | null; last_seen_at: string };
type QueueItem = { id: string; via_utilizada: string; status: string; created_at: string };
type CreatorProject = { id: string; name: string; status: string; updated_at: string };

const sourceLabel: Record<string, string> = {
  search_seo: "Pesquisa / SEO",
  merchant_shopping: "Merchant Center",
  youtube_video: "YouTube",
  maps_local: "Perfil da Empresa",
};

function MiniCard({ title, icon, to, children }: { title: string; icon: React.ReactNode; to: string; children: React.ReactNode }) {
  return (
    <Link to={to as never} className="group block rounded-xl border border-red-400/10 bg-[#090a10]/80 p-4 transition hover:border-red-400/30 hover:bg-red-500/[.035]">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-red-300">{icon}<span className="font-mono text-[8px] tracking-[.18em]">{title}</span></div>
        <ArrowUpRight size={13} className="text-slate-700 transition group-hover:text-red-300" />
      </div>
      <div className="mt-3">{children}</div>
    </Link>
  );
}

function Status({ children, tone = "muted" }: { children: React.ReactNode; tone?: "good" | "warn" | "muted" }) {
  return <span className={`inline-flex rounded border px-2 py-1 font-mono text-[8px] tracking-wide ${tone === "good" ? "border-red-400/20 text-red-300" : tone === "warn" ? "border-amber-400/20 text-amber-300" : "border-white/8 text-slate-500"}`}>{children}</span>;
}

export function CommandCenterC7Modules() {
  const { data: project } = useCurrentProject();
  const projectId = project?.projectId;

  const campaigns = useQuery({
    queryKey: ["c7-campaigns", projectId],
    enabled: Boolean(projectId),
    queryFn: async (): Promise<Campaign[]> => {
      const { data, error } = await supabase.from("campaigns").select("id,name,channel,status,created_at").eq("project_id", projectId!).order("created_at", { ascending: false }).limit(1);
      if (error) throw error;
      return data ?? [];
    },
  });

  const offers = useQuery({
    queryKey: ["c7-radar", projectId],
    enabled: Boolean(projectId),
    queryFn: async (): Promise<Offer[]> => {
      const { data, error } = await supabase.from("market_radar_offers").select("id,offer_name,trend,saturation_status,saturation_index,last_seen_at").eq("project_id", projectId!).order("last_seen_at", { ascending: false }).limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });

  const queue = useQuery({
    queryKey: ["c7-organic-queue", projectId],
    enabled: Boolean(projectId),
    queryFn: async (): Promise<QueueItem[]> => {
      const { data, error } = await supabase.from("fila_publicacao_organica").select("id,via_utilizada,status:status_atual,created_at").eq("project_id", projectId!).order("created_at", { ascending: false }).limit(20);
      if (error) throw error;
      return data ?? [];
    },
  });

  const creator = useQuery({
    queryKey: ["c7-creator", projectId],
    enabled: Boolean(projectId),
    queryFn: async (): Promise<CreatorProject[]> => {
      const { data, error } = await supabase.from("creator_projects").select("id,name,status,updated_at").eq("project_id", projectId!).order("updated_at", { ascending: false }).limit(3);
      if (error) throw error;
      return data ?? [];
    },
  });

  const session = useQuery({
    queryKey: ["c7-plugin-readiness", projectId],
    enabled: Boolean(projectId),
    queryFn: async () => {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token || !projectId) return [];
      const response = await fetch(`/api/plugins/readiness?projectId=${encodeURIComponent(projectId)}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!response.ok) return [];
      const body = await response.json() as { plugins?: Array<{ status: string }> };
      return body.plugins ?? [];
    },
  });

  const high = offers.data?.filter((o) => o.trend === "EM ALTA").length ?? 0;
  const low = offers.data?.filter((o) => o.trend === "EM BAIXA").length ?? 0;
  const saturated = offers.data?.filter((o) => o.saturation_status === "SATURADO").length ?? 0;
  const pending = queue.data?.filter((q) => q.status === "aguardando" || q.status === "processing" || q.status === "processando").length ?? 0;
  const connectedPlugins = session.data?.filter((p) => p.status === "connected").length ?? 0;

  return (
    <section className="mt-3">
      <div className="mb-2 flex items-end justify-between gap-3">
        <div><p className="font-mono text-[8px] tracking-[.22em] text-red-300">C1 → C6 // VISÃO CONSOLIDADA</p><h2 className="mt-1 text-sm font-semibold text-white">Módulos inteligentes</h2></div>
        <span className="font-mono text-[8px] text-slate-600">RESUMOS • FONTE REAL • SEM FABRICAÇÃO</span>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <MiniCard title="C1 • CAMPANHAS" icon={<Gauge size={14}/>} to="/campaigns">
          {campaigns.data?.length ? <><p className="text-sm font-semibold text-white">{campaigns.data[0]?.name}</p><div className="mt-2 flex flex-wrap gap-2"><Status>{campaigns.data[0]?.channel}</Status><Status>{campaigns.data[0]?.status}</Status></div><p className="mt-2 text-[10px] text-slate-500">Nota de qualidade prevista: <b className="text-amber-300">AGUARDANDO PRÉ-QUALIFICAÇÃO</b></p></> : <p className="text-[10px] text-slate-500">Nenhuma campanha observada. A nota interna só aparece após análise real do rascunho.</p>}
        </MiniCard>

        <MiniCard title="C3 • RADAR" icon={<Radar size={14}/>} to="/radar">
          <div className="grid grid-cols-2 gap-2"><div><p className="text-xl font-semibold text-white">{offers.data?.length ?? "—"}</p><p className="text-[9px] text-slate-600">ofertas observadas</p></div><div className="text-right"><p className="text-xs font-semibold text-red-300">{high} alta • {low} baixa</p><p className="text-[9px] text-slate-600">tendência baseada em observações</p></div></div>
        </MiniCard>

        <MiniCard title="C4 • BIBLIOTECA" icon={<BarChart3 size={14}/>} to="/offer-mining">
          {saturated > 0 ? <><Status tone="warn">{saturated} SATURADO(S)</Status><p className="mt-2 text-[10px] text-slate-500">Sinal ESTIMADO da NINJA PROMAX; não é métrica oficial da Meta.</p></> : <p className="text-[10px] text-slate-500">{offers.data?.length ? "Nenhuma oferta com saturação SATURADO observada." : "Sem base verificável de saturação."}</p>}
        </MiniCard>

        <MiniCard title="C2 • PUBLICAÇÃO GRATUITA" icon={<FileUp size={14}/>} to="/campaigns">
          <div className="flex items-center justify-between"><span className="text-[10px] text-slate-500">{queue.data?.length ? `${pending} aguardando processamento` : "Fila sem registros"}</span><Status>{queue.data?.length ? "OBSERVADO" : "AGUARDANDO"}</Status></div>
          <p className="mt-2 text-[9px] text-slate-600">{queue.data?.length ? `${new Set(queue.data.map((q) => sourceLabel[q.via_utilizada] ?? q.via_utilizada)).size} vias com registros` : "Sem publicação registrada no projeto."}</p>
        </MiniCard>

        <MiniCard title="C5 • CREATOR STUDIO" icon={<Palette size={14}/>} to="/creator">
          {creator.data?.length ? <><p className="text-sm font-semibold text-white">{creator.data[0]?.name}</p><p className="mt-1 text-[9px] text-slate-600">Atividade mais recente observada no editor.</p><div className="mt-2 flex items-center gap-2"><Activity size={12} className="text-red-300"/><span className="text-[9px] text-slate-500">{creator.data[0]?.status}</span></div></> : <p className="text-[10px] text-slate-500">Nenhum projeto do editor observado ainda.</p>}
        </MiniCard>

        <MiniCard title="C6 • PLUGINS" icon={<PlugZap size={14}/>} to="/plugins">
          <div className="flex items-center justify-between"><div><p className="text-xl font-semibold text-white">{session.isLoading ? "—" : connectedPlugins}</p><p className="text-[9px] text-slate-600">conectados observados</p></div><Status tone={connectedPlugins ? "good" : "muted"}>{connectedPlugins ? "OBSERVADO" : "SEM CONEXÃO"}</Status></div>
          <p className="mt-2 text-[9px] text-slate-600">Escopos e estados vêm da Central de Plugins.</p>
        </MiniCard>
      </div>
    </section>
  );
}
