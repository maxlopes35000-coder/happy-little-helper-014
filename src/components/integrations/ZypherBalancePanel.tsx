import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Wallet } from "lucide-react";
import { getZypherBalance } from "../../lib/zypher.functions";
import type { ZypherBalance } from "../../services/zypher-balance";

const CACHE_KEY = "ninja.zypher.lastBalance";
const REFRESH_MS = 60_000;

type Cached = { balance: ZypherBalance; checkedAt: string };

export function ZypherBalancePanel() {
  const fetchBalance = useServerFn(getZypherBalance);
  const [state, setState] = useState<{ loading: boolean; balance?: ZypherBalance; error?: string; checkedAt?: string; fromCache?: boolean }>({ loading: false });
  const busy = useRef(false);

  const load = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setState((s) => ({ ...s, loading: true }));
    try {
      const r = await fetchBalance();
      const checkedAt = new Date().toISOString();
      if (r.balance) {
        try { localStorage.setItem(CACHE_KEY, JSON.stringify({ balance: r.balance, checkedAt } satisfies Cached)); } catch { /* ignore */ }
        setState({ loading: false, balance: r.balance, checkedAt });
      } else {
        setState((s) => ({ ...s, loading: false, error: r.error ?? "Sem resposta da Zypher." }));
      }
    } catch {
      setState((s) => ({ ...s, loading: false, error: "Não foi possível consultar agora. Mostrando a última leitura salva." }));
    } finally {
      busy.current = false;
    }
  }, [fetchBalance]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (raw) { const c = JSON.parse(raw) as Cached; setState({ loading: false, balance: c.balance, checkedAt: c.checkedAt, fromCache: true }); }
    } catch { /* ignore */ }
    void load();
    const id = window.setInterval(() => { if (document.visibilityState === "visible") void load(); }, REFRESH_MS);
    const onVis = () => { if (document.visibilityState === "visible") void load(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
  }, [load]);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-semibold">Saldo da Zypher · ao vivo</h3>
        <button type="button" onClick={() => void load()} disabled={state.loading} className="inline-flex items-center gap-1 rounded border border-border px-3 py-1.5 text-sm hover:bg-muted disabled:opacity-50">
          <Wallet className="h-4 w-4" /> {state.loading ? "Atualizando…" : "Atualizar agora"}
        </button>
        <span className="text-xs text-muted-foreground">Atualiza sozinho a cada 1 minuto. Só leitura; saques nunca são feitos por aqui.</span>
      </div>
      {state.error && <p className="text-xs text-muted-foreground">{state.error}</p>}
      {state.balance && (
        <div className="grid gap-2 sm:grid-cols-3">
          {state.balance.rows.map((r) => (
            <div key={r.currency} className="rounded border border-border p-3">
              <div className="text-xs text-muted-foreground">{r.currency} · OBSERVADO</div>
              <div className="text-lg font-semibold">{r.available.toLocaleString("pt-BR", { maximumFractionDigits: 6 })}</div>
              <div className="text-xs text-muted-foreground">disponível · retido {r.blocked.toLocaleString("pt-BR", { maximumFractionDigits: 6 })}</div>
            </div>
          ))}
          <p className="text-xs text-muted-foreground sm:col-span-3">
            Atualizado pela Zypher em {state.balance.updatedAt ?? "data não informada"}
            {state.checkedAt ? ` · consultado em ${new Date(state.checkedAt).toLocaleTimeString("pt-BR")}` : ""}
            {state.fromCache && state.loading ? " · última leitura salva" : ""}. O valor retido não entra no disponível.
          </p>
        </div>
      )}
    </div>
  );
}
