import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { loadSalesPreview } from "@/lib/sales-pages.functions";
import { Button } from "@/components/ui/button";
export function SalesPageChatResult({ text }: { text: string }) {
  const id = text.match(/\/previa-pagina\/([0-9a-f-]{36})/)?.[1];
  const load = useServerFn(loadSalesPreview);
  const q = useQuery({ queryKey: ["sales-chat-preview", id, text], enabled: Boolean(id), queryFn: () => id ? load({ data: { id } }) : Promise.resolve(null), retry: false });
  if (!id) return null;
  return <div className="mt-3 border border-border bg-background p-4"><p className="text-xs text-muted-foreground">Prévia privada{q.data ? ` · versão ${q.data.version}` : ""}</p>{q.data && <><h3 className="mt-3 text-lg font-semibold">{q.data.document.headline}</h3><p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{q.data.document.description}</p></>}<Button asChild variant="outline" size="sm" className="mt-4"><Link to="/previa-pagina/$id" params={{ id }}>Abrir prévia</Link></Button></div>;
}