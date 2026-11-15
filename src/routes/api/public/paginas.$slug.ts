import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/public/paginas/$slug")({ server: { handlers: { GET: async ({ params }) => {
  if (params.slug === "_disponibilidade") return Response.json({ salesPages: 1 }, { headers: { "Cache-Control": "no-store" } });
  if (!/^[a-z0-9-]{1,120}$/.test(params.slug)) return new Response(null, { status: 404 });
  const { readPublicSalesPage } = await import("@/lib/sales-pages.server");
  const page = await readPublicSalesPage(params.slug);
  return Response.json(page ?? { error: "Página não encontrada" }, { status: page ? 200 : 404, headers: { "Cache-Control": "no-store" } });
} } } });