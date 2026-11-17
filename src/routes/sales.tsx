import { contentHead } from "@/lib/content-head";
import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { SalesCommandCenter } from "../components/sales/SalesCommandCenter";
import { CommerceC8Panel } from "../components/sales/CommerceC8Panel";

export const Route = createFileRoute("/sales")({ head: () => contentHead("Vendas e pagamentos", "Acompanhe pedidos, clientes e operação comercial do projeto."), component: SalesPage });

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
        {project.data?.projectId ? <><SalesCommandCenter projectId={project.data.projectId} /><CommerceC8Panel projectId={project.data.projectId} /></> : <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-slate-500">Selecione ou configure um projeto para abrir o centro de vendas.</div>}
      </main>
    </AppShell>
  );
}
