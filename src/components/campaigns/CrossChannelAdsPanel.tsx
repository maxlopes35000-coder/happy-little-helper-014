import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, Link2, RefreshCw } from "lucide-react";
import { fetchIntegrationReadiness } from "@/lib/integrations-readiness";
import { getFreshAccessToken } from "@/lib/session-retry";
import { formatMoneyLocalized } from "@/i18n/runtime";
import type { ObservedAdsMetrics } from "@/services/ads-metrics-unification";
import { buildCrossChannelAdsReport, type AdsConnectorStatus } from "@/services/ads-cross-intelligence";

type Props = {
  projectId?: string | undefined;
  campaigns: ReadonlyArray<{ id: string; channel?: string | null; spend_cents?: number | null; revenue_cents?: number | null; clicks?: number | null; impressions?: number | null; conversions?: number | null; updated_at?: string | null }>;
  onSync: () => void;
  syncFeedback: string | null;
};

const DEFAULT_CONNECTORS: AdsConnectorStatus[] = [
  { provider: "google_ads", label: "Google Ads", oauthReady: false, connected: false, accountName: null, lastSyncedAt: null, missingRequirements: ["Verificação em andamento"] },
  { provider: "meta_ads", label: "Meta Ads", oauthReady: false, connected: false, accountName: null, lastSyncedAt: null, missingRequirements: ["Verificação em andamento"] },
];

