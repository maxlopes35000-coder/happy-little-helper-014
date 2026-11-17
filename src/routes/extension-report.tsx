import { contentHead } from "@/lib/content-head";
import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";

export const Route = createFileRoute("/extension-report")({ head: () => contentHead("Relatório da extensão", "Consulta da estrutura recebida pela extensão NINJA PROMAX."), component: ExtensionReportPage });

function ExtensionReportPage() {
  const sourceUrl = typeof window !== "undefined"
    ? new URLSearchParams(window.location.search).get("sourceUrl") ?? ""
    : "";

  return <AppShell><main className="mx-auto max-w-5xl space-y-6 p-6 sm:p-8">
    <PageHeader eyebrow="NINJA AGENT" title="Relatório de estrutura" description="Solicitação recebida pela extensão. A extensão não baixou conteúdo de terceiro." />
    <section className="ninja-panel rounded-2xl p-5">
      <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground">URL observada</div>
      <p className="mt-2 break-all text-sm text-white">{sourceUrl || "Não informada"}</p>
      <div className="mt-5 rounded-xl border border-white/10 p-4 text-sm text-muted-foreground">
        <strong className="text-white">OBSERVADO:</strong> a NINJA PROMAX recebeu a URL pela API autenticada. Nenhum conteúdo de terceiro é inventado aqui. O processamento aprofundado depende de uma fonte/backend habilitado.
      </div>
    </section>
  </main></AppShell>;
}