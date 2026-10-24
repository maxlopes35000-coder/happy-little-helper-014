import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { tablesToRead, type TableReading } from "@/services/system-diagnostics";

/** Reads, as the signed-in user (RLS applies), how many records each module table holds for the project. */
export function useDiagnosticReadings(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: ["system-diagnostics", projectId],
    staleTime: 30_000,
    queryFn: async (): Promise<{ readings: TableReading[]; readAt: string }> => {
      const readings = await Promise.all(
        tablesToRead().map(async (tb): Promise<TableReading> => {
          try {
            const base = supabase.from(tb.name as never).select((tb.timeColumn ?? "*") as never, { count: "exact", head: !tb.timeColumn });
            const q = (base as unknown as { eq: (c: string, v: string) => { order: (c: string, o: { ascending: boolean }) => { limit: (n: number) => Promise<{ data: Record<string, unknown>[] | null; count: number | null; error: { message: string } | null }> } } & Promise<{ data: null; count: number | null; error: { message: string } | null }> }).eq("project_id", projectId!);
            const res = tb.timeColumn ? await q.order(tb.timeColumn, { ascending: false }).limit(1) : await q;
            if (res.error) return { table: tb.name, count: null, latestAt: null, error: res.error.message };
            const latest = tb.timeColumn ? (res.data?.[0]?.[tb.timeColumn] as string | undefined) ?? null : null;
            return { table: tb.name, count: res.count ?? null, latestAt: latest, error: res.count === null ? "contagem indisponível" : null };
          } catch (e) {
            return { table: tb.name, count: null, latestAt: null, error: e instanceof Error ? e.message : "falha na leitura" };
          }
        }),
      );
      return { readings, readAt: new Date().toISOString() };
    },
  });
}