export function CrossChannelAdsPanel({ projectId, campaigns, onSync, syncFeedback }: Props) {
  const [connectors, setConnectors] = useState<AdsConnectorStatus[]>(DEFAULT_CONNECTORS);
  const [statusError, setStatusError] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;
    void (async () => {
      try {
        const token = await getFreshAccessToken();
        if (!token) return;
        const [readiness, connRes] = await Promise.all([
          fetchIntegrationReadiness(projectId),
          fetch(`/api/integrations/connections?projectId=${encodeURIComponent(projectId)}`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);
        if (cancelled) return;
        const connJson = connRes.ok ? (await connRes.json() as { connections?: Array<{ provider: string; status?: string; account_name?: string | null; last_synced_at?: string | null }> }) : {};
        const list = connJson.connections ?? [];
        // The catalog uses "google-ads"/"meta-ads"; older payloads used underscores. Accept both.
        const readProvider = (provider: "google_ads" | "meta_ads") =>
          readiness.providers[provider] ?? readiness.providers[provider.replace("_", "-")];
        const build = (provider: "google_ads" | "meta_ads", label: string): AdsConnectorStatus => {
          const r = readProvider(provider);
          const c = list.find(
            (item) => (item.provider === provider || item.provider === provider.replace("_", "-")) && item.status === "connected",
          );
          return {
            provider,
            label,
            oauthReady: Boolean(r?.ready),
            connected: Boolean(c),
            accountName: c?.account_name ?? null,
            lastSyncedAt: c?.last_synced_at ?? null,
            missingRequirements: r?.missing ?? (c ? [] : ["Conta OAuth oficial ainda não conectada"]),
          };
        };
        setConnectors([build("google_ads", "Google Ads"), build("meta_ads", "Meta Ads")]);
        setStatusError(null);
      } catch {
        if (!cancelled) setStatusError("Não foi possível verificar a prontidão OAuth agora.");
      }
    })();
    return () => { cancelled = true; };
  }, [projectId]);

  const observedMetrics = useMemo<ObservedAdsMetrics[]>(() => {
    return campaigns.flatMap((c) => {
      const ch = (c.channel ?? "").toLowerCase();
      const provider = ch.includes("google") ? "google" : ch.includes("meta") || ch.includes("facebook") ? "meta" : null;
      if (!provider) return [];
      const impressions = Math.max(0, Math.floor(c.impressions ?? 0));
      const clicks = Math.min(impressions, Math.max(0, Math.floor(c.clicks ?? 0)));
      const conversions = Math.min(clicks, Math.max(0, Math.floor(c.conversions ?? 0)));
      const spendCents = Math.max(0, Math.floor(c.spend_cents ?? 0));
      const revenueCents = Math.max(0, Math.floor(c.revenue_cents ?? 0));
      if (impressions === 0 && spendCents === 0 && revenueCents === 0) return [];
      return [{
        provider,
        campaignId: c.id,
        impressions,
        clicks,
        conversions,
        spendCents,
        revenueCents,
        observedAt: c.updated_at ?? new Date().toISOString(),
      }];
    });
  }, [campaigns]);

  const report = useMemo(() => buildCrossChannelAdsReport(observedMetrics, connectors), [observedMetrics, connectors]);

  return (
    <section aria-label="Inteligência cruzada Google Ads e Meta Ads" className="ninja-panel mt-6 rounded-2xl border border-border bg-card p-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] tracking-[.18em] text-primary">BLOCO 5 · GOOGLE ADS × META ADS</p>
          <h2 className="mt-1 text-lg font-semibold text-foreground">Conectores oficiais e inteligência cruzada</h2>
          <p className="mt-1 text-xs text-muted-foreground">Status OAuth real por plataforma e comparação apenas sobre métricas OBSERVADAS, sem simular contas ou gastos.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-border bg-background/60 px-2.5 py-1 font-mono text-[10px] text-foreground">{report.source}</span>
          <button type="button" onClick={onSync} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-3 text-xs font-medium text-foreground hover:bg-primary/20">
            <RefreshCw size={13} /> Sincronizar contas
          </button>
          <Link to="/conexoes" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs text-foreground hover:border-primary/40">
            <Link2 size={13} /> Conectar OAuth
          </Link>
        </div>
      </div>

      {syncFeedback ? <p className="rounded-lg border border-border bg-background/50 px-3 py-2 text-xs text-muted-foreground">{syncFeedback}</p> : null}
      {statusError ? <p className="text-xs text-destructive">{statusError}</p> : null}

      <div className="grid gap-3 md:grid-cols-2">
        {connectors.map((c) => (
          <div key={c.provider} className="rounded-xl border border-border bg-background/40 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-foreground">{c.label}</span>
              <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] ${c.connected ? "border-emerald-500/40 text-emerald-300" : "border-amber-500/40 text-amber-300"}`}>
                {c.connected ? <><CheckCircle2 size={11} /> Conectado</> : <><AlertTriangle size={11} /> Aguardando OAuth</>}
              </span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {c.connected
                ? `Conta: ${c.accountName ?? "autorizada"} · Última sincronização: ${c.lastSyncedAt ? new Date(c.lastSyncedAt).toLocaleString("pt-BR") : "ainda não executada"}`
                : c.missingRequirements.join(" · ")}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {report.channels.map((ch) => (
          <div key={ch.provider} className="rounded-xl border border-border bg-background/30 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">{ch.label}</h3>
              {report.roasLeader === ch.provider ? <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-300">Lidera ROAS</span> : null}
            </div>
            <dl className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              <div><dt className="text-muted-foreground">Gasto</dt><dd className="font-mono text-foreground">{formatMoneyLocalized(ch.spendCents)}</dd></div>
              <div><dt className="text-muted-foreground">Receita</dt><dd className="font-mono text-foreground">{formatMoneyLocalized(ch.revenueCents)}</dd></div>
              <div><dt className="text-muted-foreground">ROAS</dt><dd className="font-mono text-foreground">{ch.roas == null ? "—" : `${ch.roas}x`}</dd></div>
              <div><dt className="text-muted-foreground">CPC / CPA</dt><dd className="font-mono text-foreground">{ch.cpcCents == null ? "—" : formatMoneyLocalized(ch.cpcCents)} / {ch.cpaCents == null ? "—" : formatMoneyLocalized(ch.cpaCents)}</dd></div>
            </dl>
          </div>
        ))}
      </div>

      <ul className="space-y-2">
        {report.findings.map((f) => (
          <li key={f.id} className="rounded-lg border border-border bg-background/30 px-3 py-2 text-xs">
            <span className="font-semibold text-foreground">{f.title}</span>{" "}
            <span className="font-mono text-[10px] text-muted-foreground">[{f.basis}]</span>
            <p className="mt-1 text-muted-foreground">{f.detail}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}