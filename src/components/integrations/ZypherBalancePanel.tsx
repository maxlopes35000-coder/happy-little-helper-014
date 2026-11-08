import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Wallet } from "lucide-react";
import { getZypherBalance } from "../../lib/zypher.functions";
import type { ZypherBalance } from "../../services/zypher-balance";

export function ZypherBalancePanel() {
  const fetchBalance = useServerFn(getZypherBalance);
  const [state, setState] = useState<{ loading: boolean; balance?: ZypherBalance; error?: string }>({ loading: false });
  const load = async () => {
    setState({ loading: true });
    try { const r = await fetchBalance(); setState({ loading: false, ...r }); }
    catch { setState({ loading: false, error: "Não foi possível consultar agora." }); }
  };
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-semibold">Saldo da Zypher</h3>
        <button type="button" onClick={load} disabled={state.loading} className="inline-flex items-center gap-1 rounded border border-border px-3 py-1.5 text-sm hover:bg-muted disabled:opacity-50">
          <Wallet className="h-4 w-4" /> {state.loading ? "Consultando…" : "Ver saldo agora"}
        </button>
        <span className="text-xs text-muted-foreground">Só leitura. Saques nunca são feitos por aqui.</span>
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
          <p className="text-xs text-muted-foreground sm:col-span-3">Atualizado pela Zypher em {state.balance.updatedAt ?? "data não informada"}. O valor retido não entra no disponível.</p>
        </div>
      )}
    </div>
  );
}
