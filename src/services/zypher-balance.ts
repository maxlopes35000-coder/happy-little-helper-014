/** Pure parsing of Zypher GET /balance (zypher.lat/docs/saldo). Only "available" is spendable;
 *  "blocked" is informative and never added to it. Unknown shapes are rejected, never zero-filled. */
export type ZypherBalanceRow = { currency: string; available: number; blocked: number };
export type ZypherBalance = { rows: ZypherBalanceRow[]; updatedAt: string | null };

export function parseZypherBalance(body: unknown): ZypherBalance | null {
  if (!body || typeof body !== "object") return null;
  const b = body as { ok?: unknown; balances?: unknown; updated_at?: unknown };
  if (b.ok !== true || !b.balances || typeof b.balances !== "object") return null;
  const rows: ZypherBalanceRow[] = [];
  for (const [currency, v] of Object.entries(b.balances as Record<string, unknown>)) {
    const r = v as { available?: unknown; blocked?: unknown } | null;
    const available = Number(r?.available);
    const blocked = Number(r?.blocked ?? 0);
    if (!Number.isFinite(available) || !Number.isFinite(blocked)) return null;
    rows.push({ currency, available, blocked });
  }
  return { rows, updatedAt: typeof b.updated_at === "string" ? b.updated_at : null };
}
