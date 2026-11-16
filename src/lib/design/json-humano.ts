/** D3 · transforma JSON cru em linhas "Rótulo: valor" legíveis. */
export type Linha = { rotulo: string; valor: string };
const rotulo = (k: string) => k.replace(/[_-]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());
export function jsonHumano(v: unknown, prefixo = ""): Linha[] {
  if (v == null) return [{ rotulo: prefixo || "Valor", valor: "—" }];
  if (typeof v !== "object") return [{ rotulo: prefixo || "Valor", valor: typeof v === "boolean" ? (v ? "Sim" : "Não") : String(v) }];
  if (Array.isArray(v)) return v.length === 0 ? [{ rotulo: prefixo || "Lista", valor: "vazia" }] : v.every((x) => typeof x !== "object") ? [{ rotulo: prefixo || "Lista", valor: v.join(", ") }] : v.flatMap((x, i) => jsonHumano(x, `${prefixo ? prefixo + " › " : ""}${i + 1}`));
  return Object.entries(v as Record<string, unknown>).flatMap(([k, x]) => jsonHumano(x, `${prefixo ? prefixo + " › " : ""}${rotulo(k)}`));
}
