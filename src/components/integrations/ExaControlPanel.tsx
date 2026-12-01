import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Activity, ExternalLink, Loader2, RefreshCw, ShieldAlert, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatDateTimeLocalized } from "@/i18n/runtime";
import { getExaControlStatus, testExaConnectionFn } from "@/lib/exa.functions";
import type { ExaHealthLight } from "@/services/intelligence/exa-provider";

const LIGHT_STYLE: Record<ExaHealthLight, { dot: string; badge: string; label: string }> = {
  verde: { dot: "bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.75)]", badge: "border-emerald-400/35 bg-emerald-500/10 text-emerald-200", label: "VERDE" },
  amarelo: { dot: "bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.75)]", badge: "border-amber-400/35 bg-amber-500/10 text-amber-200", label: "AMARELO" },
  vermelho: { dot: "bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.75)]", badge: "border-red-400/35 bg-red-500/10 text-red-200", label: "VERMELHO" },
};

export function ExaControlPanel() {
  const qc = useQueryClient();
  const fetchStatus = useServerFn(getExaControlStatus);
  const runTest = useServerFn(testExaConnectionFn);
  const [testing, setTesting] = useState(false);
  const [testNote, setTestNote] = useState<string | null>(null);

  const q = useQuery({
    queryKey: ["exa-control-status"],
    queryFn: () => fetchStatus(),
    staleTime: 60_000,
    retry: false,
  });

  const handleTest = async () => {
    setTesting(true);
    setTestNote(null);
    try {
      const res = await runTest();
      setTestNote(`${res.message} (${res.latencyMs} ms)`);
      if (res.ok) toast.success("Exa AI autenticada com sucesso.");
      else toast.error(res.message);
      await qc.invalidateQueries({ queryKey: ["exa-control-status"] });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Não foi possível testar a conexão com a Exa AI.";
      setTestNote(msg);
      toast.error(msg);
    } finally {
      setTesting(false);
    }
  };

  const data = q.data;
  const light = data ? LIGHT_STYLE[data.light] : LIGHT_STYLE.vermelho;

  return (
    <section className="mt-6 rounded-2xl border border-border bg-card/80 p-5" aria-labelledby="exa-control-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] tracking-[.18em] text-muted-foreground">INTELIGÊNCIA MULTIFONTE // EXA AI</p>
          <h2 id="exa-control-title" className="mt-1 flex items-center gap-2 text-lg font-semibold text-foreground">
            <Sparkles size={18} className="text-primary" />
            Painel de controle da Exa AI
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Pesquisa semântica e extração web oficial (api.exa.ai) com fallback automático para as fontes existentes do Radar e da Produtora.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] font-semibold ${light.badge}`}>
            <span className={`h-2 w-2 rounded-full ${light.dot}`} aria-hidden="true" />
            {data ? `${light.label} · ${data.statusLabel}` : q.isLoading ? "VERIFICANDO…" : "NÃO VERIFICADO"}
          </span>
          <Button type="button" variant="outline" size="sm" onClick={() => void handleTest()} disabled={testing || q.isLoading}>
            {testing ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
            Testar conexão
          </Button>
        </div>
      </div>

      {q.isError ? (
        <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive-foreground">
          Não foi possível ler o status real da Exa AI no servidor.
        </p>
      ) : data ? (
        <div className="mt-4 space-y-4">
          {testNote ? <p className="rounded-lg border border-border bg-background/60 p-3 text-xs text-foreground">{testNote}</p> : null}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <MetricBox label="Chave no servidor" value={data.configured ? "EXA_API_KEY presente" : "EXA_API_KEY ausente"} />
            <MetricBox label="Última consulta válida" value={data.lastSuccessAt ? formatDateTimeLocalized(data.lastSuccessAt) : "Nenhuma registrada"} />
            <MetricBox label="Consultas (sessão / hora)" value={`${data.totalQueries} total · ${data.queriesInCurrentHour}/${data.maxQueriesPerHour} na hora`} />
            <MetricBox label="Consumo informado pela API" value={data.reportedCostUsd !== null ? `US$ ${data.reportedCostUsd.toFixed(4)}` : "Não informado pela API"} />
          </div>

          {!data.configured ? (
            <div className="rounded-xl border border-amber-400/25 bg-amber-500/5 p-4 text-xs text-muted-foreground">
              <p className="flex items-center gap-2 font-semibold text-amber-200">
                <ShieldAlert size={15} />
                AGUARDANDO CONFIGURAÇÃO DA FONTE — nenhum resultado simulado
              </p>
              <p className="mt-1.5 leading-5">
                Para ativar a Exa AI com segurança, configure a variável <code className="font-mono text-foreground">EXA_API_KEY</code> nos segredos do servidor (nunca no frontend, código ou GitHub). Enquanto isso, o fallback automático mantém as fontes oficiais já ativas operando normalmente.
              </p>
              <a
                href="https://dashboard.exa.ai/api-keys"
                target="_blank"
                rel="noreferrer"
                className="mt-2.5 inline-flex items-center gap-1.5 font-medium text-foreground underline"
              >
                Gerar chave no Exa Dashboard <ExternalLink size={12} />
              </a>
            </div>
          ) : null}

          <div className="grid gap-3 lg:grid-cols-2">
            <div className="rounded-xl border border-border bg-background/40 p-3.5">
              <p className="font-mono text-[10px] tracking-[.14em] text-muted-foreground">LIMITES CONHECIDOS E FALLBACK</p>
              <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                {data.knownLimits.map((lim) => <li key={lim}>• {lim}</li>)}
                <li>• Fallback automático: {data.fallbackProviders.slice(0, 5).join(", ") || "fontes internas"}</li>
              </ul>
            </div>

            <div className="rounded-xl border border-border bg-background/40 p-3.5">
              <p className="flex items-center gap-1.5 font-mono text-[10px] tracking-[.14em] text-muted-foreground">
                <Activity size={12} /> HISTÓRICO E ERROS RECENTES
              </p>
              {data.recentErrors.length ? (
                <ul className="mt-2 space-y-1 text-xs text-red-300">
                  {data.recentErrors.slice(0, 3).map((e, i) => (
                    <li key={`${e.at}-${i}`}>{formatDateTimeLocalized(e.at)} — {e.message}</li>
                  ))}
                </ul>
              ) : null}
              {data.recentHistory.length ? (
                <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                  {data.recentHistory.slice(0, 4).map((h, i) => (
                    <li key={`${h.at}-${i}`}>
                      [{h.mode}] {h.query.slice(0, 50)} · {h.resultCount} resultado(s){h.cached ? " (cache)" : ""}
                    </li>
                  ))}
                </ul>
              ) : !data.recentErrors.length ? (
                <p className="mt-2 text-xs text-muted-foreground">Nenhuma pesquisa executada nesta sessão do servidor.</p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function MetricBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-background/40 p-3">
      <p className="font-mono text-[10px] tracking-[.12em] text-muted-foreground">{label}</p>
      <p className="mt-1 text-xs font-medium text-foreground">{value}</p>
    </div>
  );
}