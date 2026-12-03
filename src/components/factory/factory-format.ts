/** Money/number parsing and formatting shared by the Product Factory screens. */
export const money = (cents: number | null | undefined, cur: string | null | undefined) => (cents == null || !cur ? "—" : `${cur} ${(cents / 100).toFixed(2).replace(".", ",")}`);

export const toCents = (v: string): number | null => { const n = Number(v.replace(",", ".")); return v.trim() === "" || !Number.isFinite(n) || n < 0 ? null : Math.round(n * 100); };

export const toNum = (v: string): number | null => { const n = Number(v.replace(",", ".")); return v.trim() === "" || !Number.isFinite(n) ? null : n; };

export const fromCents = (c: number | null | undefined) => (c == null ? "" : (c / 100).toFixed(2));
