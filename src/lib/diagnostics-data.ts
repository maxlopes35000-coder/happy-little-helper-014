import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { withSessionRetry } from "@/lib/session-retry";
import { tablesToRead, type TableReading } from "@/services/system-diagnostics";

type ReadResult = { data: Record<string, unknown>[] | null; count: number | null; error: { message: string } | null };
type Chain = PromiseLike<ReadResult> & {
  eq: (c: string, v: string) => Chain;
  order: (c: string, o: { ascending: boolean }) => Chain;
  limit: (n: number) => PromiseLike<ReadResult>;
};

/**
 * Reads, as the signed-in user (RLS applies), how many records each module table holds:
 * project tables by project, organization tables by organization, shared Radar tables as a whole.
 */
export function useDiagnosticReadings(projectId?: string, organizationId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: ["system-diagnostics", projectId, organizationId],
    staleTime: 30_000,
    queryFn: withSessionRetry(async (): Promise<{ readings: TableReading[]; readAt: string }> => {
      const readings = await Promise.all(
        tablesToRead().map(async (tb): Promise<TableReading> => {
          try {
            const scope = tb.scope ?? "project";
            if (scope === "organization" && !organizationId) return { table: tb.name, count: null, latestAt: null, error: "organização não carregada" };
            let q = supabase.from(tb.name as never).select((tb.timeColumn ?? "*") as never, { count: "exact", head: !tb.timeColumn }) as unknown as Chain;
            if (scope === "project") q = q.eq("project_id", projectId!);
            if (scope === "organization") q = q.eq("organization_id", organizationId!);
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
    }),
  });
}
