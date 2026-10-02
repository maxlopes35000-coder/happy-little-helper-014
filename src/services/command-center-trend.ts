export type CommandTrendPoint = {
  date: string;
  revenueCents: number;
  spendCents: number;
  conversions: number;
  clicks: number;
};

function dayKey(value: string) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

export function buildCommandTrend(
  orders: Array<Record<string, unknown>>,
  campaigns: Array<Record<string, unknown>>,
  start: Date,
  end: Date,
): CommandTrendPoint[] {
  const map = new Map<string, CommandTrendPoint>();
  const cursor = new Date(start);
  cursor.setHours(0, 0, 0, 0);
  while (cursor < end) {
    const date = cursor.toISOString().slice(0, 10);
    map.set(date, { date, revenueCents: 0, spendCents: 0, conversions: 0, clicks: 0 });
    cursor.setDate(cursor.getDate() + 1);
  }

  const paid = new Set(["paid", "approved", "succeeded", "completed"]);
  for (const row of orders) {
    const date = dayKey(String(row.created_at ?? ""));
    const point = map.get(date);
    if (!point) continue;
    const status = String(row.status ?? "").toLowerCase();
    if (paid.has(status)) {
      point.revenueCents += Math.max(0, Number(row.amount_cents ?? 0));
      point.conversions += 1;
    }
  }

  for (const row of campaigns) {
    const date = dayKey(String(row.created_at ?? ""));
    const point = map.get(date);
    if (!point) continue;
    point.spendCents += Math.max(0, Number(row.spend_cents ?? 0));
    point.clicks += Math.max(0, Number(row.clicks ?? 0));
  }

  return [...map.values()];
}

export function trendDelta(points: CommandTrendPoint[], key: keyof Omit<CommandTrendPoint, "date">) {
  const values = points.map((point) => Number(point[key] ?? 0));
  if (values.length < 2) return null;
  const previous = values.slice(0, -1).reduce((a, b) => a + b, 0);
  const current = values.at(-1) ?? 0;
  if (previous <= 0) return null;
  return ((current - previous / (values.length - 1)) / (previous / (values.length - 1))) * 100;
}
