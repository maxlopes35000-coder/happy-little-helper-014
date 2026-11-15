import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { loadSalesPreview } from "@/lib/sales-pages.functions";
import { SalesPageView } from "@/components/sales/SalesPageView";
import { AppShell } from "@/components/layout/AppShell";
export const Route = createFileRoute("/previa-pagina/$id")({
  head: () => ({ meta: [{ title: "Prévia privada da página — NINJA PROMAX" }, { name: "description", content: "Confira a versão salva da sua página de vendas." }, { property: "og:title", content: "Prévia privada — NINJA PROMAX" }, { property: "og:description", content: "Prévia de página acessível somente ao projeto autorizado." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: Preview,
});
function Preview() {
  const { id } = Route.useParams(), load = useServerFn(loadSalesPreview);
  const q = useQuery({ queryKey: ["sales-preview", id], queryFn: () => load({ data: { id } }), retry: false });
  return <AppShell>{q.data ? <><div className="border-b border-border p-4 text-sm text-muted-foreground">Prévia privada · versão {q.data.version} · {q.data.status === "published" ? "Há versão publicada" : "Publicação não confirmada"}<span className="ml-2">· Últimos 30 dias (OBSERVADO): {q.data.stats ? `${q.data.stats.views} visitas · ${q.data.stats.quizCompletions} quizzes concluídos · ${q.data.stats.ctaClicks} cliques no botão${q.data.stats.ctaRatePct !== null ? ` (${q.data.stats.ctaRatePct}%)` : ""}` : "não verificado"}</span></div><SalesPageView document={q.data.document} version={q.data.version} /></> : <p className="p-8 text-muted-foreground">{q.error ? "Página indisponível ou acesso não autorizado." : "Carregando prévia…"}</p>}</AppShell>;
}