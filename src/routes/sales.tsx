import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { SalesCommandCenter } from "../components/sales/SalesCommandCenter";

export const Route = createFileRoute("/sales")({ component: SalesPage });

function SalesPage() {
  const project = useCurrentProject();
  return (
    <AppShell>
      <main className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-6 lg:p-8">
        <PageHeader
          eyebrow="NINJA SALES / PAYMENT"
          title="Vendas e Pagamento"
          description="Command Center comercial para checkout, pedidos, clientes, recorrência, afiliados, ofertas, recuperação e pagamentos globais."
        />
        <SalesCommandCenter projectId={project.data?.projectId} />
      </main>
    </AppShell>
  );
}
