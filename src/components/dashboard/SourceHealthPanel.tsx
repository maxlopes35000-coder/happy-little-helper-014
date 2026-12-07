import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, CheckCircle2, Database, Loader2, RefreshCw, TriangleAlert } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Status = "connected" | "configured" | "not_connected" | "error" | "soon";

type Item = {
  id: string;
  name: string;
  status: Status;
  reason?: string | undefined;
  lastSyncAt?: string | undefined;
  syncStatus?: string | undefined;
  accountName?: string | undefined;
};

type Readiness = {
  checkedAt: string;
  summary: { connected: number; configured: number; catalog: number };
  integrations: Item[];
};

const ROTULO: Record<Status, string> = {
  connected: "CONECTADO",
  configured: "CONFIGURADO",
  not_connected: "SEM FONTE",
  error: "ATENÇÃO",
  soon: "EM BREVE",
};

const COR: Record<Status, string> = {
  connected: "text-emerald-300 border-emerald-400/25 bg-emerald-500/10",
  configured: "text-amber-300 border-amber-400/25 bg-amber-500/10",
  not_connected: "text-slate-400 border-white/10 bg-white/[.03]",
  error: "text-rose-300 border-rose-400/25 bg-rose-500/10",
  soon: "text-slate-500 border-white/8 bg-white/[.02]",
};

function hora(iso: string | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

/** Fontes reais da Visão Geral: lê a prontidão do servidor, sem inventar conexão. */
export function SourceHealthPanel({ projectId }: { projectId?: string | undefined }) {
  const [data, setData] = useState<Readiness | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [atualizadoEm, setAtualizadoEm] = useState<string | null>(null);
  const vivo = useRef(true);

  const carregar = useCallback(async () => {
    if (!projectId) return;
    setCarregando(true);
    setErro(null);
    try {
      const { data: sessao } = await supabase.auth.getSession();
      const token = sessao.session?.access_token;
      if (!token) throw new Error("Sessão expirada. Entre novamente para ler as fontes.");
      const resposta = await fetch(`/api/integrations/readiness?projectId=${encodeURIComponent(projectId)}`, {
        headers: { authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const payload = (await resposta.json().catch(() => null)) as (Partial<Readiness> & { error?: string }) | null;
      if (!resposta.ok || !payload || payload.error || !Array.isArray(payload.integrations) || !payload.summary) {
        throw new Error(payload?.error ? String(payload.error) : "Não foi possível ler as fontes agora.");
      }
      if (!vivo.current) return;
      setData(payload as Readiness);
      setAtualizadoEm(payload.checkedAt ?? new Date().toISOString());
    } catch (causa) {
      if (!vivo.current) return;
      setErro(causa instanceof Error ? causa.message : "Não foi possível ler as fontes agora.");
    } finally {
      if (vivo.current) setCarregando(false);
    }
  }, [projectId]);

  useEffect(() => {
    vivo.current = true;
    void carregar();
    const timer = window.setInterval(() => void carregar(), 60_000);
    const aoFocar = () => void carregar();
    window.addEventListener("focus", aoFocar);
    return () => {
      vivo.current = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", aoFocar);
    };
  }, [carregar]);

  const itens = useMemo(() => {
    if (!data) return [];
    const peso: Record<Status, number> = { connected: 0, configured: 1, error: 2, not_connected: 3, soon: 4 };
    return [...data.integrations].sort((a, b) => peso[a.status] - peso[b.status] || a.name.localeCompare(b.name)).slice(0, 7);
  }, [data]);

  const cobertura = data && data.summary.catalog > 0
    ? Math.round(((data.summary.connected + data.summary.configured) / data.summary.catalog) * 100)
    : 0;

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/8 bg-black/20 px-3 py-2">
        <div className="flex items-center gap-2 font-mono text-[10px] tracking-[.16em] text-slate-400">
          <Database size={13} className="text-[var(--acc)]" aria-hidden />
          <span>{data ? `${data.summary.connected} conectadas · ${data.summary.configured} configuradas · ${data.summary.catalog} no catálogo` : "LENDO FONTES"}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] text-slate-500">ATUALIZADO {hora(atualizadoEm ?? undefined)}</span>
          <button
            type="button"
            onClick={() => void carregar()}
            disabled={carregando || !projectId}
            aria-label="Atualizar fontes agora"
            className="grid size-8 place-items-center rounded-md border border-white/10 text-slate-300 transition hover:border-[var(--acc)] hover:text-white disabled:opacity-40"
          >
            {carregando ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
          </button>
        </div>
      </div>

      {!projectId && (
        <p className="mt-2 text-xs text-slate-400">Conclua o onboarding para a plataforma identificar o projeto ativo e ler as fontes.</p>
      )}

      {erro && (
        <div className="mt-2 flex items-start gap-2 rounded-lg border border-amber-400/20 bg-amber-500/5 px-3 py-2 text-xs text-amber-200">
          <TriangleAlert size={14} className="mt-0.5 shrink-0" aria-hidden />
          <span>{erro}{" "}<Link to="/integrations" className="underline underline-offset-4">Abrir Conexões</Link></span>
        </div>
      )}

      {data && (
        <>
          <div className="mt-3 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/5">
              <div className="h-full rounded-full bg-[var(--acc)] transition-all duration-500" style={{ width: `${cobertura}%` }} />
            </div>
            <span className="font-mono text-[10px] text-slate-400">{cobertura}% COBERTURA</span>
          </div>

          <div className="mt-3 space-y-2">
            {itens.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 rounded-md border border-white/7 bg-white/[.018] px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-slate-200">{item.name}</p>
                  <p className="mt-0.5 truncate text-[10.5px] text-slate-500">
                    {item.accountName ?? item.reason ?? (item.lastSyncAt ? `Última sincronização ${hora(item.lastSyncAt)}` : "Nenhuma conta validada neste projeto")}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {item.status === "connected" ? <CheckCircle2 size={14} className="text-emerald-300" aria-hidden /> : null}
                  <span className={`rounded border px-1.5 py-0.5 font-mono text-[9px] tracking-[.12em] ${COR[item.status]}`}>{ROTULO[item.status]}</span>
                  {item.status === "not_connected" && (
                    <Link to="/integrations" className="rounded border border-white/12 px-2 py-1 text-[10px] text-slate-200 transition hover:border-[var(--acc)]">
                      Conectar
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>

          <Link to="/integrations" className="mt-3 inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-slate-300 transition hover:text-white">
            Ver todas as fontes e autorizações <ArrowUpRight size={13} aria-hidden />
          </Link>
        </>
      )}
    </div>
  );
}
