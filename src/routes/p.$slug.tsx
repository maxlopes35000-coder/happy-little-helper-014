import { createFileRoute, notFound } from "@tanstack/react-router";
import { loadPublicSalesPage } from "@/lib/sales-pages.functions";
import { SalesPageView } from "@/components/sales/SalesPageView";

export const Route = createFileRoute("/p/$slug")({
  loader: async ({ params }) => {
    const page = await loadPublicSalesPage({ data: { slug: params.slug } });
    if (!page) throw notFound();
    return page;
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData?.document.name ?? "Página indisponível — NINJA PROMAX" },
      { name: "description", content: loaderData?.document.description.slice(0, 160) ?? "Página de vendas indisponível." },
      { property: "og:title", content: loaderData?.document.headline ?? "Página indisponível" },
      { property: "og:description", content: loaderData?.document.description.slice(0, 160) ?? "Página de vendas indisponível." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...(loaderData?.document.imageUrl?.startsWith("https://")
        ? [
            { property: "og:image", content: loaderData.document.imageUrl },
            { name: "twitter:image", content: loaderData.document.imageUrl },
          ]
        : []),
    ],
  }),
  component: SalesPageRouteComponent,
});

function SalesPageRouteComponent() {
  const page = Route.useLoaderData();
  return <SalesPageView document={page.document} version={page.version} trackSlug={page.slug} />;
}
